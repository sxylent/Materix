from fastapi.testclient import TestClient

from app.main import app

CALCULUS_TEXT = (
    b"Integral parsial dan integral substitusi memakai turunan, limit, "
    b"diferensial, fungsi, serta kontinuitas."
)
UNRELATED_TEXT = b"Catatan rapat organisasi kampus minggu ini."


def register(client, email="klasifikasi@example.com"):
    response = client.post(
        "/api/auth/register",
        json={"name": "Rina", "email": email, "password": "rahasia123"},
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


def upload(client, filename="materi.txt", data=CALCULUS_TEXT):
    response = client.post(
        "/api/files/upload",
        files=[("files", (filename, data, "text/plain"))],
    )
    assert response.status_code == 200, response.text
    return response.json()["results"][0]["file"]


def setup(client):
    register(client)
    semester = create_semester(client)
    course = create_course(client, semester["id"])
    return course, upload(client)


def test_classify_creates_pending_recommendation_without_moving_file(client):
    course, file = setup(client)

    response = client.post(f"/api/files/{file['id']}/classify")

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["status"] == "pending"
    assert body["classification_method"] == "rule_based"
    assert body["confidence_label"] == "clear"
    assert body["suggested_course_id"] == course["id"]
    assert body["suggested_course_name"] == "Kalkulus I"
    assert body["suggested_document_type"] == "lecture_material"
    assert body["suggested_topic"]
    assert body["suggested_filename"].endswith(".txt")
    assert body["score"] > 0
    assert body["explanation"]["course"]["matched_keywords"]

    unchanged = client.get(f"/api/files/{file['id']}").json()
    assert unchanged["course_id"] is None
    assert unchanged["display_filename"] == file["display_filename"]
    assert unchanged["status"] == "ready"

    pending = client.get("/api/classification/pending").json()
    assert pending["total"] == 1
    assert pending["items"][0]["id"] == body["id"]
    assert pending["items"][0]["original_filename"] == file["original_filename"]


def test_upload_runs_automatic_classification(client):
    """Extraction success should queue a reviewable recommendation by itself."""
    _, file = setup(client)

    pending = client.get("/api/classification/pending").json()

    assert pending["total"] == 1
    assert pending["items"][0]["file_id"] == file["id"]
    assert pending["items"][0]["status"] == "pending"
    assert pending["items"][0]["classification_method"] == "rule_based"


def test_accept_applies_recommendation(client):
    course, file = setup(client)
    recommendation = client.post(f"/api/files/{file['id']}/classify").json()

    response = client.post(
        f"/api/classification/{recommendation['id']}/accept",
        json={"apply_to_file": True},
    )

    assert response.status_code == 200, response.text
    accepted = response.json()
    assert accepted["status"] == "accepted"
    assert accepted["reviewed_at"] is not None

    updated = client.get(f"/api/files/{file['id']}").json()
    assert updated["course_id"] == course["id"]
    assert updated["display_filename"] == recommendation["suggested_filename"]
    assert updated["document_type"] == recommendation["suggested_document_type"]
    assert client.get("/api/classification/pending").json()["total"] == 0


def test_accept_supports_overrides_and_rejects_bad_extension(client):
    register(client)
    semester = create_semester(client)
    create_course(client, semester["id"])
    kimia = create_course(client, semester["id"], name="Kimia Dasar", code="KIM-101")
    file = upload(client)
    recommendation = client.post(f"/api/files/{file['id']}/classify").json()

    bad = client.post(
        f"/api/classification/{recommendation['id']}/accept",
        json={"filename": "tanpa-ekstensi"},
    )
    assert bad.status_code == 400
    assert bad.json()["error"]["code"] == "extension_mismatch"

    response = client.post(
        f"/api/classification/{recommendation['id']}/accept",
        json={
            "course_id": kimia["id"],
            "topic": "Stoikiometri",
            "document_type": "exam",
            "filename": "Ujian Kimia.txt",
        },
    )
    assert response.status_code == 200, response.text
    accepted = response.json()
    assert accepted["suggested_course_id"] == kimia["id"]
    assert accepted["suggested_topic"] == "Stoikiometri"
    assert accepted["suggested_document_type"] == "exam"

    updated = client.get(f"/api/files/{file['id']}").json()
    assert updated["course_id"] == kimia["id"]
    assert updated["display_filename"] == "Ujian Kimia.txt"
    assert updated["document_type"] == "exam"


def test_reject_leaves_file_unchanged(client):
    _, file = setup(client)
    recommendation = client.post(f"/api/files/{file['id']}/classify").json()

    response = client.post(f"/api/classification/{recommendation['id']}/reject")

    assert response.status_code == 200
    assert response.json()["status"] == "rejected"
    unchanged = client.get(f"/api/files/{file['id']}").json()
    assert unchanged["course_id"] is None
    assert unchanged["display_filename"] == file["display_filename"]


def test_edit_updates_recommendation_without_applying(client):
    _, file = setup(client)
    recommendation = client.post(f"/api/files/{file['id']}/classify").json()

    response = client.patch(
        f"/api/classification/{recommendation['id']}",
        json={
            "suggested_topic": "Integral Tentu",
            "suggested_document_type": "quiz",
        },
    )

    assert response.status_code == 200, response.text
    edited = response.json()
    assert edited["status"] == "edited"
    assert edited["suggested_topic"] == "Integral Tentu"
    assert edited["suggested_document_type"] == "quiz"

    unchanged = client.get(f"/api/files/{file['id']}").json()
    assert unchanged["document_type"] is None
    assert unchanged["course_id"] is None

    pending = client.get("/api/classification/pending").json()
    assert pending["total"] == 1
    assert pending["items"][0]["status"] == "edited"

    accepted = client.post(
        f"/api/classification/{recommendation['id']}/accept", json={}
    ).json()
    assert accepted["status"] == "accepted"
    assert client.get(f"/api/files/{file['id']}").json()["document_type"] == "quiz"


def test_reclassify_keeps_history_and_queue_uses_latest(client):
    _, file = setup(client)
    first = client.post(f"/api/files/{file['id']}/classify").json()
    second = client.post(f"/api/files/{file['id']}/classify").json()

    assert first["id"] != second["id"]
    pending = client.get("/api/classification/pending").json()
    assert pending["total"] == 1
    assert pending["items"][0]["id"] == second["id"]

    old = client.get(f"/api/classification/{first['id']}")
    assert old.status_code == 200
    assert old.json()["status"] == "pending"


def test_reclassify_after_accept_does_not_suffix_its_own_name(client):
    _, file = setup(client)
    first = client.post(f"/api/files/{file['id']}/classify").json()
    accepted = client.post(
        f"/api/classification/{first['id']}/accept", json={}
    ).json()
    assert accepted["status"] == "accepted"

    second = client.post(f"/api/files/{file['id']}/classify").json()

    assert second["suggested_filename"] == first["suggested_filename"]
    assert "_2." not in second["suggested_filename"]


def test_uncertain_result_for_unrelated_text(client):
    register(client)
    semester = create_semester(client)
    create_course(client, semester["id"])
    file = upload(client, filename="rapat.txt", data=UNRELATED_TEXT)

    body = client.post(f"/api/files/{file['id']}/classify").json()

    assert body["confidence_label"] == "uncertain"
    assert body["suggested_course_id"] is None
    assert "tidak cukup" in body["explanation"]["course"]["reason"].lower()


def test_classification_is_isolated_between_users(client):
    _, file = setup(client)
    recommendation = client.post(f"/api/files/{file['id']}/classify").json()

    client.post("/api/auth/logout")
    register(client, email="lain@example.com")

    assert client.get(f"/api/classification/{recommendation['id']}").status_code == 404
    assert (
        client.post(
            f"/api/classification/{recommendation['id']}/accept", json={}
        ).status_code
        == 404
    )
    assert client.get("/api/classification/pending").json()["total"] == 0
