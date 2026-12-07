from datetime import datetime, timedelta, timezone

import jwt

from app.core.config import get_settings
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_hash_and_verify_password():
    hashed = hash_password("rahasia123")
    assert hashed != "rahasia123"
    assert verify_password("rahasia123", hashed) is True


def test_wrong_password_is_rejected():
    hashed = hash_password("rahasia123")
    assert verify_password("salah-password", hashed) is False


def test_invalid_hash_is_rejected():
    assert verify_password("rahasia123", "bukan-hash-bcrypt") is False


def test_token_roundtrip():
    token = create_access_token(42)
    assert decode_access_token(token) == 42


def test_expired_token_is_rejected():
    settings = get_settings()
    now = datetime.now(timezone.utc)
    token = jwt.encode(
        {
            "sub": "42",
            "iat": now - timedelta(hours=1),
            "exp": now - timedelta(minutes=1),
        },
        settings.secret_key,
        algorithm="HS256",
    )
    assert decode_access_token(token) is None


def test_tampered_token_is_rejected():
    token = create_access_token(42)
    assert decode_access_token(f"{token}x") is None


def test_token_without_subject_is_rejected():
    settings = get_settings()
    token = jwt.encode(
        {
            "iat": datetime.now(timezone.utc),
            "exp": datetime.now(timezone.utc) + timedelta(minutes=5),
        },
        settings.secret_key,
        algorithm="HS256",
    )
    assert decode_access_token(token) is None
