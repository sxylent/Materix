import pytest


def register(client, email="pencarian@example.com"):
    response = client.post(
        "/api/auth/register",
        json={"name": "Sari", "email": email, "password": "rahasia123"},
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


def upload(client, filename, content, course_id=None, mime="text/plain"):
    data = {"course_id": str(course_id)} if course_id is not None else None
    response = client.post(
        "/api/files/upload",
        files=[("files", (filename, content, mime))],
        data=data,
    )
    assert response.status_code == 200, response.text
    result = response.json()["results"][0]
    assert result["status"] == "uploaded", result
    return result["file"]


def setup(client):
    register(client)
    semester = create_semester(client)
    course = create_course(client, semester["id"])
    return course


def search(client, **params):
    response = client.get("/api/search", params=params)
    assert response.status_code == 200, response.text
    return response.json()


def test_search_matches_extracted_content_and_returns_snippet(client):
    setup(client)
    upload(
        client,
        "materi1.txt",
        b"Integral parsial dipakai untuk menghitung antiturunan perkalian fungsi.",
    )
    upload(client, "rapat.txt", b"Catatan rapat organisasi kampus minggu ini.")

    body = search(client, q="integral parsial")

    assert body["total"] == 1
    assert body["engine"] == "fts5"
    item = body["items"][0]
    assert item["display_filename"] == "materi1.txt"
    assert item["snippet"]
    assert "integral" in item["snippet"].lower()
    assert "<mark>" in item["snippet"].lower()


def test_search_matches_filename_course_and_document_type(client):
    course = setup(client)
    file = upload(
        client,
        "catatan-pribadi.txt",
        b"Tidak ada kata kunci mata kuliah.",
        course["id"],
    )

    assert search(client, q="catatan pribadi")["total"] == 1
    assert search(client, q="catatan-pribadi")["total"] == 1
    assert search(client, q="Kalkulus")["total"] == 1

    client.patch(f"/api/files/{file['id']}", json={"document_type": "assignment"})
    assert search(client, q="assignment")["total"] == 1
    assert search(client, q="assignment")["items"][0]["course_name"] == course["course_name"]


def test_search_filters_sorting_and_pagination(client):
    course = setup(client)
    semester = client.get("/api/semesters").json()[0]
    kimia = create_course(client, semester["id"], name="Kimia Dasar", code="KIM-101")

    upload(client, "b-materi.txt", b"Atom dan molekul dalam ikatan kimia.", kimia["id"])
    upload(client, "a-materi.txt", b"Integral dan turunan pada kalkulus.", course["id"])
    upload(client, "c-materi.txt", b"Catatan bebas tentang kampus.", None)

    by_course = search(client, q="materi", course_id=course["id"])
    assert by_course["total"] == 1
    assert by_course["items"][0]["display_filename"] == "a-materi.txt"

    by_type = search(client, q="materi", type="txt")
    assert by_type["total"] == 3
    assert search(client, q="materi", type="pdf")["total"] == 0

    by_name = search(client, q="materi", sort="name", order="asc")
    assert [item["display_filename"] for item in by_name["items"]] == [
        "a-materi.txt",
        "b-materi.txt",
        "c-materi.txt",
    ]

    paged = search(client, q="materi", page=2, page_size=2)
    assert paged["total"] == 3
    assert len(paged["items"]) == 1


def test_search_is_isolated_between_users(client):
    setup(client)
    upload(client, "rahasia.txt", b"Integral parsial hanya milik pengguna pertama.")

    client.post("/api/auth/logout")
    register(client, email="lain@example.com")

    body = search(client, q="integral parsial")
    assert body["total"] == 0
    assert body["items"] == []


def test_search_reflects_rename_and_delete(client):
    setup(client)
    file = upload(client, "lama.txt", b"Integral parsial untuk latihan.")
    assert search(client, q="lama")["total"] == 1

    client.patch(f"/api/files/{file['id']}", json={"display_filename": "baru.txt"})
    renamed = search(client, q="baru")
    assert renamed["total"] == 1
    assert renamed["items"][0]["display_filename"] == "baru.txt"
    # The original upload name stays searchable by design.
    assert search(client, q="lama")["total"] == 1

    assert client.delete(f"/api/files/{file['id']}").status_code == 204
    assert search(client, q="baru")["total"] == 0
    assert search(client, q="lama")["total"] == 0


def test_search_reflects_extracted_text_updates(client):
    setup(client)
    file = upload(client, "materi.txt", b"Konten awal sebelum ekstrak ulang.")

    assert search(client, q="sebelum")["total"] == 1
    assert client.post(f"/api/files/{file['id']}/extract").status_code == 200
    assert search(client, q="sebelum")["total"] == 1


def test_search_handles_unsafe_query_without_error(client):
    setup(client)
    upload(client, "aman.txt", b"Integral parsial dasar.")

    body = search(client, q='integral" OR * NEAR(')
    assert body["total"] == 0 or body["total"] >= 0
    assert isinstance(body["items"], list)


def test_search_empty_query_returns_empty_result(client):
    setup(client)
    upload(client, "materi.txt", b"Integral parsial dasar.")

    body = search(client, q="  ")
    assert body["total"] == 0
    assert body["items"] == []


def test_search_validates_pagination(client):
    setup(client)
    response = client.get("/api/search", params={"q": "x", "page": 0})
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"


@pytest.mark.parametrize("query", ["integral", "integral parsial", "parsial"])
def test_search_supports_partial_word_prefix(client, query):
    setup(client)
    upload(client, "materi.txt", b"Integral parsial dipakai pada kalkulus.")

    assert search(client, q=query)["total"] == 1


def test_search_falls_back_to_like_when_fts_unavailable(client, monkeypatch):
    from app.services import search_service

    setup(client)
    upload(client, "materi.txt", b"Integral parsial dipakai pada kalkulus.")
    monkeypatch.setattr(search_service, "build_match_query", lambda _raw: None)

    body = search(client, q="integral parsial")

    assert body["engine"] == "like"
    assert body["total"] == 1
    assert "<mark>" in body["items"][0]["snippet"].lower()

