from alembic import op
import sqlalchemy as sa

revision = "001"
down_revision = None


def upgrade():
    op.create_table("solves",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("at", sa.BigInteger, nullable=False),
        sa.Column("ms", sa.Integer, nullable=False),
        sa.Column("sequence", sa.String(2000), nullable=False),
        sa.Column("penalty", sa.String(3), nullable=False))


def downgrade():
    op.drop_table("solves")
