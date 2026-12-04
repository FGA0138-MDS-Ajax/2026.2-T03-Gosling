"""Fonte auditável de horas efetivamente realizadas."""

import sqlalchemy as sa
from alembic import op

revision = "0016_participacoes_validadas"
down_revision = "0015_moderacao_denuncias"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "participacoes_validadas",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "candidatura_id",
            sa.Integer(),
            sa.ForeignKey("candidaturas.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "ocorrencia_id",
            sa.Integer(),
            sa.ForeignKey("ocorrencias_vaga.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("horas", sa.Numeric(7, 2), nullable=False),
        sa.Column(
            "validada_por",
            sa.Integer(),
            sa.ForeignKey("usuarios.id", ondelete="SET NULL"),
        ),
        sa.Column("validada_em", sa.DateTime(), nullable=False),
        sa.Column("observacao", sa.String(500)),
        sa.UniqueConstraint(
            "candidatura_id", "ocorrencia_id", name="uq_participacao_encontro"
        ),
        sa.CheckConstraint("horas > 0", name="ck_participacao_horas_positivas"),
    )
    op.create_index(
        "ix_participacoes_validadas_candidatura_id",
        "participacoes_validadas",
        ["candidatura_id"],
    )


def downgrade():
    op.drop_table("participacoes_validadas")
