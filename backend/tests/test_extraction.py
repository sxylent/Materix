import pymupdf

from app.core.config import get_settings

TXT = b"Integral parsial dan integral substitusi"


def make_pdf(text: str = "Integral parsial") -> bytes:
    document = pymupdf.open()
    page = document.new_page()
    page.insert_text((72, 72), text)
    data = document.tobytes()
    document.close()
    return data


def register(client, email="sari@example.com"):
    response = client.post(
        "/api/auth/register",
        json={"name": "Sari Dewi", "email": email, "password": "rahasia123"},
    )
    assert response.status_code == 201
    return response.json()


def upload(client, filename="catatan.txt", data=TXT, content_type="text/plain"):
    response = client.post(
        "/api/files/upload",
        files=[("files", (filename, data, content_type))],
    )
    assert response.status_code == 200, response.text
    return response.json()["results"][0]


def test_upload_runs_extraction_and_marks_file_ready(client):
    register(client)

    result = upload(client)

    assert result["status"] == "uploaded"
    file = result["file"]
    assert file["status"] == "ready"
    assert file["extraction_status"] == "success"
    assert file["extraction_page_count"] is None
    assert file["extraction_error"] is None

    detail = client.get(f"/api/files/{file['id']}/extraction")
    assert detail.status_code == 200
    body = detail.json()
    assert body["file_id"] == file["id"]
    assert body["extraction_status"] == "success"
    assert "Integral parsial" in body["extracted_text"]
    assert body["processed_at"] is not None


def test_pdf_extraction_records_page_count(client):
    register(client)

    result = upload(
        client, filename="materi.pdf", data=make_pdf(), content_type="application/pdf"
    )

    file = result["file"]
    assert file["status"] == "ready"
    assert file["extraction_status"] == "success"
    assert file["extraction_page_count"] == 1

    detail = client.get(f"/api/files/{file['id']}/extraction").json()
    assert "Integral parsial" in detail["extracted_text"]


def test_empty_document_is_recorded_as_empty(client):
    register(client)

    result = upload(client, data=b"   \n\t  ")

    file = result["file"]
    assert file["status"] == "ready"
    assert file["extraction_status"] == "empty"
    assert file["extraction_error"]

    detail = client.get(f"/api/files/{file['id']}/extraction").json()
    assert detail["extracted_text"] == ""


def test_unsupported_extension_is_recorded(client):
    register(client)

    png = b"\x89PNG\r\n\x1a\n" + b"0" * 32
    result = upload(client, filename="gambar.png", data=png, content_type="image/png")

    file = result["file"]
    assert file["status"] == "ready"
    assert file["extraction_status"] == "unsupported"
    assert "PNG" in file["extraction_error"]


def test_corrupted_pdf_is_recorded_as_failed(client):
    register(client)

    result = upload(
        client,
        filename="rusak.pdf",
        data=b"%PDF-1.4 bukan dokumen utuh",
        content_type="application/pdf",
    )

    file = result["file"]
    assert file["status"] == "failed"
    assert file["extraction_status"] == "failed"
    assert file["extraction_error"]


def test_manual_extraction_can_be_retried(client):
    register(client)
    file = upload(client)["file"]

    first = client.post(f"/api/files/{file['id']}/extract")
    second = client.post(f"/api/files/{file['id']}/extract")

    assert first.status_code == 200, first.text
    assert second.status_code == 200, second.text
    assert second.json()["extraction_status"] == "success"


def test_extraction_is_isolated_between_users(client):
    register(client, email="first@example.com")
    file = upload(client)["file"]

    client.post("/api/auth/logout")
    register(client, email="second@example.com")

    assert client.get(f"/api/files/{file['id']}/extraction").status_code == 404
    assert client.post(f"/api/files/{file['id']}/extract").status_code == 404


def test_bulk_upload_extracts_each_file(client):
    register(client)

    response = client.post(
        "/api/files/upload",
        files=[
            ("files", ("satu.txt", TXT, "text/plain")),
            ("files", ("dua.txt", b"Gerbang logika dan sistem biner", "text/plain")),
            ("files", ("tiga.png", b"\x89PNG\r\n\x1a\n" + b"0" * 32, "image/png")),
        ],
    )

    assert response.status_code == 200
    statuses = [item["file"]["extraction_status"] for item in response.json()["results"]]
    assert statuses == ["success", "success", "unsupported"]

    storage = get_settings().storage_root
    assert storage.is_dir()
