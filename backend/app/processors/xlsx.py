from __future__ import annotations

import logging
from pathlib import Path

from openpyxl import load_workbook

from app.processors.base import ExtractionResult, failure, success
from app.utils.text import normalize_text

logger = logging.getLogger(__name__)


def extract_xlsx(path: Path) -> ExtractionResult:
    workbook = None
    try:
        workbook = load_workbook(path, read_only=True, data_only=True)
        sheet_names = list(workbook.sheetnames)
        chunks: list[str] = []
        for sheet_name in sheet_names:
            worksheet = workbook[sheet_name]
            rows: list[str] = []
            for row in worksheet.iter_rows(values_only=True):
                cells = [
                    str(value).strip()
                    for value in row
                    if value is not None and str(value).strip()
                ]
                if cells:
                    rows.append(" | ".join(cells))
            if rows:
                chunks.append(f"[{sheet_name}]\n" + "\n".join(rows))
        return success(
            normalize_text("\n\n".join(chunks)), page_count=len(sheet_names) or None
        )
    except Exception:
        logger.warning("XLSX extraction failed for %s", path, exc_info=True)
        return failure(
            "Gagal mengekstrak teks XLSX. Berkas mungkin rusak atau bukan spreadsheet Excel."
        )
    finally:
        if workbook is not None:
            workbook.close()
