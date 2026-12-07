from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models import User
from app.schemas.semester import SemesterCreate, SemesterResponse, SemesterUpdate
from app.services import semester_service

router = APIRouter(prefix="/semesters", tags=["semesters"])


@router.get("", response_model=list[SemesterResponse])
def list_semesters(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[SemesterResponse]:
    return semester_service.list_semesters(db, user.id)


@router.post("", response_model=SemesterResponse, status_code=status.HTTP_201_CREATED)
def create_semester(
    payload: SemesterCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SemesterResponse:
    return semester_service.create_semester(db, user.id, payload)


@router.get("/{semester_id}", response_model=SemesterResponse)
def get_semester(
    semester_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SemesterResponse:
    semester = semester_service.get_semester(db, user.id, semester_id)
    return semester_service._to_response(db, semester)


@router.patch("/{semester_id}", response_model=SemesterResponse)
def update_semester(
    semester_id: int,
    payload: SemesterUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SemesterResponse:
    return semester_service.update_semester(db, user.id, semester_id, payload)


@router.delete("/{semester_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_semester(
    semester_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    semester_service.delete_semester(db, user.id, semester_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
