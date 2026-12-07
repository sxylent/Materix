from app.core.config import get_settings

PAYLOAD = {
    "name": "Budi Santoso",
    "email": "budi@example.com",
    "password": "rahasia123",
}


def register(client, **overrides):
    payload = {**PAYLOAD, **overrides}
    return client.post("/api/auth/register", json=payload)


def test_register_sets_cookie_and_returns_safe_profile(client):
    response = register(client)

    assert response.status_code == 201
    body = response.json()
    assert body["name"] == PAYLOAD["name"]
    assert body["email"] == PAYLOAD["email"]
    assert "password" not in body
    assert "password_hash" not in body

    cookie = response.cookies.get(get_settings().cookie_name)
    assert cookie

    me = client.get("/api/auth/me")
    assert me.status_code == 200
    assert me.json()["email"] == PAYLOAD["email"]


def test_duplicate_email_is_rejected_case_insensitively(client):
    assert register(client).status_code == 201

    duplicate = register(client, email="BUDI@example.com")

    assert duplicate.status_code == 409
    assert duplicate.json()["error"]["code"] == "email_taken"


def test_login_returns_profile_and_cookie(client):
    register(client)
    client.post("/api/auth/logout")

    response = client.post(
        "/api/auth/login",
        json={"email": "BUDI@example.com", "password": PAYLOAD["password"]},
    )

    assert response.status_code == 200
    assert response.json()["email"] == PAYLOAD["email"]
    assert response.cookies.get(get_settings().cookie_name)
    assert client.get("/api/auth/me").status_code == 200


def test_login_with_wrong_password_is_rejected(client):
    register(client)

    response = client.post(
        "/api/auth/login",
        json={"email": PAYLOAD["email"], "password": "salah-password"},
    )

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_credentials"


def test_logout_clears_session(client):
    register(client)

    response = client.post("/api/auth/logout")

    assert response.status_code == 204
    assert client.get("/api/auth/me").status_code == 401


def test_me_requires_session(client):
    assert client.get("/api/auth/me").status_code == 401


def test_patch_me_updates_name(client):
    register(client)

    response = client.patch("/api/auth/me", json={"name": "Budi Baru"})

    assert response.status_code == 200
    assert response.json()["name"] == "Budi Baru"


def test_password_change_requires_old_password(client):
    register(client)

    wrong = client.post(
        "/api/auth/password",
        json={"old_password": "salah-password", "new_password": "passwordbaru"},
    )
    assert wrong.status_code == 400
    assert wrong.json()["error"]["code"] == "invalid_old_password"

    changed = client.post(
        "/api/auth/password",
        json={"old_password": PAYLOAD["password"], "new_password": "passwordbaru"},
    )
    assert changed.status_code == 204

    client.post("/api/auth/logout")
    old_login = client.post(
        "/api/auth/login",
        json={"email": PAYLOAD["email"], "password": PAYLOAD["password"]},
    )
    assert old_login.status_code == 401

    new_login = client.post(
        "/api/auth/login",
        json={"email": PAYLOAD["email"], "password": "passwordbaru"},
    )
    assert new_login.status_code == 200


def test_password_over_72_bytes_is_rejected(client):
    response = client.post(
        "/api/auth/register",
        json={**PAYLOAD, "password": "x" * 73},
    )

    assert response.status_code == 422


def test_bearer_token_is_accepted_for_docs_style_access(client):
    register(client)
    token = client.cookies.get(get_settings().cookie_name)

    fresh = type(client)(client.app)
    response = fresh.get(
        "/api/auth/me", headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
