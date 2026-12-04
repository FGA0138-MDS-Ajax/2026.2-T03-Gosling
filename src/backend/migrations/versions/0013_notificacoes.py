"""Cria os avisos internos enviados aos usuários."""

import sqlalchemy as sa
from alembic import op

revision = "0013_notificacoes"
down_revision = "0012_perfil_institucional"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "notificacoes",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "destinatario_id",
            sa.Integer(),
            sa.ForeignKey("usuarios.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("tipo", sa.String(40), nullable=False),
        sa.Column("titulo", sa.String(200), nullable=False),
        sa.Column("mensagem", sa.String(500), nullable=False),
        sa.Column("link", sa.String(500), nullable=True),
        sa.Column("lida_em", sa.DateTime(), nullable=True),
        sa.Column(
            "criado_em", sa.DateTime(), nullable=False, server_default=sa.func.now()
        ),
    )
    op.create_index(
        "ix_notificacoes_destinatario_lida",
        "notificacoes",
        ["destinatario_id", "lida_em", "id"],
    )


def downgrade() -> None:
    op.drop_table("notificacoes")
