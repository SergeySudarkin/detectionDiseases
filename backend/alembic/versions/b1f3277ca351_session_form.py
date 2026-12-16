"""Bind guest sessions to the selected questionnaire."""
from alembic import op
import sqlalchemy as sa

revision = "b1f3277ca351"
down_revision = "65b17530f4eb"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("screening_sessions", sa.Column(
        "questionnaire_id", sa.Text(), nullable=False,
        server_default="rheuma_screening_v1",
    ))


def downgrade():
    op.drop_column("screening_sessions", "questionnaire_id")
