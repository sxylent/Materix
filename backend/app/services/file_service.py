from pathlib import Path

from fastapi import UploadFile
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models import DocumentExtraction, File
from app.schemas.file import (
    FileListResponse,
    FileResponse,
    FileUpdate,
    UploadResponse,
    UploadResult,
)
from app.services import course_service, folder_service, storage_service

SORT_COLUMNS = {
    "name": File.display_filename,
    "size": File.file_size,
    "type": File.extension,
    "date": File.uploaded_at,
    "uploaded_at": File.uploaded_at,
}


def _to_response(file: File) -> FileResponse:
    return FileResponse.model_validate(file)


def get_file(db: Session, user_id: int, file_id: int) -> File:
    file = db.scalar(
        select(File).where(File.id == file_id, File.user_id == user_id)
    )
    if file is None:
        raise AppError(404, "file_not_found", "Berkas tidak ditemukan.")
    return file


def list_files(
    db: Session,
    user_id: int,
    course_id: int | None = None,
    folder_id: int | None = None,
    extension: str | None = None,
    q: str | None = None,
    unorganized: bool = False,
    sort: str = "date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> FileListResponse:
    filters = [File.user_id == user_id]
    if unorganized:
        filters.append(File.course_id.is_(None))
    elif course_id is not None:
        filters.append(File.course_id == course_id)
    if folder_id is not None:
        filters.append(File.folder_id == folder_id)
    if extension:
        filters.append(func.lower(File.extension) == extension.lower().lstrip("."))
    if q:
        pattern = f"%{q.strip().lower()}%"
        filters.append(
            or_(
                func.lower(File.original_filename).like(pattern),
                func.lower(File.display_filename).like(pattern),
            )
        )

    total = (
        db.scalar(select(func.count()).select_from(File).where(*filters)) or 0
    )
    column = SORT_COLUMNS.get(sort, File.uploaded_at)
    ordering = column.desc() if order.lower() == "desc" else column.asc()
    files = db.scalars(
        select(File)
        .where(*filters)
        .order_by(ordering, File.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return FileListResponse(
        items=[_to_response(file) for file in files],
        total=total,
        page=page,
        page_size=page_size,
    )


def upload_files(
    db: Session,
    user_id: int,
    uploads: list[UploadFile],
    course_id: int | None = None,
    folder_id: int | None = None,
    force: bool = False,
    extract_inline: bool = False,
) -> UploadResponse:
    target_course_id = course_id
    if folder_id is not None:
        folder = folder_service.get_folder(db, user_id, folder_id)
        if target_course_id is not None and target_course_id != folder.course_id:
            raise AppError(
                400,
                "folder_course_mismatch",
                "Folder tujuan tidak berada pada mata kuliah yang dipilih.",
            )
        target_course_id = folder.course_id
    if target_course_id is not None:
        course_service.get_course(db, user_id, target_course_id)

    results: list[UploadResult] = []
    for upload in uploads:
        try:
            saved = storage_service.save_upload_sync(upload, user_id)
        except AppError as exc:
            results.append(
                UploadResult(
                    status="rejected",
                    original_filename=storage_service.sanitize_filename(
                        upload.filename or "berkas"
                    ),
                    error=exc.message,
                )
            )
            continue

        existing = db.scalar(
            select(File)
            .where(File.user_id == user_id, File.sha256_hash == saved.sha256_hash)
            .order_by(File.id.asc())
        )
        if existing is not None and not force:
            storage_service.delete_stored(user_id, saved.storage_filename)
            results.append(
                UploadResult(
                    status="duplicate",
                    original_filename=saved.original_filename,
                    duplicate_of=existing.id,
                    file=_to_response(existing),
                )
            )
            continue

        record = File(
            user_id=user_id,
            course_id=target_course_id,
            folder_id=folder_id,
            original_filename=saved.original_filename,
            display_filename=saved.display_filename,
            storage_filename=saved.storage_filename,
            storage_path=saved.storage_path,
            extension=saved.extension,
            mime_type=saved.mime_type,
            file_size=saved.file_size,
            sha256_hash=saved.sha256_hash,
            status="uploaded",
        )
        try:
            db.add(record)
            db.flush()
            db.add(DocumentExtraction(file_id=record.id))
            db.commit()
            db.refresh(record)
        except Exception:
            db.rollback()
            storage_service.delete_stored(user_id, saved.storage_filename)
            raise
        results.append(
            UploadResult(
                status="uploaded",
                original_filename=saved.original_filename,
                file=_to_response(record),
            )
        )

    if extract_inline:
        from app.services import extraction_service

        for result in results:
            if result.status == "uploaded" and result.file is not None:
                extraction_service.run_extraction(db, user_id, result.file.id)
                result.file = _to_response(get_file(db, user_id, result.file.id))

    return UploadResponse(results=results)


def update_file(
    db: Session, user_id: int, file_id: int, payload: FileUpdate
) -> FileResponse:
    file = get_file(db, user_id, file_id)
    changes = payload.model_dump(exclude_unset=True)

    if "display_filename" in changes:
        candidate = storage_service.sanitize_filename(
            changes["display_filename"], file.extension
        )
        suffix = Path(candidate).suffix.lower().lstrip(".")
        if suffix != file.extension:
            raise AppError(
                400,
                "extension_mismatch",
                f"Ekstensi berkas harus tetap .{file.extension}.",
            )
        file.display_filename = candidate

    if "course_id" in changes:
        target = changes["course_id"]
        if target is None:
            file.course_id = None
            file.folder_id = None
        else:
            course_service.get_course(db, user_id, target)
            file.course_id = target
            if file.folder is not None and file.folder.course_id != target:
                file.folder_id = None

    if "folder_id" in changes:
        target = changes["folder_id"]
        if target is None:
            file.folder_id = None
        else:
            folder = folder_service.get_folder(db, user_id, target)
            file.folder_id = folder.id
            file.course_id = folder.course_id

    if "document_type" in changes:
        file.document_type = changes["document_type"]

    db.commit()
    db.refresh(file)
    return _to_response(file)


def delete_file(db: Session, user_id: int, file_id: int) -> None:
    file = get_file(db, user_id, file_id)
    storage_service.move_to_trash(user_id, file.storage_filename)
    db.delete(file)
    db.commit()


def bulk_delete(db: Session, user_id: int, file_ids: list[int]) -> list:
    """Delete multiple files for a user. Returns list of deleted file objects."""
    from app.services.storage_service import resolve_storage_path
    from sqlalchemy import text

    deleted = []
    for file_id in file_ids:
        file = get_file(db, user_id, file_id)
        if file and file.user_id == user_id:
            storage_service.move_to_trash(user_id, file.storage_filename)
            db.delete(file)
            deleted.append(file)
    db.commit()
    return deleted


PREVIEWABLE_EXTENSIONS = frozenset(
    {"pdf", "png", "jpg", "jpeg", "gif", "webp"}
)


def preview_path(db: Session, user_id: int, file_id: int) -> tuple[File, Path]:
    file, path = download_path(db, user_id, file_id)
    if file.extension.lower() not in PREVIEWABLE_EXTENSIONS:
        raise AppError(
            415,
            "preview_unsupported",
            "Pratinjau hanya tersedia untuk PDF dan gambar. "
            "Unduh berkas untuk membukanya.",
        )
    return file, path


def download_path(db: Session, user_id: int, file_id: int) -> tuple[File, Path]:
    file = get_file(db, user_id, file_id)
    path = storage_service.resolve_storage_path(user_id, file.storage_filename)
    if not path.is_file():
        raise AppError(404, "file_not_found", "Berkas fisik tidak ditemukan.")
    return file, path
