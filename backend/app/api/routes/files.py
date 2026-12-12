from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    Form,
    Query,
    Response,
    UploadFile,
    status,
)
from fastapi.responses import FileResponse as DownloadResponse
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.errors import AppError, error_payload
from app.models import User
from app.schemas.file import (
    BulkDeleteRequest,
    ExtractionResponse,
    FileListResponse,
    FileResponse,
    FileUpdate,
    UploadResponse,
)
from app.services import extraction_service, file_service

router = APIRouter(prefix="/files", tags=["files"])


@router.get("", response_model=FileListResponse)
def list_files(
    course_id: int | None = None,
    folder_id: int | None = None,
    type: str | None = None,
    q: str | None = None,
    unorganized: bool = False,
    sort: str = "date",
    order: str = "desc",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FileListResponse:
    return file_service.list_files(
        db,
        user.id,
        course_id=course_id,
        folder_id=folder_id,
        extension=type,
        q=q,
        unorganized=unorganized,
        sort=sort,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/upload", response_model=UploadResponse)
def upload_files(
    background_tasks: BackgroundTasks,
    files: list[UploadFile] = File(...),
    course_id: int | None = Form(default=None),
    folder_id: int | None = Form(default=None),
    force: bool = Form(default=False),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UploadResponse:
    settings = get_settings()
    response = file_service.upload_files(
        db,
        user.id,
        files,
        course_id=course_id,
        folder_id=folder_id,
        force=force,
        extract_inline=settings.extraction_inline,
    )

    if not settings.extraction_inline:
        for result in response.results:
            if result.status == "uploaded" and result.file is not None:
                background_tasks.add_task(
                    extraction_service.run_extraction_job, result.file.id
                )

    return response


@router.get("/{file_id}", response_model=FileResponse)
def get_file(
    file_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FileResponse:
    file = file_service.get_file(db, user.id, file_id)
    return file_service._to_response(file)


@router.patch("/{file_id}", response_model=FileResponse)
def update_file(
    file_id: int,
    payload: FileUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FileResponse:
    return file_service.update_file(db, user.id, file_id, payload)


@router.delete("/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_file(
    file_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    file_service.delete_file(db, user.id, file_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/{file_id}/download")
def download_file(
    file_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DownloadResponse:
    file, path = file_service.download_path(db, user.id, file_id)
    return DownloadResponse(
        path=path,
        media_type=file.mime_type,
        filename=file.display_filename,
    )


@router.get("/{file_id}/preview")
def preview_file(
    file_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DownloadResponse:
    file, path = file_service.preview_path(db, user.id, file_id)
    return DownloadResponse(
        path=path,
        media_type=file.mime_type,
        filename=file.display_filename,
        content_disposition_type="inline",
        headers={
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, no-store",
            "Cross-Origin-Resource-Policy": "same-site",
        },
    )


@router.get("/{file_id}/extraction", response_model=ExtractionResponse)
def get_file_extraction(
    file_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ExtractionResponse:
    try:
        extraction = extraction_service.get_extraction(db, user.id, file_id)
    except extraction_service.ExtractionNotFound:
        raise AppError(
            404,
            "extraction_not_found",
            "Hasil ekstraksi belum tersedia untuk berkas ini.",
        ) from None
    return extraction_service.to_response(extraction)


@router.post("/{file_id}/extract", response_model=ExtractionResponse)
def extract_file(
    file_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ExtractionResponse:
    extraction = extraction_service.run_extraction(db, user.id, file_id)
    return extraction_service.to_response(extraction)


@router.post("/bulk-delete", status_code=status.HTTP_200_OK)
def bulk_delete_files(
    payload: BulkDeleteRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    deleted = file_service.bulk_delete(db, user.id, payload.file_ids)
    return {"deleted_count": len(deleted), "ids": [f.id for f in deleted]}
