import sqlalchemy as sa
from alembic import op

revision = "002"
down_revision = "001"


def upgrade():
    op.create_table("records", sa.Column("id", sa.Integer, primary_key=True),
                    sa.Column("kind", sa.String(30), nullable=False),
                    sa.Column("created_ms", sa.BigInteger, nullable=False),
                    sa.Column("version", sa.Integer, nullable=False),
                    sa.Column("payload", sa.JSON, nullable=False))


def downgrade():
    op.drop_table("records")
