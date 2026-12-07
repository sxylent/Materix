from fastapi.testclient import TestClient

from app.main import app

COURSE = {
    "course_name": "Kalkulus I",
    "course_code": "KAL-101",
    "description": "Limit, turunan, dan integral.",
    "color": "#6366f1",
}


def register(client, email="budi@example.com"):
    response = client.post(
        "/api/auth/register",
        json={"name": "Budi Santoso", "email": email, "password": "rahasia123"},
    )
    assert response.status_code == 201
    return response.json()


def create_semester(client, **overrides):
    payload = {
        "name": "Semester Ganjil",
        "academic_year": "2026/2027",
        "term": "ganjil",
        "is_active": True,
        **overrides,
    }
    response = client.post("/api/semesters", json=payload)
    assert response.status_code == 201
    return response.json()


def create_course(client, semester_id, **overrides):
    return client.post(
        "/api/courses", json={"semester_id": semester_id, **COURSE, **overrides}
    )


def test_create_course_with_empty_stats(client):
    register(client)
    semester = create_semester(client)

    response = create_course(client, semester["id"])

    assert response.status_code == 201
    body = response.json()
    assert body["course_name"] == COURSE["course_name"]
    assert body["semester_id"] == semester["id"]
    assert body["file_count"] == 0
    assert body["storage_bytes"] == 0


def test_list_courses_filters_by_semester_and_query(client):
    register(client)
    first = create_semester(client, name="Ganjil")
    second = create_semester(client, name="Genap", term="genap")

    create_course(client, first["id"], course_name="Kalkulus I", course_code="KAL-101")
    create_course(client, first["id"], course_name="Kimia Dasar", course_code="KIM-101")
    create_course(
        client, second["id"], course_name="Fisika Dasar", course_code="FIS-101"
    )

    by_semester = client.get(f"/api/courses?semester_id={second['id']}").json()
    assert by_semester["total"] == 1
    assert by_semester["items"][0]["course_name"] == "Fisika Dasar"

    by_query = client.get("/api/courses?q=kimia").json()
    assert by_query["total"] == 1
    assert by_query["items"][0]["course_code"] == "KIM-101"


def test_duplicate_course_code_is_rejected_per_user(client):
    register(client)
    semester = create_semester(client)
    assert create_course(client, semester["id"]).status_code == 201

    duplicate = create_course(client, semester["id"], course_name="Kalkulus II")

    assert duplicate.status_code == 409
    assert duplicate.json()["error"]["code"] == "course_code_taken"


def test_patch_course(client):
    register(client)
    semester = create_semester(client)
    course = create_course(client, semester["id"]).json()

    response = client.patch(
        f"/api/courses/{course['id']}",
        json={"course_name": "Kalkulus Lanjut", "description": "Baru"},
    )

    assert response.status_code == 200
    assert response.json()["course_name"] == "Kalkulus Lanjut"
    assert response.json()["description"] == "Baru"


def test_delete_course(client):
    register(client)
    semester = create_semester(client)
    course = create_course(client, semester["id"]).json()

    response = client.delete(f"/api/courses/{course['id']}")

    assert response.status_code == 204
    assert client.get(f"/api/courses/{course['id']}").status_code == 404


def test_course_requires_owned_semester(client):
    register(client)
    semester = create_semester(client)

    other = TestClient(app)
    register(other, email="siti@example.com")
    own_semester = create_semester(other, name="Semester Siti")

    response = create_course(other, semester["id"])

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "semester_not_found"
    assert create_course(other, own_semester["id"]).status_code == 201


def test_course_is_isolated_per_user(client):
    register(client)
    semester = create_semester(client)
    course = create_course(client, semester["id"]).json()

    other = TestClient(app)
    register(other, email="siti@example.com")

    assert other.get(f"/api/courses/{course['id']}").status_code == 404
    assert other.patch(
        f"/api/courses/{course['id']}", json={"course_name": "X"}
    ).status_code == 404
    assert other.delete(f"/api/courses/{course['id']}").status_code == 404
    listing = other.get("/api/courses").json()
    assert listing["total"] == 0
