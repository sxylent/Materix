from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import JSON, DateTime, Float, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.course import Course
    from app.models.file import File


class ClassificationResult(TimestampMixin, Base):
    __tablename__ = "classification_results"
    __table_args__ = (
        Index("ix_classification_file_created", "file_id", "created_at"),
        Index("ix_classification_status", "status"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    file_id: Mapped[int] = mapped_column(
        ForeignKey("files.id", ondelete="CASCADE"), nullable=False
    )
    suggested_course_id: Mapped[int | None] = mapped_column(
        ForeignKey("courses.id", ondelete="SET NULL"), nullable=True
    )
    suggested_topic: Mapped[str | None] = mapped_column(String(160), nullable=True)
    suggested_document_type: Mapped[str | None] = mapped_column(
        String(40), nullable=True
    )
    suggested_filename: Mapped[str | None] = mapped_column(
        String(255), nullable=True
    )
    classification_method: Mapped[str] = mapped_column(
        String(20), nullable=False, default="rule_based"
    )
    score: Mapped[float | None] = mapped_column(Float, nullable=True)
    confidence_label: Mapped[str | None] = mapped_column(String(20), nullable=True)
    explanation: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="pending"
    )
    reviewed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    file: Mapped[File] = relationship(back_populates="classifications")
    course: Mapped[Course | None] = relationship()

    @property
    def original_filename(self) -> str:
        return self.file.original_filename

    @property
    def display_filename(self) -> str:
        return self.file.display_filename

    @property
    def suggested_course_name(self) -> str | None:
        return self.course.course_name if self.course else None
