from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models import User
from app.schemas.assignment import (
    AssignmentCreate,
    AssignmentDetailResponse,
    AssignmentFileAttachResponse,
    AssignmentFileLink,
    AssignmentListResponse,
    AssignmentResponse,
    AssignmentUpdate,
)
from app.services import assignment_service

router = APIRouter(prefix="/assignments", tags=["assignments"])


@router.post("", response_model=AssignmentResponse, status_code=status.HTTP_201_CREATED)
def create_assignment(
    payload: AssignmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return assignment_service.create_assignment(db, current_user.id, payload)


@router.get("", response_model=AssignmentListResponse)
def list_assignments(
    course_id: int | None = Query(None),
    status: str | None = Query(None, pattern="^(not_started|in_progress|completed)$"),
    sort: str = Query("due_date", pattern="^(due_date|title|priority|status|created_at)$"),
    order: str = Query("asc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return assignment_service.list_assignments(
        db, current_user.id, course_id, status, sort, order, page, page_size
    )


@router.get("/overdue", response_model=AssignmentListResponse)
def get_overdue_assignments(
    course_id: int | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return assignment_service.get_overdue_assignments(
        db, current_user.id, course_id, page, page_size
    )


@router.get("/upcoming", response_model=AssignmentListResponse)
def get_upcoming_assignments(
    course_id: int | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return assignment_service.get_upcoming_assignments(
        db, current_user.id, course_id, page, page_size
    )


@router.get("/{assignment_id}", response_model=AssignmentDetailResponse)
def get_assignment(
    assignment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return assignment_service.get_assignment_detail(db, current_user.id, assignment_id)


@router.patch("/{assignment_id}", response_model=AssignmentResponse)
def update_assignment(
    assignment_id: int,
    payload: AssignmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return assignment_service.update_assignment(db, current_user.id, assignment_id, payload)


@router.delete("/{assignment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_assignment(
    assignment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    assignment_service.delete_assignment(db, current_user.id, assignment_id)


@router.post("/{assignment_id}/files", response_model=AssignmentFileAttachResponse)
def attach_file(
    assignment_id: int,
    payload: AssignmentFileLink,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return assignment_service.attach_file(db, current_user.id, assignment_id, payload)


@router.delete("/{assignment_id}/files/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
def detach_file(
    assignment_id: int,
    file_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    assignment_service.detach_file(db, current_user.id, assignment_id, file_id)