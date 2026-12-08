from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models import User
from app.schemas.search import SearchResponse
from app.services import search_service

router = APIRouter(tags=["search"])


@router.get("/search", response_model=SearchResponse)
def search(
    q: str = Query(default="", max_length=200),
    course_id: int | None = None,
    type: str | None = Query(default=None, max_length=16),
    date_from: date | None = None,
    date_to: date | None = None,
    sort: str = Query(default="relevance", pattern="^(relevance|date|name|size)$"),
    order: str = Query(default="desc", pattern="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SearchResponse:
    return search_service.search_files(
        db,
        user.id,
        q,
        course_id=course_id,
        extension=type,
        date_from=date_from,
        date_to=date_to,
        sort=sort,
        order=order,
        page=page,
        page_size=page_size,
    )
