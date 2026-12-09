from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.assignment import Assignment
    from app.models.file import File
    from app.models.folder import Folder
    from app.models.semester import Semester
    from app.models.user import User


class Course(TimestampMixin, Base):
    __tablename__ = "courses"
    __table_args__ = (
        Index("ix_courses_user_code", "user_id", "course_code"),
        Index("ix_courses_user_semester", "user_id", "semester_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    semester_id: Mapped[int] = mapped_column(
        ForeignKey("semesters.id", ondelete="CASCADE"), nullable=False
    )
    course_name: Mapped[str] = mapped_column(String(160), nullable=False)
    course_code: Mapped[str] = mapped_column(String(32), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    color: Mapped[str] = mapped_column(String(20), nullable=False, default="#6366f1")

    user: Mapped[User] = relationship(back_populates="courses")
    semester: Mapped[Semester] = relationship(back_populates="courses")
    folders: Mapped[list[Folder]] = relationship(
        back_populates="course", cascade="all, delete-orphan"
    )
    files: Mapped[list[File]] = relationship(back_populates="course")
    assignments: Mapped[list[Assignment]] = relationship(
        back_populates="course", cascade="all, delete-orphan"
    )

    @property
    def semester_name(self) -> str:
        return self.semester.name
