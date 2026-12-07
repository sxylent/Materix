from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.errors import AppError
from app.core.security import decode_access_token
from app.models import User

settings = get_settings()


def _token_from_request(request: Request) -> str | None:
    token = request.cookies.get(settings.cookie_name)
    if token:
        return token

    authorization = request.headers.get("Authorization", "")
    if authorization.lower().startswith("bearer "):
        return authorization[7:].strip() or None
    return None


def get_current_user(
    request: Request, db: Session = Depends(get_db)
) -> User:
    token = _token_from_request(request)
    if token is None:
        raise AppError(
            401, "unauthorized", "Sesi tidak ditemukan. Silakan masuk terlebih dahulu."
        )

    user_id = decode_access_token(token)
    if user_id is None:
        raise AppError(
            401, "unauthorized", "Sesi tidak valid. Silakan masuk kembali."
        )

    user = db.get(User, user_id)
    if user is None:
        raise AppError(
            401, "unauthorized", "Sesi tidak valid. Silakan masuk kembali."
        )
    return user
