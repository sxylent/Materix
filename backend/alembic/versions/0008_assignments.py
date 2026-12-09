"""assignments and assignment files

Revision ID: 0008
Revises: 0007
Create Date: 2026-12-09

Creates the assignment tracker tables. The creation is guarded by an
existence check so the migration is safe to run against databases that
already received these tables through ``Base.metadata.create_all`` during
earlier local development.
"""

import sqlalchemy as sa

from alembic import op

revision = "0008"
down_revision = "0007"
branch_labels = None
depends_on = None


def _existing_tables() -> set[str]:
    return set(sa.inspect(op.get_bind()).get_table_names())


def upgrade() -> None:
    tables = _existing_tables()

    if "assignments" not in tables:
        op.create_table(
            "assignments",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("user_id", sa.Integer(), nullable=False),
            sa.Column("course_id", sa.Integer(), nullable=False),
            sa.Column("title", sa.String(length=255), nullable=False),
            sa.Column("description", sa.Text(), nullable=True),
            sa.Column("due_date", sa.DateTime(timezone=True), nullable=False),
            sa.Column("priority", sa.String(length=20), nullable=False),
            sa.Column("status", sa.String(length=20), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
            sa.ForeignKeyConstraint(["course_id"], ["courses.id"], ondelete="CASCADE"),
            sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index(
            "ix_assignments_user_course",
            "assignments",
            ["user_id", "course_id"],
            unique=False,
        )
        op.create_index(
            "ix_assignments_user_due",
            "assignments",
            ["user_id", "due_date"],
            unique=False,
        )
        op.create_index(
            "ix_assignments_user_status",
            "assignments",
            ["user_id", "status"],
            unique=False,
        )

    if "assignment_files" not in tables:
        op.create_table(
            "assignment_files",
            sa.Column("assignment_id", sa.Integer(), nullable=False),
            sa.Column("file_id", sa.Integer(), nullable=False),
            sa.ForeignKeyConstraint(
                ["assignment_id"], ["assignments.id"], ondelete="CASCADE"
            ),
            sa.ForeignKeyConstraint(["file_id"], ["files.id"], ondelete="CASCADE"),
            sa.PrimaryKeyConstraint("assignment_id", "file_id"),
        )


def downgrade() -> None:
    tables = _existing_tables()
    if "assignment_files" in tables:
        op.drop_table("assignment_files")
    if "assignments" in tables:
        op.drop_index("ix_assignments_user_status", table_name="assignments")
        op.drop_index("ix_assignments_user_due", table_name="assignments")
        op.drop_index("ix_assignments_user_course", table_name="assignments")
        op.drop_table("assignments")
