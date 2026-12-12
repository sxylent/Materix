from __future__ import annotations

import logging

from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models import DocumentExtraction, File, utcnow
from app.processors import extract_document
from app.processors.base import ExtractionResult, failure
from app.schemas.file import ExtractionResponse
from app.services import classification_service, file_service, storage_service

logger = logging.getLogger(__name__)

FILE_STATUS_BY_EXTRACTION = {
    "success": "ready",
    "empty": "ready",
    "unsupported": "ready",
    "failed": "failed",
}


class ExtractionNotFound(Exception):
    pass


def get_extraction(db: Session, user_id: int, file_id: int) -> DocumentExtraction:
    file = file_service.get_file(db, user_id, file_id)
    extraction = file.extraction
    if extraction is None:
        raise ExtractionNotFound()
    return extraction


def _extract(file: File, user_id: int) -> ExtractionResult:
    try:
        path = storage_service.resolve_storage_path(user_id, file.storage_filename)
    except Exception:
        logger.warning(
            "Cannot resolve storage path for file %s", file.id, exc_info=True
        )
        return failure("Berkas fisik tidak ditemukan di penyimpanan lokal.")

    if not path.is_file():
        return failure("Berkas fisik tidak ditemukan di penyimpanan lokal.")

    try:
        return extract_document(path, file.extension)
    except Exception:
        logger.exception("Unexpected extraction error for file %s", file.id)
        return failure("Terjadi kesalahan tak terduga saat memproses dokumen.")


def run_extraction(db: Session, user_id: int, file_id: int) -> DocumentExtraction:
    file = file_service.get_file(db, user_id, file_id)
    extraction = file.extraction
    if extraction is None:
        extraction = DocumentExtraction(file_id=file.id)
        db.add(extraction)

    extraction.extraction_status = "processing"
    extraction.extraction_error = None
    file.status = "processing"
    db.commit()

    result = _extract(file, user_id)

    extraction.extracted_text = result.text
    extraction.extraction_status = result.status
    extraction.page_count = result.page_count
    extraction.extraction_error = result.error
    extraction.processed_at = utcnow()
    file.status = FILE_STATUS_BY_EXTRACTION.get(result.status, "ready")
    db.commit()
    db.refresh(extraction)

    # Auto-run classification after successful extraction
    if result.status == "success" and result.text:
        try:
            classification_service.run_classification(db, user_id, file_id)
        except Exception:
            logger.exception("Auto-classification failed for file %s", file_id)

    return extraction


def run_extraction_job(file_id: int) -> None:
    """Background entrypoint: opens its own session and never raises."""
    db = SessionLocal()
    try:
        file = db.get(File, file_id)
        if file is None:
            return
        run_extraction(db, file.user_id, file_id)
    except Exception:
        logger.exception("Background extraction failed for file %s", file_id)
        db.rollback()
    finally:
        db.close()


def to_response(extraction: DocumentExtraction) -> ExtractionResponse:
    return ExtractionResponse(
        file_id=extraction.file_id,
        extracted_text=extraction.extracted_text,
        extraction_status=extraction.extraction_status,
        page_count=extraction.page_count,
        extraction_error=extraction.extraction_error,
        processed_at=extraction.processed_at,
    )
