"""Patient account sessions and editable profile fields."""
from alembic import op
import sqlalchemy as sa

revision = "d714ae321904"
down_revision = "b1f3277ca351"
branch_labels = None
depends_on = None


def _birth_year(bounds):
    op.drop_constraint(op.f("ck_patient_profiles_year_of_birth"), "patient_profiles")
    op.create_check_constraint("year_of_birth", "patient_profiles", f"year_of_birth BETWEEN {bounds}")


def upgrade():
    op.create_table(
        "auth_sessions",
        sa.Column("token_hash", sa.LargeBinary(), primary_key=True),
        sa.Column("user_id", sa.UUID(), sa.ForeignKey("users.id", ondelete="CASCADE"),
                  nullable=False, index=True),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False, index=True),
    )
    op.add_column("patient_profiles", sa.Column("name", sa.String(150)))
    op.add_column("patient_profiles", sa.Column("diagnosis", sa.String(500)))
    _birth_year("1900 AND 9999")


def downgrade():
    _birth_year("1920 AND 2025")
    op.drop_column("patient_profiles", "diagnosis")
    op.drop_column("patient_profiles", "name")
    op.drop_table("auth_sessions")
