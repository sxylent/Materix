from fastapi.testclient import TestClient

from app.main import app

SEMESTER = {
    "name": "Semester Ganjil",
    "academic_year": "2026/2027",
    "term": "ganjil",
    "is_active": True,
}


def register(client, email="budi@example.com"):
    response = client.post(
        "/api/auth/register",
        json={"name": "Budi Santoso", "email": email, "password": "rahasia123"},
    )
    assert response.status_code == 201
    return response.json()


def create_semester(client, **overrides):
    return client.post("/api/semesters", json={**SEMESTER, **overrides})


def test_create_and_list_semester(client):
    register(client)

    created = create_semester(client)
    assert created.status_code == 201
    body = created.json()
    assert body["name"] == SEMESTER["name"]
    assert body["is_active"] is True

    listed = client.get("/api/semesters")
    assert listed.status_code == 200
    assert [item["id"] for item in listed.json()] == [body["id"]]


def test_only_one_active_semester_per_user(client):
    register(client)

    first = create_semester(client, name="Ganjil", is_active=True).json()
    second = create_semester(
        client, name="Genap", academic_year="2026/2027", term="genap", is_active=True
    ).json()

    active = [
        item for item in client.get("/api/semesters").json() if item["is_active"]
    ]
    assert second["is_active"] is True
    assert [item["id"] for item in active] == [second["id"]]
    assert first["id"] != second["id"]


def test_first_semester_becomes_active_automatically(client):
    register(client)

    created = create_semester(client, is_active=False)

    assert created.status_code == 201
    assert created.json()["is_active"] is True


def test_patch_semester_activates_it(client):
    register(client)
    first = create_semester(client, name="Ganjil").json()
    second = create_semester(
        client, name="Genap", term="genap", is_active=False
    ).json()

    response = client.patch(
        f"/api/semesters/{second['id']}", json={"is_active": True}
    )

    assert response.status_code == 200
    assert response.json()["is_active"] is True
    semesters = {item["id"]: item for item in client.get("/api/semesters").json()}
    assert semesters[first["id"]]["is_active"] is False


def test_delete_semester_with_courses_is_rejected(client):
    register(client)
    semester = create_semester(client).json()
    course = client.post(
        "/api/courses",
        json={
            "semester_id": semester["id"],
            "course_name": "Kalkulus",
            "course_code": "KAL-101",
        },
    )
    assert course.status_code == 201

    response = client.delete(f"/api/semesters/{semester['id']}")

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "semester_not_empty"


def test_delete_empty_semester(client):
    register(client)
    semester = create_semester(client).json()

    response = client.delete(f"/api/semesters/{semester['id']}")

    assert response.status_code == 204
    assert client.get(f"/api/semesters/{semester['id']}").status_code == 404


def test_semester_is_isolated_per_user(client):
    register(client, email="budi@example.com")
    semester = create_semester(client).json()

    other = TestClient(app)
    register(other, email="siti@example.com")

    assert other.get(f"/api/semesters/{semester['id']}").status_code == 404
    assert other.patch(
        f"/api/semesters/{semester['id']}", json={"name": "Diambil alih"}
    ).status_code == 404
    assert other.delete(f"/api/semesters/{semester['id']}").status_code == 404
    assert other.get("/api/semesters").json() == []


def test_semester_requires_valid_payload(client):
    register(client)

    response = client.post(
        "/api/semesters",
        json={"name": "", "academic_year": "", "term": ""},
    )

    assert response.status_code == 422
