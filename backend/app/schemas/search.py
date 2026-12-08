from datetime import datetime

from pydantic import BaseModel


class SearchResultItem(BaseModel):
    id: int
    display_filename: str
    original_filename: str
    extension: str
    mime_type: str
    file_size: int
    course_id: int | None
    course_name: str | None
    folder_id: int | None
    document_type: str | None
    topic: str | None
    extraction_status: str | None
    snippet: str
    uploaded_at: datetime
    updated_at: datetime


class SearchResponse(BaseModel):
    items: list[SearchResultItem]
    total: int
    page: int
    page_size: int
    query: str
    engine: str
