from sqlalchemy import func, select

from app.models import Assignment, Course, DocumentExtraction, File, Folder, User
from seed_demo import DEMO_EMAIL, seed


def test_seed_demo_creates_data_and_is_idempotent(db_session):
    seed()
    seed()

    counts = {
        "users": db_session.scalar(select(func.count()).select_from(User)),
        "courses": db_session.scalar(select(func.count()).select_from(Course)),
        "folders": db_session.scalar(select(func.count()).select_from(Folder)),
        "files": db_session.scalar(select(func.count()).select_from(File)),
        "extractions": db_session.scalar(
            select(func.count()).select_from(DocumentExtraction)
        ),
        "assignments": db_session.scalar(
            select(func.count()).select_from(Assignment)
        ),
    }

    assert counts == {
        "users": 1,
        "courses": 3,
        "folders": 5,
        "files": 5,
        "extractions": 5,
        "assignments": 4,
    }
    assert db_session.scalar(select(User).where(User.email == DEMO_EMAIL)) is not None
