from fastapi.testclient import TestClient

from app.main import app

ASSIGNMENT_TEXT = b"Tugas Kalkulus: Selesaikan soal integral parsial halaman 45-50. Deadline 15 Desember."
ANOTHER_TEXT = b"Makalah Kimia: Analisis ikatan kovalen. Kumpulkan minggu depan."


def register(client, email="assign@example.com"):
    response = client.post(
        "/api/auth/register",
        json={"name": "Test User", "email": email, "password": "rahasia123"},
    )
    assert response.status_code == 201, response.text
    return response.json()


def create_semester(client):
    response = client.post(
        "/api/semesters",
        json={
            "name": "Ganjil",
            "academic_year": "2026/2027",
            "term": "ganjil",
            "is_active": True,
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def create_course(client, semester_id, name="Kalkulus I", code="KAL-101"):
    response = client.post(
        "/api/courses",
        json={
            "semester_id": semester_id,
            "course_name": name,
            "course_code": code,
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def upload(client, filename="tugas.txt", data=ASSIGNMENT_TEXT, course_id=None):
    files = [("files", (filename, data, "text/plain"))]
    data_form = {}
    if course_id is not None:
        data_form["course_id"] = str(course_id)
    response = client.post(
        "/api/files/upload",
        files=files,
        data=data_form,
    )
    assert response.status_code == 200, response.text
    return response.json()["results"][0]["file"]


def upload_no_extraction(client, filename="tugas.txt", data=ASSIGNMENT_TEXT, course_id=None):
    """Upload a file and remove its extraction record to simulate no extraction."""
    file = upload(client, filename, data, course_id)
    file_id = file["id"]
    
    # Delete the extraction record to simulate no extraction
    from app.core.database import SessionLocal
    from app.models import DocumentExtraction
    
    db = SessionLocal()
    try:
        extraction = db.query(DocumentExtraction).filter(DocumentExtraction.file_id == file_id).first()
        if extraction:
            db.delete(extraction)
            db.commit()
    finally:
        db.close()
    
    return file


def setup(client):
    register(client)
    semester = create_semester(client)
    course = create_course(client, semester["id"])
    file = upload(client, course_id=course["id"])
    return course, file


# Assignment CRUD tests
def test_create_assignment(client):
    course, _ = setup(client)

    response = client.post(
        "/api/assignments",
        json={
            "course_id": course["id"],
            "title": "Tugas Integral Parsial",
            "description": "Selesaikan soal halaman 45-50",
            "due_date": "2026-12-15T23:59:00",
            "priority": "high",
        },
    )

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["title"] == "Tugas Integral Parsial"
    assert body["course_id"] == course["id"]
    assert body["status"] == "not_started"
    assert body["priority"] == "high"
    assert "id" in body


def test_create_assignment_invalid_course(client):
    register(client)
    response = client.post(
        "/api/assignments",
        json={
            "course_id": 9999,
            "title": "Tugas Tidak Valid",
            "due_date": "2026-12-15T23:59:00",
            "priority": "medium",
        },
    )
    assert response.status_code == 404


def test_list_assignments(client):
    course, _ = setup(client)
    client.post(
        "/api/assignments",
        json={
            "course_id": course["id"],
            "title": "Tugas 1",
            "due_date": "2026-12-15T23:59:00",
            "priority": "high",
        },
    )
    client.post(
        "/api/assignments",
        json={
            "course_id": course["id"],
            "title": "Tugas 2",
            "due_date": "2026-12-20T23:59:00",
            "priority": "low",
        },
    )

    response = client.get("/api/assignments")
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 2
    assert len(body["items"]) == 2


def test_list_assignments_filter_by_course(client):
    course, _ = setup(client)
    course2 = create_course(client, course["semester_id"], "Kimia Dasar", "KIM-101")
    client.post(
        "/api/assignments",
        json={"course_id": course["id"], "title": "Tugas Kalkulus", "due_date": "2026-12-15T23:59:00"},
    )
    client.post(
        "/api/assignments",
        json={"course_id": course2["id"], "title": "Tugas Kimia", "due_date": "2026-12-20T23:59:00"},
    )

    response = client.get(f"/api/assignments?course_id={course['id']}")
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert body["items"][0]["title"] == "Tugas Kalkulus"


def test_list_assignments_filter_by_status(client):
    course, _ = setup(client)
    a1 = client.post(
        "/api/assignments",
        json={"course_id": course["id"], "title": "Tugas 1", "due_date": "2026-12-15T23:59:00"},
    ).json()
    a2 = client.post(
        "/api/assignments",
        json={"course_id": course["id"], "title": "Tugas 2", "due_date": "2026-12-20T23:59:00"},
    ).json()

    # Update one to in_progress
    client.patch(f"/api/assignments/{a1['id']}", json={"status": "in_progress"})

    response = client.get("/api/assignments?status=not_started")
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert body["items"][0]["title"] == "Tugas 2"

    response = client.get("/api/assignments?status=in_progress")
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert body["items"][0]["title"] == "Tugas 1"


def test_get_assignment(client):
    course, _ = setup(client)
    created = client.post(
        "/api/assignments",
        json={"course_id": course["id"], "title": "Tugas Detail", "due_date": "2026-12-15T23:59:00"},
    ).json()

    response = client.get(f"/api/assignments/{created['id']}")
    assert response.status_code == 200
    body = response.json()
    assert body["title"] == "Tugas Detail"
    assert body["course_id"] == course["id"]


def test_get_assignment_not_found(client):
    register(client)
    response = client.get("/api/assignments/9999")
    assert response.status_code == 404


def test_update_assignment(client):
    course, _ = setup(client)
    created = client.post(
        "/api/assignments",
        json={"course_id": course["id"], "title": "Tugas Asli", "due_date": "2026-12-15T23:59:00"},
    ).json()

    response = client.patch(
        f"/api/assignments/{created['id']}",
        json={"title": "Tugas Diperbarui", "priority": "low", "status": "completed"},
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["title"] == "Tugas Diperbarui"
    assert body["priority"] == "low"
    assert body["status"] == "completed"


def test_delete_assignment(client):
    course, _ = setup(client)
    created = client.post(
        "/api/assignments",
        json={"course_id": course["id"], "title": "Tugas Hapus", "due_date": "2026-12-15T23:59:00"},
    ).json()

    response = client.delete(f"/api/assignments/{created['id']}")
    assert response.status_code == 204

    response = client.get(f"/api/assignments/{created['id']}")
    assert response.status_code == 404


def test_assignment_isolation_between_users(client):
    course, _ = setup(client)
    assignment = client.post(
        "/api/assignments",
        json={"course_id": course["id"], "title": "Tugas User 1", "due_date": "2026-12-15T23:59:00"},
    ).json()

    client.post("/api/auth/logout")
    register(client, email="user2@example.com")

    response = client.get(f"/api/assignments/{assignment['id']}")
    assert response.status_code == 404

    response = client.get("/api/assignments")
    assert response.json()["total"] == 0


# Assignment file attachment tests
def test_attach_file_to_assignment(client):
    course, file = setup(client)
    assignment = client.post(
        "/api/assignments",
        json={"course_id": course["id"], "title": "Tugas Dengan Berkas", "due_date": "2026-12-15T23:59:00"},
    ).json()

    response = client.post(f"/api/assignments/{assignment['id']}/files", json={"file_id": file["id"]})
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["assignment_id"] == assignment["id"]
    assert body["file_id"] == file["id"]

    # Verify attachment appears in assignment detail
    detail = client.get(f"/api/assignments/{assignment['id']}").json()
    assert len(detail["files"]) == 1
    assert detail["files"][0]["id"] == file["id"]


def test_attach_file_to_assignment_wrong_course(client):
    course, file = setup(client)
    course2 = create_course(client, course["semester_id"], "Kimia Dasar", "KIM-101")
    assignment = client.post(
        "/api/assignments",
        json={"course_id": course2["id"], "title": "Tugas Kimia", "due_date": "2026-12-15T23:59:00"},
    ).json()

    response = client.post(f"/api/assignments/{assignment['id']}/files", json={"file_id": file["id"]})
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "course_mismatch"


def test_detach_file_from_assignment(client):
    course, file = setup(client)
    assignment = client.post(
        "/api/assignments",
        json={"course_id": course["id"], "title": "Tugas", "due_date": "2026-12-15T23:59:00"},
    ).json()

    client.post(f"/api/assignments/{assignment['id']}/files", json={"file_id": file["id"]})

    response = client.delete(f"/api/assignments/{assignment['id']}/files/{file['id']}")
    assert response.status_code == 204

    detail = client.get(f"/api/assignments/{assignment['id']}").json()
    assert len(detail["files"]) == 0


# Overdue/upcoming tests
def test_overdue_assignments(client):
    course, _ = setup(client)
    # Create an overdue assignment (past date)
    client.post(
        "/api/assignments",
        json={
            "course_id": course["id"],
            "title": "Tugas Terlambat",
            "due_date": "2020-01-01T23:59:00",
            "status": "not_started",
        },
    )
    # Create a future assignment
    client.post(
        "/api/assignments",
        json={
            "course_id": course["id"],
            "title": "Tugas Mendatang",
            "due_date": "2030-01-01T23:59:00",
        },
    )

    response = client.get("/api/assignments/overdue")
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert body["items"][0]["title"] == "Tugas Terlambat"


def test_upcoming_assignments(client):
    course, _ = setup(client)
    client.post(
        "/api/assignments",
        json={
            "course_id": course["id"],
            "title": "Tugas Mendatang",
            "due_date": "2030-01-01T23:59:00",
        },
    )
    client.post(
        "/api/assignments",
        json={
            "course_id": course["id"],
            "title": "Tugas Terlambat",
            "due_date": "2020-01-01T23:59:00",
        },
    )

    response = client.get("/api/assignments/upcoming")
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert body["items"][0]["title"] == "Tugas Mendatang"


def test_assignment_response_includes_course_code(client):
    course, _ = setup(client)
    created = client.post(
        "/api/assignments",
        json={
            "course_id": course["id"],
            "title": "Tugas Kode",
            "due_date": "2030-01-01T23:59:00",
        },
    )
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["course_code"] == course["course_code"]
    assert body["course_name"] == course["course_name"]


def test_overdue_assignments_filter_by_course(client):
    course, _ = setup(client)
    course2 = create_course(client, course["semester_id"], "Kimia Dasar", "KIM-101")
    client.post(
        "/api/assignments",
        json={
            "course_id": course["id"],
            "title": "Terlambat Kalkulus",
            "due_date": "2020-01-01T23:59:00",
        },
    )
    client.post(
        "/api/assignments",
        json={
            "course_id": course2["id"],
            "title": "Terlambat Kimia",
            "due_date": "2020-01-02T23:59:00",
        },
    )

    response = client.get(f"/api/assignments/overdue?course_id={course2['id']}")
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert body["items"][0]["title"] == "Terlambat Kimia"


def test_upcoming_assignments_filter_by_course(client):
    course, _ = setup(client)
    course2 = create_course(client, course["semester_id"], "Kimia Dasar", "KIM-101")
    client.post(
        "/api/assignments",
        json={
            "course_id": course["id"],
            "title": "Mendatang Kalkulus",
            "due_date": "2030-01-01T23:59:00",
        },
    )
    client.post(
        "/api/assignments",
        json={
            "course_id": course2["id"],
            "title": "Mendatang Kimia",
            "due_date": "2030-02-01T23:59:00",
        },
    )

    response = client.get(f"/api/assignments/upcoming?course_id={course['id']}")
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert body["items"][0]["title"] == "Mendatang Kalkulus"