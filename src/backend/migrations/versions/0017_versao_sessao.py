"""Invalida as sessões da conta após uma troca de senha."""

import sqlalchemy as sa
from alembic import op

revision = "0017_versao_sessao"
down_revision = "0016_participacoes_validadas"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "usuarios",
        sa.Column("versao_sessao", sa.Integer(), nullable=False, server_default="0"),
    )


def downgrade() -> None:
    op.drop_column("usuarios", "versao_sessao")
