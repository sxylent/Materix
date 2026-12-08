from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models import User
from app.schemas.classification import (
    ClassificationAccept,
    ClassificationListResponse,
    ClassificationResponse,
    ClassificationUpdate,
)
from app.services import classification_service

router = APIRouter(tags=["classification"])


@router.post("/files/{file_id}/classify", response_model=ClassificationResponse)
def classify_file(
    file_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ClassificationResponse:
    return classification_service.run_classification(db, user.id, file_id)


@router.get("/classification/pending", response_model=ClassificationListResponse)
def list_pending(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ClassificationListResponse:
    return classification_service.list_pending(db, user.id)


@router.get(
    "/classification/{result_id}", response_model=ClassificationResponse
)
def get_classification(
    result_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ClassificationResponse:
    return classification_service.get_result(db, user.id, result_id)


@router.post(
    "/classification/{result_id}/accept", response_model=ClassificationResponse
)
def accept_classification(
    result_id: int,
    payload: ClassificationAccept,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ClassificationResponse:
    return classification_service.accept(db, user.id, result_id, payload)


@router.post(
    "/classification/{result_id}/reject", response_model=ClassificationResponse
)
def reject_classification(
    result_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ClassificationResponse:
    return classification_service.reject(db, user.id, result_id)


@router.patch(
    "/classification/{result_id}", response_model=ClassificationResponse
)
def update_classification(
    result_id: int,
    payload: ClassificationUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ClassificationResponse:
    return classification_service.update(db, user.id, result_id, payload)
