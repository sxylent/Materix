from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.core.security import hash_password, verify_password
from app.models import User
from app.schemas.auth import ChangePasswordRequest, RegisterRequest


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def register_user(db: Session, payload: RegisterRequest) -> User:
    email = _normalize_email(payload.email)

    existing = db.scalar(select(User).where(User.email == email))
    if existing is not None:
        raise AppError(409, "email_taken", "Email sudah terdaftar.")

    user = User(
        name=payload.name,
        email=email,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise AppError(409, "email_taken", "Email sudah terdaftar.") from None
    db.refresh(user)
    return user


def authenticate_user(db: Session, email: str, password: str) -> User:
    user = db.scalar(select(User).where(User.email == _normalize_email(email)))
    if user is None or not verify_password(password, user.password_hash):
        raise AppError(401, "invalid_credentials", "Email atau kata sandi salah.")
    return user


def update_profile(db: Session, user: User, name: str) -> User:
    user.name = name
    db.commit()
    db.refresh(user)
    return user


def change_password(
    db: Session, user: User, payload: ChangePasswordRequest
) -> None:
    if not verify_password(payload.old_password, user.password_hash):
        raise AppError(
            400, "invalid_old_password", "Kata sandi lama tidak cocok."
        )

    user.password_hash = hash_password(payload.new_password)
    db.commit()


def count_users(db: Session) -> int:
    return db.scalar(select(func.count()).select_from(User)) or 0
