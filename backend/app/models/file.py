from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, Index, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, utcnow

if TYPE_CHECKING:
    from app.models.assignment import Assignment
    from app.models.classification import ClassificationResult
    from app.models.course import Course
    from app.models.extraction import DocumentExtraction
    from app.models.folder import Folder
    from app.models.user import User


class File(Base):
    __tablename__ = "files"
    __table_args__ = (
        Index("ix_files_user_hash", "user_id", "sha256_hash"),
        Index("ix_files_user_course", "user_id", "course_id"),
        Index("ix_files_user_folder", "user_id", "folder_id"),
        Index("ix_files_user_uploaded", "user_id", "uploaded_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    course_id: Mapped[int | None] = mapped_column(
        ForeignKey("courses.id", ondelete="SET NULL"), nullable=True
    )
    folder_id: Mapped[int | None] = mapped_column(
        ForeignKey("folders.id", ondelete="SET NULL"), nullable=True
    )
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    display_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    storage_filename: Mapped[str] = mapped_column(
        String(80), nullable=False, unique=True
    )
    storage_path: Mapped[str] = mapped_column(String(255), nullable=False)
    extension: Mapped[str] = mapped_column(String(16), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(120), nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, nullable=False)
    sha256_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    document_type: Mapped[str | None] = mapped_column(String(40), nullable=True)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="uploaded"
    )
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    user: Mapped[User] = relationship(back_populates="files")
    course: Mapped[Course | None] = relationship(back_populates="files")
    folder: Mapped[Folder | None] = relationship(back_populates="files")
    extraction: Mapped[DocumentExtraction | None] = relationship(
        back_populates="file",
        cascade="all, delete-orphan",
        uselist=False,
        lazy="selectin",
    )
    classifications: Mapped[list[ClassificationResult]] = relationship(
        back_populates="file",
        cascade="all, delete-orphan",
    )
    assignments: Mapped[list[Assignment]] = relationship(
        secondary="assignment_files",
        back_populates="files",
        lazy="selectin",
    )

    @property
    def course_name(self) -> str | None:
        return self.course.course_name if self.course else None

    @property
    def folder_name(self) -> str | None:
        return self.folder.folder_name if self.folder else None

    @property
    def extraction_status(self) -> str | None:
        return self.extraction.extraction_status if self.extraction else None

    @property
    def extraction_page_count(self) -> int | None:
        return self.extraction.page_count if self.extraction else None

    @property
    def extraction_error(self) -> str | None:
        return self.extraction.extraction_error if self.extraction else None
