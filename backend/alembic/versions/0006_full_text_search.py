"""full-text search index

Revision ID: 0006
Revises: 0005
Create Date: 2026-12-08
"""

from alembic import op

from app.core.search_index import (
    DDL_STATEMENTS,
    DROP_TRIGGERS,
    FTS_TABLE,
    rebuild_search_index,
)

revision = "0006"
down_revision = "0005"
branch_labels = None
depends_on = None


def upgrade() -> None:
    connection = op.get_bind()
    for statement in DDL_STATEMENTS:
        op.execute(statement)
    rebuild_search_index(connection)


def downgrade() -> None:
    for statement in DROP_TRIGGERS:
        op.execute(statement)
    op.execute(f"DROP TABLE IF EXISTS {FTS_TABLE}")
