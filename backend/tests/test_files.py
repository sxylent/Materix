from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.main import app

PDF = b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\n"
TXT = b"catatan kuliah"


def register(client, email="budi@example.com"):
    response = client.post(
        "/api/auth/register",
        json={"name": "Budi Santoso", "email": email, "password": "rahasia123"},
    )
    assert response.status_code == 201
    return response.json()


def create_course(client, code="KAL-101"):
    semester = client.post(
        "/api/semesters",
        json={
            "name": "Semester Ganjil",
            "academic_year": "2026/2027",
            "term": "ganjil",
            "is_active": True,
        },
    ).json()
    response = client.post(
        "/api/courses",
        json={
            "semester_id": semester["id"],
            "course_name": "Kalkulus I",
            "course_code": code,
        },
    )
    assert response.status_code == 201
    return response.json()


def create_folder(client, course_id, name="Materi"):
    response = client.post(
        "/api/folders", json={"course_id": course_id, "folder_name": name}
    )
    assert response.status_code == 201
    return response.json()


def upload(
    client,
    filename="materi.pdf",
    data=PDF,
    content_type="application/pdf",
    **form,
):
    return client.post(
        "/api/files/upload",
        files=[("files", (filename, data, content_type))],
        data={key: str(value) for key, value in form.items()},
    )


def test_upload_stores_file_and_returns_metadata(client):
    register(client)
    course = create_course(client)

    response = upload(client, course_id=course["id"])

    assert response.status_code == 200
    result = response.json()["results"][0]
    assert result["status"] == "uploaded"
    file = result["file"]
    assert file["original_filename"] == "materi.pdf"
    assert file["display_filename"] == "materi.pdf"
    assert file["course_id"] == course["id"]
    assert file["extension"] == "pdf"
    assert file["file_size"] == len(PDF)
    assert file["status"] == "uploaded"

    fetched = client.get(f"/api/files/{file['id']}")
    assert fetched.status_code == 200
    assert fetched.json()["original_filename"] == "materi.pdf"

    stored = list(Path(get_settings().storage_root).rglob("*.pdf"))
    assert stored
    assert stored[0].read_bytes() == PDF


def test_duplicate_upload_is_reported_and_force_allows_it(client):
    register(client)

    first = upload(client)
    assert first.json()["results"][0]["status"] == "uploaded"

    duplicate = upload(client)
    result = duplicate.json()["results"][0]
    assert result["status"] == "duplicate"
    assert result["duplicate_of"] == first.json()["results"][0]["file"]["id"]
    assert client.get("/api/files").json()["total"] == 1

    forced = upload(client, force=True)
    assert forced.json()["results"][0]["status"] == "uploaded"
    assert client.get("/api/files").json()["total"] == 2


def test_upload_rejects_wrong_type_and_oversize(client):
    register(client)

    wrong = upload(client, filename="program.exe", data=b"MZ", content_type="application/octet-stream")
    assert wrong.status_code == 200
    wrong_result = wrong.json()["results"][0]
    assert wrong_result["status"] == "rejected"
    assert "tidak didukung" in wrong_result["error"].lower()

    oversize = upload(
        client,
        filename="besar.pdf",
        data=PDF + b"x" * (1024 * 1024),
        content_type="application/pdf",
    )
    oversize_result = oversize.json()["results"][0]
    assert oversize_result["status"] == "rejected"
    assert "ukuran" in oversize_result["error"].lower()
    assert client.get("/api/files").json()["total"] == 0


def test_upload_to_unknown_course_is_rejected(client):
    register(client)

    response = upload(client, course_id=999)

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "course_not_found"


def test_upload_into_folder_derives_course(client):
    register(client)
    course = create_course(client)
    folder = create_folder(client, course["id"])

    result = upload(client, folder_id=folder["id"]).json()["results"][0]

    assert result["status"] == "uploaded"
    assert result["file"]["course_id"] == course["id"]
    assert result["file"]["folder_id"] == folder["id"]


