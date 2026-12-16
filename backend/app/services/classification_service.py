from __future__ import annotations

from pathlib import Path

from sqlalchemy import select, update as sa_update
from sqlalchemy.orm import Session, selectinload

from app.core.errors import AppError
from app.ml.doc_type import classify_document_type
from app.ml.filename_suggester import suggest_filename
from app.ml.keyword_engine import CourseLike, classify_course
from app.ml.topic_extractor import extract_topics
from app.models import ClassificationResult, Course, File, utcnow
from app.schemas.classification import (
    ClassificationAccept,
    ClassificationListResponse,
    ClassificationResponse,
    ClassificationUpdate,
)
from app.services import course_service, file_service, storage_service

REVIEWABLE_STATUSES = {"pending", "edited"}


def _supersede_siblings(db: Session, result: ClassificationResult) -> None:
    """Close older unreviewed recommendations once a file has been reviewed.

    History stays intact (rows are never deleted), but the review queue only
    ever shows the recommendation the user actually acted on.
    """
    reviewed_at = utcnow()
    db.execute(
        sa_update(ClassificationResult)
        .where(
            ClassificationResult.file_id == result.file_id,
            ClassificationResult.id != result.id,
            ClassificationResult.status.in_(REVIEWABLE_STATUSES),
        )
        .values(status="superseded", reviewed_at=reviewed_at)
        .execution_options(synchronize_session="fetch")
    )


def _owned_result(
    db: Session, user_id: int, result_id: int
) -> ClassificationResult:
    result = db.scalar(
        select(ClassificationResult)
        .join(File, File.id == ClassificationResult.file_id)
        .where(
            ClassificationResult.id == result_id,
            File.user_id == user_id,
        )
        .options(
            selectinload(ClassificationResult.file),
            selectinload(ClassificationResult.course),
        )
    )
    if result is None:
        raise AppError(
            404,
            "classification_not_found",
            "Rekomendasi klasifikasi tidak ditemukan.",
        )
    return result


def _to_response(result: ClassificationResult) -> ClassificationResponse:
    return ClassificationResponse.model_validate(result)


def _validated_filename(candidate: str, extension: str) -> str:
    sanitized = storage_service.sanitize_filename(candidate, extension)
    suffix = Path(sanitized).suffix.lower().lstrip(".")
    if suffix != extension.lower().lstrip("."):
        raise AppError(
            400,
            "extension_mismatch",
            f"Ekstensi berkas harus tetap .{extension}.",
        )
    return sanitized


def _ensure_reviewable(result: ClassificationResult) -> None:
    if result.status not in REVIEWABLE_STATUSES:
        raise AppError(
            409,
            "classification_already_reviewed",
            "Rekomendasi ini sudah ditinjau dan tidak dapat diubah lagi.",
        )


def run_classification(
    db: Session, user_id: int, file_id: int
) -> ClassificationResponse:
    file = file_service.get_file(db, user_id, file_id)
    text = ""
    if file.extraction is not None and file.extraction.extraction_status == "success":
        text = file.extraction.extracted_text

    courses = db.scalars(
        select(Course).where(Course.user_id == user_id).order_by(Course.course_name)
    ).all()
    prediction = classify_course(
        text,
        [
            CourseLike(
                id=course.id,
                course_name=course.course_name,
                course_code=course.course_code,
            )
            for course in courses
        ],
    )

    doc_type = classify_document_type(
        file.display_filename, file.extension, text
    )
    topics = extract_topics(text)
    topic = topics[0] if topics else None

    course_name = prediction.course_name
    if course_name is None and file.course is not None:
        course_name = file.course.course_name

    existing = db.scalars(
        select(File.display_filename).where(
            File.user_id == user_id, File.id != file.id
        )
    ).all()
    suggested_filename = suggest_filename(
        course_name,
        topic,
        doc_type.value,
        file.extension,
        existing=existing,
    )

    explanation = {
        "course": prediction.explanation,
        "document_type": {
            "value": doc_type.value,
            "score": doc_type.score,
            "signals": doc_type.signals,
        },
        "topic_candidates": topics,
        "extraction_status": file.extraction_status,
    }

    result = ClassificationResult(
        file_id=file.id,
        suggested_course_id=prediction.course_id,
        suggested_topic=topic,
        suggested_document_type=doc_type.value,
        suggested_filename=suggested_filename,
        classification_method="rule_based",
        score=prediction.score,
        confidence_label=prediction.label,
        explanation=explanation,
        status="pending",
    )
    db.add(result)
    db.commit()
    db.refresh(result)
    return _to_response(result)


