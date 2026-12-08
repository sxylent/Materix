import base64

PNG_1X1 = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk"
    "+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
)
MINIMAL_PDF = b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"


def register(client, email="pratinjau@example.com"):
    response = client.post(
        "/api/auth/register",
        json={"name": "Bima", "email": email, "password": "rahasia123"},
    )
    assert response.status_code == 201, response.text
    return response.json()


def upload(client, filename, content, mime):
    response = client.post(
        "/api/files/upload", files=[("files", (filename, content, mime))]
    )
    assert response.status_code == 200, response.text
    result = response.json()["results"][0]
    assert result["status"] == "uploaded", result
    return result["file"]


def test_pdf_preview_is_inline_and_served_securely(client):
    register(client)
    file = upload(client, "materi.pdf", MINIMAL_PDF, "application/pdf")

    response = client.get(f"/api/files/{file['id']}/preview")

    assert response.status_code == 200, response.text
    assert response.headers["content-type"] == "application/pdf"
    assert response.headers["content-disposition"].startswith("inline")
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["cache-control"] == "private, no-store"
    assert (
        response.headers["cross-origin-resource-policy"] == "same-site"
    ), "frontend and API run on different localhost ports"
    assert response.content == MINIMAL_PDF


def test_image_preview_is_inline(client):
    register(client)
    file = upload(client, "diagram.png", PNG_1X1, "image/png")

    response = client.get(f"/api/files/{file['id']}/preview")

    assert response.status_code == 200, response.text
    assert response.headers["content-type"] == "image/png"
    assert response.headers["content-disposition"].startswith("inline")
    assert response.content == PNG_1X1


def test_preview_rejects_unsupported_type(client):
    register(client)
    file = upload(client, "catatan.txt", b"teks biasa", "text/plain")

    response = client.get(f"/api/files/{file['id']}/preview")

    assert response.status_code == 415
    assert response.json()["error"]["code"] == "preview_unsupported"


def test_preview_is_isolated_between_users(client):
    register(client)
    file = upload(client, "materi.pdf", MINIMAL_PDF, "application/pdf")

    client.post("/api/auth/logout")
    register(client, email="lain@example.com")

    response = client.get(f"/api/files/{file['id']}/preview")
    assert response.status_code == 404


def test_download_stays_attachment(client):
    register(client)
    file = upload(client, "materi.pdf", MINIMAL_PDF, "application/pdf")

    response = client.get(f"/api/files/{file['id']}/download")
    assert response.status_code == 200
    assert response.headers["content-disposition"].startswith("attachment")
