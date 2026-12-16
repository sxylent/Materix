from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from app.main import app


def register(client: TestClient, email: str) -> dict:
    response = client.post(
        "/api/auth/register",
        json={"name": "Dashboard User", "email": email, "password": "rahasia123"},
    )
    assert response.status_code == 201, response.text
    return response.json()


def create_semester(client: TestClient) -> dict:
    response = client.post(
        "/api/semesters",
        json={
            "name": "Ganjil 2026/2027",
            "academic_year": "2026/2027",
            "term": "ganjil",
            "is_active": True,
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def create_course(client: TestClient, semester_id: int) -> dict:
    response = client.post(
        "/api/courses",
        json={
            "semester_id": semester_id,
            "course_name": "Kalkulus I",
            "course_code": "KAL-101",
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def upload(client: TestClient, filename: str, content: bytes, course_id=None) -> dict:
    form = {"course_id": str(course_id)} if course_id is not None else {}
    response = client.post(
        "/api/files/upload",
        files=[("files", (filename, content, "text/plain"))],
        data=form,
    )
    assert response.status_code == 200, response.text
    return response.json()["results"][0]["file"]


def create_assignment(
    client: TestClient, course_id: int, title: str, due_date: datetime
) -> dict:
    response = client.post(
        "/api/assignments",
        json={
            "course_id": course_id,
            "title": title,
            "due_date": due_date.isoformat(),
            "priority": "medium",
            "status": "not_started",
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def get_dashboard(client: TestClient) -> dict:
    response = client.get("/api/dashboard")
    assert response.status_code == 200, response.text
    return response.json()


def test_dashboard_requires_authentication(client):
    response = client.get("/api/dashboard")
    assert response.status_code == 401


def test_dashboard_is_empty_for_new_user(client):
    register(client, "empty-dashboard@example.com")

    data = get_dashboard(client)

    assert data["stats"] == {
        "total_files": 0,
        "total_courses": 0,
        "total_semesters": 0,
        "total_folders": 0,
        "storage_bytes": 0,
        "unorganized_files": 0,
        "pending_classifications": 0,
        "overdue_assignments": 0,
        "upcoming_assignments": 0,
        "active_semester_name": None,
    }
    assert data["recent_files"] == []
    assert data["upcoming_assignments"] == []
    assert data["overdue_assignments"] == []
    assert data["courses"] == []


def test_dashboard_aggregates_real_user_data(client):
    register(client, "dashboard@example.com")
    semester = create_semester(client)
    course = create_course(client, semester["id"])
    course_file = upload(client, "materi.txt", b"Integral dan turunan.", course["id"])
    upload(client, "catatan.txt", b"Catatan lepas tanpa mata kuliah.")

    classify = client.post(f"/api/files/{course_file['id']}/classify")
    assert classify.status_code == 200, classify.text

    now = datetime.now(timezone.utc)
    create_assignment(client, course["id"], "Terlambat", now - timedelta(days=1))
    create_assignment(client, course["id"], "Mendatang", now + timedelta(days=3))

    data = get_dashboard(client)
    stats = data["stats"]

    assert stats["total_files"] == 2
    assert stats["total_courses"] == 1
    assert stats["total_semesters"] == 1
    assert stats["storage_bytes"] > 0
    assert stats["unorganized_files"] == 1
    # Upload only: extraction runs inline in tests, so both files get an
    # automatic recommendation before the explicit classify call below.
    assert stats["pending_classifications"] == 2
    assert stats["overdue_assignments"] == 1
    assert stats["upcoming_assignments"] == 1
    assert stats["active_semester_name"] == semester["name"]

    assert len(data["recent_files"]) == 2
    assert data["recent_files"][0]["display_filename"] == "catatan.txt"
    assert data["courses"][0]["file_count"] == 1
    assert len(data["overdue_assignments"]) == 1
    assert data["overdue_assignments"][0]["title"] == "Terlambat"
    assert len(data["upcoming_assignments"]) == 1
    assert data["upcoming_assignments"][0]["title"] == "Mendatang"
    assert data["upcoming_assignments"][0]["course_name"] == "Kalkulus I"


def test_dashboard_recent_files_limited_to_five(client):
    register(client, "recent@example.com")

    for index in range(7):
        upload(client, f"berkas-{index}.txt", f"isi {index}".encode())

    data = get_dashboard(client)

    assert data["stats"]["total_files"] == 7
    assert len(data["recent_files"]) == 5


def test_dashboard_isolated_between_users(client):
    register(client, "owner@example.com")
    semester = create_semester(client)
    course = create_course(client, semester["id"])
    upload(client, "rahasia.txt", b"Materi rahasia.", course["id"])

    client.post("/api/auth/logout")
    register(client, "other@example.com")

    data = get_dashboard(client)

    assert data["stats"]["total_files"] == 0
    assert data["stats"]["total_courses"] == 0
    assert data["stats"]["storage_bytes"] == 0
    assert data["recent_files"] == []
    assert data["courses"] == []
