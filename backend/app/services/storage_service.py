"""Local filesystem storage for uploaded documents.

Physical files live outside the web root under ``storage/uploads/{user_id}``
with UUID-based names. The original filename is never used on disk, so two
uploads can never overwrite each other.
"""

from __future__ import annotations

import hashlib
import shutil
from dataclasses import dataclass
from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile

from app.core.config import get_settings
from app.core.errors import AppError

ALLOWED_EXTENSIONS = {
    "pdf",
    "docx",
    "pptx",
    "xlsx",
    "txt",
    "md",
    "png",
    "jpg",
    "jpeg",
    "gif",
    "webp",
}

MIME_BY_EXTENSION: dict[str, set[str]] = {
    "pdf": {"application/pdf"},
    "docx": {
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    },
    "pptx": {
        "application/vnd.openxmlformats-officedocument.presentationml.presentation"
    },
    "xlsx": {"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"},
    "txt": {"text/plain"},
    "md": {"text/markdown", "text/plain"},
    "png": {"image/png"},
    "jpg": {"image/jpeg"},
    "jpeg": {"image/jpeg"},
    "gif": {"image/gif"},
    "webp": {"image/webp"},
}

DEFAULT_MIME_BY_EXTENSION = {
    "pdf": "application/pdf",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "txt": "text/plain",
    "md": "text/markdown",
    "png": "image/png",
    "jpg": "image/jpeg",
    "jpeg": "image/jpeg",
    "gif": "image/gif",
    "webp": "image/webp",
}

GENERIC_CONTENT_TYPES = {"", "application/octet-stream", "binary/octet-stream"}

ZIP_SIGNATURE = b"PK\x03\x04"
CHUNK_SIZE = 1024 * 1024


@dataclass(frozen=True)
class SavedUpload:
    original_filename: str
    display_filename: str
    storage_filename: str
    storage_path: str
    extension: str
    mime_type: str
    file_size: int
    sha256_hash: str


def _extension(filename: str) -> str:
    return Path(filename).suffix.lower().lstrip(".")


def validate_upload(filename: str, content_type: str | None) -> str:
    """Validate extension and declared MIME type before touching the disk."""
    extension = _extension(filename)
    if extension not in ALLOWED_EXTENSIONS:
        raise AppError(
            400,
            "invalid_file_type",
            "Jenis berkas tidak didukung. Gunakan PDF, DOCX, PPTX, XLSX, TXT, MD, atau gambar.",
        )

    declared = (content_type or "").split(";")[0].strip().lower()
    allowed = MIME_BY_EXTENSION.get(extension, set())
    if declared and declared not in GENERIC_CONTENT_TYPES and declared not in allowed:
        raise AppError(
            400,
            "invalid_file_type",
            "Tipe konten berkas tidak sesuai dengan ekstensinya.",
        )
    return extension


def sanitize_filename(filename: str, extension: str | None = None) -> str:
    """Return a safe display name, stripping paths and unsafe characters."""
    base = Path((filename or "").replace("\\", "/")).name
    cleaned = "".join(
        character
        for character in base
        if character >= " " and character not in '<>:"/\\|?*'
    ).strip(" .")
    if not cleaned:
        cleaned = f"berkas.{extension}" if extension else "berkas"
    return cleaned


def _looks_like_expected_content(extension: str, head: bytes) -> bool:
    if extension == "pdf":
        return head.startswith(b"%PDF")
    if extension in {"docx", "pptx", "xlsx"}:
        return head.startswith(ZIP_SIGNATURE)
    if extension in {"png"}:
        return head.startswith(b"\x89PNG\r\n\x1a\n")
    if extension in {"jpg", "jpeg"}:
        return head.startswith(b"\xff\xd8\xff")
    if extension == "gif":
        return head.startswith(b"GIF87a") or head.startswith(b"GIF89a")
    if extension == "webp":
        return head.startswith(b"RIFF") and head[8:12] == b"WEBP"
    if extension in {"txt", "md"}:
        return b"\x00" not in head
    return True