def list_pending(db: Session, user_id: int) -> ClassificationListResponse:
    rows = db.scalars(
        select(ClassificationResult)
        .join(File, File.id == ClassificationResult.file_id)
        .where(
            File.user_id == user_id,
            ClassificationResult.status.in_(("pending", "edited")),
        )
        .order_by(
            ClassificationResult.created_at.desc(),
            ClassificationResult.id.desc(),
        )
        .options(
            selectinload(ClassificationResult.file),
            selectinload(ClassificationResult.course),
        )
    ).all()

    latest: list[ClassificationResult] = []
    seen: set[int] = set()
    for row in rows:
        if row.file_id in seen:
            continue
        seen.add(row.file_id)
        latest.append(row)

    return ClassificationListResponse(
        items=[_to_response(row) for row in latest],
        total=len(latest),
    )


def get_result(
    db: Session, user_id: int, result_id: int
) -> ClassificationResponse:
    return _to_response(_owned_result(db, user_id, result_id))


def accept(
    db: Session,
    user_id: int,
    result_id: int,
    payload: ClassificationAccept,
) -> ClassificationResponse:
    result = _owned_result(db, user_id, result_id)
    _ensure_reviewable(result)
    fields = payload.model_fields_set

    target_course_id = (
        payload.course_id
        if "course_id" in fields
        else result.suggested_course_id
    )
    if target_course_id is not None:
        course_service.get_course(db, user_id, target_course_id)

    topic = payload.topic if "topic" in fields else result.suggested_topic
    document_type = (
        payload.document_type
        if "document_type" in fields
        else result.suggested_document_type
    )
    filename = (
        payload.filename
        if "filename" in fields
        else result.suggested_filename
    )
    if filename:
        filename = _validated_filename(filename, result.file.extension)

    result.suggested_course_id = target_course_id
    result.suggested_topic = topic
    result.suggested_document_type = document_type
    result.suggested_filename = filename
    result.status = "accepted"
    result.reviewed_at = utcnow()
    _supersede_siblings(db, result)

    if payload.apply_to_file:
        file = result.file
        if target_course_id is not None:
            file.course_id = target_course_id
            if file.folder is not None and file.folder.course_id != target_course_id:
                file.folder_id = None
        if filename:
            file.display_filename = filename
        if document_type:
            file.document_type = document_type

    db.commit()
    db.refresh(result)
    return _to_response(result)


def reject(
    db: Session, user_id: int, result_id: int
) -> ClassificationResponse:
    result = _owned_result(db, user_id, result_id)
    _ensure_reviewable(result)
    result.status = "rejected"
    result.reviewed_at = utcnow()
    _supersede_siblings(db, result)
    db.commit()
    db.refresh(result)
    return _to_response(result)


def update(
    db: Session,
    user_id: int,
    result_id: int,
    payload: ClassificationUpdate,
) -> ClassificationResponse:
    result = _owned_result(db, user_id, result_id)
    _ensure_reviewable(result)
    changes = payload.model_dump(exclude_unset=True)

    if "suggested_course_id" in changes:
        course_id = changes["suggested_course_id"]
        if course_id is not None:
            course_service.get_course(db, user_id, course_id)
        result.suggested_course_id = course_id

    if "suggested_topic" in changes:
        result.suggested_topic = changes["suggested_topic"]

    if "suggested_document_type" in changes:
        result.suggested_document_type = changes["suggested_document_type"]

    if "suggested_filename" in changes:
        filename = changes["suggested_filename"]
        if filename:
            filename = _validated_filename(filename, result.file.extension)
        result.suggested_filename = filename

    result.status = "edited"
    db.commit()
    db.refresh(result)
    return _to_response(result)
