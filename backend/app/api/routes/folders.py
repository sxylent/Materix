from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models import User
from app.schemas.folder import FolderCreate, FolderResponse, FolderUpdate
from app.services import folder_service

router = APIRouter(prefix="/folders", tags=["folders"])


@router.get("", response_model=list[FolderResponse])
def list_folders(
    course_id: int | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[FolderResponse]:
    return folder_service.list_folders(db, user.id, course_id=course_id)


@router.post("", response_model=FolderResponse, status_code=status.HTTP_201_CREATED)
def create_folder(
    payload: FolderCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FolderResponse:
    return folder_service.create_folder(db, user.id, payload)


@router.patch("/{folder_id}", response_model=FolderResponse)
def update_folder(
    folder_id: int,
    payload: FolderUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FolderResponse:
    return folder_service.update_folder(db, user.id, folder_id, payload)


@router.delete("/{folder_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_folder(
    folder_id: int,
    recursive: bool = Query(default=False),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    folder_service.delete_folder(db, user.id, folder_id, recursive=recursive)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