def test_list_files_filters_sorts_and_paginates(client):
    register(client)
    course = create_course(client)
    other_course_semester = client.post(
        "/api/semesters",
        json={"name": "Genap", "academic_year": "2026/2027", "term": "genap"},
    ).json()
    other_course = client.post(
        "/api/courses",
        json={
            "semester_id": other_course_semester["id"],
            "course_name": "Kimia",
            "course_code": "KIM-101",
        },
    ).json()

    upload(client, filename="kalkulus.pdf", course_id=course["id"])
    upload(
        client,
        filename="kimia.pdf",
        data=PDF + b"kimia",
        course_id=other_course["id"],
    )
    upload(client, filename="catatan.txt", data=TXT, content_type="text/plain")
    upload(
        client,
        filename="besar.pdf",
        data=PDF + b"tambahan",
        content_type="application/pdf",
    )

    by_course = client.get(f"/api/files?course_id={course['id']}").json()
    assert by_course["total"] == 1
    assert by_course["items"][0]["original_filename"] == "kalkulus.pdf"

    by_type = client.get("/api/files?type=txt").json()
    assert by_type["total"] == 1
    assert by_type["items"][0]["original_filename"] == "catatan.txt"

    by_query = client.get("/api/files?q=kimia").json()
    assert by_query["total"] == 1

    sorted_files = client.get("/api/files?sort=size&order=desc").json()
    sizes = [item["file_size"] for item in sorted_files["items"]]
    assert sizes == sorted(sizes, reverse=True)

    page = client.get("/api/files?page=2&page_size=2").json()
    assert page["total"] == 4
    assert len(page["items"]) == 2


def test_rename_and_move_file(client):
    register(client)
    course = create_course(client)
    folder = create_folder(client, course["id"])
    file = upload(client, course_id=course["id"]).json()["results"][0]["file"]

    renamed = client.patch(
        f"/api/files/{file['id']}", json={"display_filename": "Catatan Kalkulus.pdf"}
    )
    assert renamed.status_code == 200
    assert renamed.json()["display_filename"] == "Catatan Kalkulus.pdf"
    assert renamed.json()["original_filename"] == "materi.pdf"

    wrong_extension = client.patch(
        f"/api/files/{file['id']}", json={"display_filename": "Catatan.txt"}
    )
    assert wrong_extension.status_code == 400
    assert wrong_extension.json()["error"]["code"] == "extension_mismatch"

    moved = client.patch(
        f"/api/files/{file['id']}", json={"folder_id": folder["id"]}
    )
    assert moved.status_code == 200
    assert moved.json()["folder_id"] == folder["id"]
    assert moved.json()["course_id"] == course["id"]

    unorganized = client.patch(f"/api/files/{file['id']}", json={"course_id": None})
    assert unorganized.status_code == 200
    assert unorganized.json()["course_id"] is None
    assert unorganized.json()["folder_id"] is None


def test_download_returns_original_bytes(client):
    register(client)
    file = upload(client).json()["results"][0]["file"]

    response = client.get(f"/api/files/{file['id']}/download")

    assert response.status_code == 200
    assert response.content == PDF
    assert "attachment" in response.headers["content-disposition"]
    assert "materi.pdf" in response.headers["content-disposition"]


def test_delete_moves_file_to_trash(client):
    register(client)
    file = upload(client).json()["results"][0]["file"]

    response = client.delete(f"/api/files/{file['id']}")

    assert response.status_code == 204
    assert client.get(f"/api/files/{file['id']}").status_code == 404
    trash = Path(get_settings().storage_root) / "trash"
    assert list(trash.rglob("*.pdf"))


def test_file_operations_are_isolated_per_user(client):
    register(client)
    file = upload(client).json()["results"][0]["file"]

    other = TestClient(app)
    register(other, email="siti@example.com")

    assert other.get(f"/api/files/{file['id']}").status_code == 404
    assert other.patch(
        f"/api/files/{file['id']}", json={"display_filename": "X.pdf"}
    ).status_code == 404
    assert other.delete(f"/api/files/{file['id']}").status_code == 404
    assert other.get(f"/api/files/{file['id']}/download").status_code == 404
    assert other.get("/api/files").json()["total"] == 0


def test_course_and_folder_stats_use_real_file_data(client):
    register(client)
    course = create_course(client)
    folder = create_folder(client, course["id"])

    upload(client, course_id=course["id"], folder_id=folder["id"])

    course_detail = client.get(f"/api/courses/{course['id']}").json()
    assert course_detail["file_count"] == 1
    assert course_detail["storage_bytes"] == len(PDF)

    folders = client.get(f"/api/folders?course_id={course['id']}").json()
    assert folders[0]["file_count"] == 1


def test_delete_course_with_files_requires_decision(client):
    register(client)
    course = create_course(client)
    upload(client, course_id=course["id"])

    rejected = client.delete(f"/api/courses/{course['id']}")
    assert rejected.status_code == 409
    assert rejected.json()["error"]["code"] == "course_not_empty"

    kept = client.delete(f"/api/courses/{course['id']}?keep_files=true")
    assert kept.status_code == 204
    files = client.get("/api/files").json()
    assert files["total"] == 1
    assert files["items"][0]["course_id"] is None
