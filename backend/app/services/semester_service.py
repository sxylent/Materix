from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models import Course, Semester
from app.schemas.semester import SemesterCreate, SemesterResponse, SemesterUpdate


def _course_count(db: Session, semester_id: int) -> int:
    return (
        db.scalar(
            select(func.count())
            .select_from(Course)
            .where(Course.semester_id == semester_id)
        )
        or 0
    )


def _to_response(db: Session, semester: Semester) -> SemesterResponse:
    return SemesterResponse.model_validate(semester).model_copy(
        update={"course_count": _course_count(db, semester.id)}
    )


def list_semesters(db: Session, user_id: int) -> list[SemesterResponse]:
    semesters = db.scalars(
        select(Semester)
        .where(Semester.user_id == user_id)
        .order_by(Semester.is_active.desc(), Semester.created_at.desc())
    ).all()
    return [_to_response(db, semester) for semester in semesters]


def get_semester(db: Session, user_id: int, semester_id: int) -> Semester:
    semester = db.scalar(
        select(Semester).where(
            Semester.id == semester_id, Semester.user_id == user_id
        )
    )
    if semester is None:
        raise AppError(
            404, "semester_not_found", "Semester tidak ditemukan."
        )
    return semester


def create_semester(
    db: Session, user_id: int, payload: SemesterCreate
) -> SemesterResponse:
    total = (
        db.scalar(
            select(func.count())
            .select_from(Semester)
            .where(Semester.user_id == user_id)
        )
        or 0
    )
    is_active = payload.is_active or total == 0

    if is_active:
        db.execute(
            update(Semester)
            .where(Semester.user_id == user_id)
            .values(is_active=False)
        )

    semester = Semester(
        user_id=user_id,
        name=payload.name,
        academic_year=payload.academic_year,
        term=payload.term,
        is_active=is_active,
    )
    db.add(semester)
    db.commit()
    db.refresh(semester)
    return _to_response(db, semester)


def update_semester(
    db: Session, user_id: int, semester_id: int, payload: SemesterUpdate
) -> SemesterResponse:
    semester = get_semester(db, user_id, semester_id)
    changes = payload.model_dump(exclude_unset=True)

    if changes.get("is_active") is True:
        db.execute(
            update(Semester)
            .where(Semester.user_id == user_id, Semester.id != semester.id)
            .values(is_active=False)
        )

    for field, value in changes.items():
        setattr(semester, field, value)

    db.commit()
    db.refresh(semester)
    return _to_response(db, semester)


def delete_semester(db: Session, user_id: int, semester_id: int) -> None:
    semester = get_semester(db, user_id, semester_id)
    count = _course_count(db, semester.id)
    if count > 0:
        raise AppError(
            409,
            "semester_not_empty",
            "Semester masih memiliki mata kuliah. Hapus atau pindahkan mata kuliah terlebih dahulu.",
            {"course_count": count},
        )

    db.delete(semester)
    db.commit()
