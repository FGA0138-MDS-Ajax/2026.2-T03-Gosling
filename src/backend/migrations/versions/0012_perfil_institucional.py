"""Separa a apresentação pública dos contatos reservados da organização."""

import sqlalchemy as sa
from alembic import op

revision = "0012_perfil_institucional"
down_revision = "0011_merge_midia"
branch_labels = None
depends_on = None


def upgrade() -> None:
    for nome, tipo in (
        ("causa_ids", sa.JSON()),
        ("logo_url", sa.String(500)),
        ("capa_url", sa.String(500)),
        ("galeria", sa.JSON()),
        ("site", sa.String(2000)),
        ("instagram", sa.String(2000)),
        ("email_publico", sa.String(254)),
        ("telefone_publico", sa.String(20)),
        ("homologada_em", sa.DateTime()),
        ("origem_homologacao", sa.String(20)),
    ):
        op.add_column("organizacoes", sa.Column(nome, tipo, nullable=True))


def downgrade() -> None:
    for nome in (
        "origem_homologacao",
        "homologada_em",
        "telefone_publico",
        "email_publico",
        "instagram",
        "site",
        "galeria",
        "capa_url",
        "logo_url",
        "causa_ids",
    ):
        op.drop_column("organizacoes", nome)
