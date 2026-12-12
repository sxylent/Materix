from uuid import uuid4

from sqlalchemy import func, or_, select, update
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models import Course, File, Semester
from app.schemas.course import (
    CourseCreate,
    CourseListResponse,
    CourseResponse,
    CourseUpdate,
)


def _file_stats(db: Session, course_id: int) -> tuple[int, int]:
    count, size = db.execute(
        select(
            func.count(File.id),
            func.coalesce(func.sum(File.file_size), 0),
        ).where(File.course_id == course_id)
    ).one()
    return int(count or 0), int(size or 0)


def _to_response(db: Session, course: Course) -> CourseResponse:
    file_count, storage_bytes = _file_stats(db, course.id)
    return CourseResponse.model_validate(course).model_copy(
        update={
            "semester_name": course.semester.name,
            "file_count": file_count,
            "storage_bytes": storage_bytes,
        }
    )


def _owned_semester(db: Session, user_id: int, semester_id: int) -> Semester:
    semester = db.scalar(
        select(Semester).where(
            Semester.id == semester_id, Semester.user_id == user_id
        )
    )
    if semester is None:
        raise AppError(404, "semester_not_found", "Semester tidak ditemukan.")
    return semester


def get_course(db: Session, user_id: int, course_id: int) -> Course:
    course = db.scalar(
        select(Course).where(Course.id == course_id, Course.user_id == user_id)
    )
    if course is None:
        raise AppError(404, "course_not_found", "Mata kuliah tidak ditemukan.")
    return course


def _ensure_unique_code(
    db: Session, user_id: int, code: str, exclude_id: int | None = None
) -> None:
    query = select(Course).where(
        Course.user_id == user_id, func.lower(Course.course_code) == code.lower()
    )
    if exclude_id is not None:
        query = query.where(Course.id != exclude_id)
    if db.scalar(query) is not None:
        raise AppError(
            409,
            "course_code_taken",
            "Kode mata kuliah sudah dipakai. Gunakan kode lain.",
        )


def _generated_course_code(db: Session, user_id: int) -> str:
    while True:
        code = f"AUTO-{uuid4().hex[:16].upper()}"
        exists = db.scalar(
            select(Course.id).where(
                Course.user_id == user_id,
                func.lower(Course.course_code) == code.lower(),
            )
        )
        if exists is None:
            return code


def list_courses(
    db: Session,
    user_id: int,
    semester_id: int | None = None,
    q: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> CourseListResponse:
    filters = [Course.user_id == user_id]
    if semester_id is not None:
        filters.append(Course.semester_id == semester_id)
    if q:
        pattern = f"%{q.strip().lower()}%"
        filters.append(
            or_(
                func.lower(Course.course_name).like(pattern),
                func.lower(Course.course_code).like(pattern),
            )
        )

    total = (
        db.scalar(select(func.count()).select_from(Course).where(*filters)) or 0
    )
    courses = db.scalars(
        select(Course)
        .where(*filters)
        .order_by(Course.course_name.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return CourseListResponse(
        items=[_to_response(db, course) for course in courses],
        total=total,
        page=page,
        page_size=page_size,
    )


def create_course(
    db: Session, user_id: int, payload: CourseCreate
) -> CourseResponse:
    _owned_semester(db, user_id, payload.semester_id)
    values = payload.model_dump()
    values["course_code"] = payload.course_code or _generated_course_code(db, user_id)
    if payload.course_code:
        _ensure_unique_code(db, user_id, payload.course_code)

    course = Course(user_id=user_id, **values)
    db.add(course)
    db.commit()
    db.refresh(course)
    return _to_response(db, course)


def update_course(
    db: Session, user_id: int, course_id: int, payload: CourseUpdate
) -> CourseResponse:
    course = get_course(db, user_id, course_id)
    changes = payload.model_dump(exclude_unset=True)

    if "semester_id" in changes and changes["semester_id"] is not None:
        _owned_semester(db, user_id, changes["semester_id"])
    if "course_code" in changes and changes["course_code"] is not None:
        _ensure_unique_code(
            db, user_id, changes["course_code"], exclude_id=course.id
        )

    for field, value in changes.items():
        if field == "description" and value is None:
            setattr(course, field, None)
        elif value is not None:
            setattr(course, field, value)

    db.commit()
    db.refresh(course)
    return _to_response(db, course)


def delete_course(
    db: Session, user_id: int, course_id: int, keep_files: bool = False
) -> None:
    course = get_course(db, user_id, course_id)
    file_count, _ = _file_stats(db, course.id)
    if file_count > 0 and not keep_files:
        raise AppError(
            409,
            "course_not_empty",
            "Mata kuliah masih memiliki berkas. Pilih untuk mempertahankan berkas atau hapus terlebih dahulu.",
            {"file_count": file_count},
        )

    if keep_files and file_count > 0:
        db.execute(
            update(File)
            .where(File.course_id == course.id)
            .values(course_id=None, folder_id=None)
        )

    db.delete(course)
    db.commit()
