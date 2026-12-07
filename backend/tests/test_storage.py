import hashlib
from io import BytesIO
from types import SimpleNamespace

import pytest
from starlette.datastructures import Headers, UploadFile

from app.core.errors import AppError
from app.services import storage_service

PDF = b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\n"


def make_upload(
    data: bytes,
    filename: str = "materi.pdf",
    content_type: str = "application/pdf",
) -> UploadFile:
    return UploadFile(
        file=BytesIO(data),
        filename=filename,
        headers=Headers({"content-type": content_type}),
    )


def test_rejects_unsupported_extension():
    with pytest.raises(AppError) as exc:
        storage_service.validate_upload("program.exe", "application/octet-stream")
    assert exc.value.code == "invalid_file_type"


def test_rejects_mime_mismatch():
    with pytest.raises(AppError) as exc:
        storage_service.validate_upload("materi.pdf", "image/png")
    assert exc.value.code == "invalid_file_type"


def test_accepts_generic_content_type():
    assert storage_service.validate_upload("materi.pdf", "application/octet-stream") == "pdf"


def test_save_upload_writes_file_and_hashes(tmp_path, monkeypatch):
    monkeypatch.setattr(
        storage_service,
        "get_settings",
        lambda: SimpleNamespace(
            storage_root=tmp_path / "uploads", max_upload_size_bytes=1024
        ),
    )

    saved = storage_service.save_upload_sync(
        make_upload(PDF), user_id=7
    )

    path = tmp_path / "uploads" / "7" / saved.storage_filename
    assert path.is_file()
    assert path.read_bytes() == PDF
    assert saved.file_size == len(PDF)
    assert saved.sha256_hash == hashlib.sha256(PDF).hexdigest()
    assert saved.extension == "pdf"
    assert saved.storage_path == f"7/{saved.storage_filename}"


def test_save_upload_rejects_oversize_and_leaves_no_file(tmp_path, monkeypatch):
    monkeypatch.setattr(
        storage_service,
        "get_settings",
        lambda: SimpleNamespace(
            storage_root=tmp_path / "uploads", max_upload_size_bytes=10
        ),
    )

    with pytest.raises(AppError) as exc:
        storage_service.save_upload_sync(make_upload(PDF), user_id=1)

    assert exc.value.status_code == 413
    assert exc.value.code == "file_too_large"
    assert list((tmp_path / "uploads").rglob("*.*")) == []


def test_save_upload_rejects_content_that_does_not_match_extension(
    tmp_path, monkeypatch
):
    monkeypatch.setattr(
        storage_service,
        "get_settings",
        lambda: SimpleNamespace(
            storage_root=tmp_path / "uploads", max_upload_size_bytes=1024
        ),
    )

    with pytest.raises(AppError) as exc:
        storage_service.save_upload_sync(
            make_upload(b"bukan pdf sama sekali", filename="palsu.pdf"), user_id=1
        )

    assert exc.value.code == "invalid_file_content"
    assert list((tmp_path / "uploads").rglob("*.*")) == []


def test_path_traversal_is_rejected(tmp_path, monkeypatch):
    monkeypatch.setattr(
        storage_service,
        "get_settings",
        lambda: SimpleNamespace(
            storage_root=tmp_path / "uploads", max_upload_size_bytes=1024
        ),
    )

    with pytest.raises(AppError):
        storage_service.resolve_storage_path(1, "../evil.pdf")
    with pytest.raises(AppError):
        storage_service.resolve_storage_path(1, "sub/evil.pdf")


def test_move_to_trash(tmp_path, monkeypatch):
    monkeypatch.setattr(
        storage_service,
        "get_settings",
        lambda: SimpleNamespace(
            storage_root=tmp_path / "uploads", max_upload_size_bytes=1024
        ),
    )
    saved = storage_service.save_upload_sync(make_upload(PDF), user_id=3)
    original = tmp_path / "uploads" / "3" / saved.storage_filename
    assert original.is_file()

    storage_service.move_to_trash(3, saved.storage_filename)

    assert not original.exists()
    trashed = tmp_path / "uploads" / "trash" / "3" / saved.storage_filename
    assert trashed.is_file()
