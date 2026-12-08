"""classification results

Revision ID: 0005
Revises: 0004
Create Date: 2026-12-08
"""

import sqlalchemy as sa

from alembic import op

revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "classification_results",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("file_id", sa.Integer(), nullable=False),
        sa.Column("suggested_course_id", sa.Integer(), nullable=True),
        sa.Column("suggested_topic", sa.String(length=160), nullable=True),
        sa.Column("suggested_document_type", sa.String(length=40), nullable=True),
        sa.Column("suggested_filename", sa.String(length=255), nullable=True),
        sa.Column(
            "classification_method",
            sa.String(length=20),
            nullable=False,
        ),
        sa.Column("score", sa.Float(), nullable=True),
        sa.Column("confidence_label", sa.String(length=20), nullable=True),
        sa.Column("explanation", sa.JSON(), nullable=True),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["file_id"], ["files.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["suggested_course_id"], ["courses.id"], ondelete="SET NULL"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_classification_file_created",
        "classification_results",
        ["file_id", "created_at"],
        unique=False,
    )
    op.create_index(
        "ix_classification_status",
        "classification_results",
        ["status"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_classification_status", table_name="classification_results")
    op.drop_index(
        "ix_classification_file_created", table_name="classification_results"
    )
    op.drop_table("classification_results")