def _storage_root() -> Path:
    return Path(get_settings().storage_root)


def user_directory(user_id: int) -> Path:
    directory = _storage_root() / str(user_id)
    directory.mkdir(parents=True, exist_ok=True)
    return directory


def resolve_storage_path(user_id: int, storage_filename: str) -> Path:
    """Resolve a stored filename, rejecting traversal attempts."""
    candidate = Path(str(storage_filename).replace("\\", "/"))
    if (
        candidate.is_absolute()
        or len(candidate.parts) != 1
        or candidate.name in {"", ".", ".."}
        or ".." in candidate.parts
    ):
        raise AppError(400, "invalid_storage_path", "Nama berkas penyimpanan tidak valid.")

    directory = (_storage_root() / str(user_id)).resolve()
    resolved = (directory / candidate.name).resolve()
    if resolved.parent != directory:
        raise AppError(400, "invalid_storage_path", "Nama berkas penyimpanan tidak valid.")
    return resolved


def save_upload_sync(upload: UploadFile, user_id: int) -> SavedUpload:
    """Stream an upload to disk, enforcing size and content validation."""
    original_filename = sanitize_filename(upload.filename or "berkas")
    extension = validate_upload(original_filename, upload.headers.get("content-type"))
    display_filename = sanitize_filename(original_filename, extension)
    mime_type = DEFAULT_MIME_BY_EXTENSION.get(extension, "application/octet-stream")

    settings = get_settings()
    max_bytes = settings.max_upload_size_bytes
    directory = user_directory(user_id)
    storage_filename = f"{uuid4().hex}.{extension}"
    temporary = directory / f".{storage_filename}.part"
    final = directory / storage_filename

    digest = hashlib.sha256()
    size = 0
    head = b""

    try:
        with temporary.open("wb") as target:
            while True:
                chunk = upload.file.read(CHUNK_SIZE)
                if not chunk:
                    break
                size += len(chunk)
                if size > max_bytes:
                    limit_mb = max(1, max_bytes // (1024 * 1024))
                    raise AppError(
                        413,
                        "file_too_large",
                        f"Ukuran berkas melebihi batas {limit_mb} MB.",
                    )
                if len(head) < 32:
                    head += chunk[: 32 - len(head)]
                digest.update(chunk)
                target.write(chunk)

        if size == 0:
            raise AppError(400, "empty_file", "Berkas kosong tidak dapat diunggah.")

        if not _looks_like_expected_content(extension, head):
            raise AppError(
                400,
                "invalid_file_content",
                "Isi berkas tidak sesuai dengan ekstensinya.",
            )

        temporary.replace(final)
    except Exception:
        temporary.unlink(missing_ok=True)
        raise

    return SavedUpload(
        original_filename=original_filename,
        display_filename=display_filename,
        storage_filename=storage_filename,
        storage_path=f"{user_id}/{storage_filename}",
        extension=extension,
        mime_type=mime_type,
        file_size=size,
        sha256_hash=digest.hexdigest(),
    )


def delete_stored(user_id: int, storage_filename: str) -> None:
    """Remove a stored file that never became a database record."""
    try:
        resolve_storage_path(user_id, storage_filename).unlink(missing_ok=True)
    except AppError:
        return


def move_to_trash(user_id: int, storage_filename: str) -> None:
    """Move a file into the per-user trash directory instead of deleting it."""
    source = resolve_storage_path(user_id, storage_filename)
    if not source.exists():
        return

    trash_directory = _storage_root() / "trash" / str(user_id)
    trash_directory.mkdir(parents=True, exist_ok=True)
    target = trash_directory / source.name
    if target.exists():
        target = trash_directory / f"{uuid4().hex}-{source.name}"
    shutil.move(str(source), str(target))
