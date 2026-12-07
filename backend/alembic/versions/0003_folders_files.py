"""folders and files

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-08
"""

import sqlalchemy as sa

from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "folders",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("course_id", sa.Integer(), nullable=False),
        sa.Column("parent_folder_id", sa.Integer(), nullable=True),
        sa.Column("folder_name", sa.String(length=120), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["course_id"], ["courses.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["parent_folder_id"], ["folders.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_folders_user_course", "folders", ["user_id", "course_id"], unique=False
    )
    op.create_index(
        "ix_folders_course_parent",
        "folders",
        ["course_id", "parent_folder_id"],
        unique=False,
    )

    op.create_table(
        "files",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("course_id", sa.Integer(), nullable=True),
        sa.Column("folder_id", sa.Integer(), nullable=True),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("display_filename", sa.String(length=255), nullable=False),
        sa.Column("storage_filename", sa.String(length=80), nullable=False),
        sa.Column("storage_path", sa.String(length=255), nullable=False),
        sa.Column("extension", sa.String(length=16), nullable=False),
        sa.Column("mime_type", sa.String(length=120), nullable=False),
        sa.Column("file_size", sa.Integer(), nullable=False),
        sa.Column("sha256_hash", sa.String(length=64), nullable=False),
        sa.Column("document_type", sa.String(length=40), nullable=True),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("uploaded_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["course_id"], ["courses.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["folder_id"], ["folders.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("storage_filename"),
    )
    op.create_index(
        "ix_files_user_hash", "files", ["user_id", "sha256_hash"], unique=False
    )
    op.create_index(
        "ix_files_user_course", "files", ["user_id", "course_id"], unique=False
    )
    op.create_index(
        "ix_files_user_folder", "files", ["user_id", "folder_id"], unique=False
    )
    op.create_index(
        "ix_files_user_uploaded", "files", ["user_id", "uploaded_at"], unique=False
    )


def downgrade() -> None:
    op.drop_index("ix_files_user_uploaded", table_name="files")
    op.drop_index("ix_files_user_folder", table_name="files")
    op.drop_index("ix_files_user_course", table_name="files")
    op.drop_index("ix_files_user_hash", table_name="files")
    op.drop_table("files")
    op.drop_index("ix_folders_course_parent", table_name="folders")
    op.drop_index("ix_folders_user_course", table_name="folders")
    op.drop_table("folders")
