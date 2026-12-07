from fastapi.testclient import TestClient

from app.main import app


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
    )
    assert semester.status_code == 201
    course = client.post(
        "/api/courses",
        json={
            "semester_id": semester.json()["id"],
            "course_name": "Kalkulus I",
            "course_code": code,
        },
    )
    assert course.status_code == 201
    return course.json()


def create_folder(client, course_id, name="Materi", parent_id=None):
    payload = {"course_id": course_id, "folder_name": name}
    if parent_id is not None:
        payload["parent_folder_id"] = parent_id
    return client.post("/api/folders", json=payload)


def test_create_nested_folders_and_list_flat(client):
    register(client)
    course = create_course(client)

    root = create_folder(client, course["id"], "Materi")
    assert root.status_code == 201
    child = create_folder(client, course["id"], "Pertemuan 1", root.json()["id"])
    assert child.status_code == 201
    assert child.json()["parent_folder_id"] == root.json()["id"]

    listing = client.get(f"/api/folders?course_id={course['id']}")
    assert listing.status_code == 200
    names = {item["folder_name"]: item for item in listing.json()}
    assert set(names) == {"Materi", "Pertemuan 1"}
    assert names["Pertemuan 1"]["parent_folder_id"] == root.json()["id"]


def test_duplicate_folder_name_in_same_parent_is_rejected(client):
    register(client)
    course = create_course(client)
    root = create_folder(client, course["id"], "Materi").json()

    duplicate = create_folder(client, course["id"], "materi", root["id"])
    assert duplicate.status_code == 409
    assert duplicate.json()["error"]["code"] == "folder_name_taken"

    sibling = create_folder(client, course["id"], "Materi")
    assert sibling.status_code == 409


def test_folder_parent_must_belong_to_same_course(client):
    register(client)
    first = create_course(client, "KAL-101")
    semester = client.post(
        "/api/semesters",
        json={"name": "Genap", "academic_year": "2026/2027", "term": "genap"},
    ).json()
    second = client.post(
        "/api/courses",
        json={
            "semester_id": semester["id"],
            "course_name": "Kimia",
            "course_code": "KIM-101",
        },
    ).json()
    parent = create_folder(client, first["id"], "Materi").json()

    response = create_folder(client, second["id"], "Anak", parent["id"])

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "folder_parent_mismatch"


def test_move_folder_to_descendant_is_rejected(client):
    register(client)
    course = create_course(client)
    root = create_folder(client, course["id"], "Materi").json()
    child = create_folder(client, course["id"], "Anak", root["id"]).json()
    grandchild = create_folder(client, course["id"], "Cucu", child["id"]).json()

    response = client.patch(
        f"/api/folders/{root['id']}",
        json={"parent_folder_id": grandchild["id"]},
    )

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "folder_cycle"


def test_rename_and_move_folder_to_root(client):
    register(client)
    course = create_course(client)
    root = create_folder(client, course["id"], "Materi").json()
    child = create_folder(client, course["id"], "Anak", root["id"]).json()

    renamed = client.patch(
        f"/api/folders/{child['id']}",
        json={"folder_name": "Pertemuan 1", "parent_folder_id": None},
    )

    assert renamed.status_code == 200
    assert renamed.json()["folder_name"] == "Pertemuan 1"
    assert renamed.json()["parent_folder_id"] is None


def test_delete_non_empty_folder_requires_recursive(client):
    register(client)
    course = create_course(client)
    root = create_folder(client, course["id"], "Materi").json()
    create_folder(client, course["id"], "Anak", root["id"])

    rejected = client.delete(f"/api/folders/{root['id']}")
    assert rejected.status_code == 409
    assert rejected.json()["error"]["code"] == "folder_not_empty"

    deleted = client.delete(f"/api/folders/{root['id']}?recursive=true")
    assert deleted.status_code == 204
    assert client.get(f"/api/folders?course_id={course['id']}").json() == []


def test_folder_is_isolated_per_user(client):
    register(client)
    course = create_course(client)
    folder = create_folder(client, course["id"]).json()

    other = TestClient(app)
    register(other, email="siti@example.com")

    assert other.patch(
        f"/api/folders/{folder['id']}", json={"folder_name": "X"}
    ).status_code == 404
    assert other.delete(f"/api/folders/{folder['id']}").status_code == 404
    assert other.get(f"/api/folders?course_id={course['id']}").json() == []
