"""Denúncias, decisões auditáveis e recurso institucional."""

import sqlalchemy as sa
from alembic import op

revision = "0015_moderacao_denuncias"
down_revision = "0014_cadastro_projeto_social"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "organizacoes", sa.Column("ativo_antes_moderacao", sa.Boolean(), nullable=True)
    )
    op.add_column(
        "vagas", sa.Column("status_antes_moderacao", sa.String(20), nullable=True)
    )
    op.add_column(
        "vagas",
        sa.Column(
            "removida_moderacao", sa.Boolean(), nullable=False, server_default="0"
        ),
    )
    op.create_table(
        "denuncias",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "vaga_id",
            sa.Integer(),
            sa.ForeignKey("vagas.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "denunciante_id",
            sa.Integer(),
            sa.ForeignKey("usuarios.id", ondelete="SET NULL"),
        ),
        sa.Column("motivo", sa.String(40), nullable=False),
        sa.Column("descricao", sa.String(2000), nullable=False),
        sa.Column("situacao", sa.String(20), nullable=False, server_default="PENDENTE"),
        sa.Column(
            "criado_em", sa.DateTime(), nullable=False, server_default=sa.func.now()
        ),
        sa.UniqueConstraint(
            "vaga_id", "denunciante_id", name="uq_denuncia_usuario_vaga"
        ),
    )
    op.create_index("ix_denuncias_vaga_situacao", "denuncias", ["vaga_id", "situacao"])
    op.create_table(
        "decisoes_moderacao",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "vaga_id",
            sa.Integer(),
            sa.ForeignKey("vagas.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "organizacao_id",
            sa.Integer(),
            sa.ForeignKey("organizacoes.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "administrador_id",
            sa.Integer(),
            sa.ForeignKey("usuarios.id", ondelete="SET NULL"),
        ),
        sa.Column("acao", sa.String(40), nullable=False),
        sa.Column("justificativa", sa.String(2000), nullable=False),
        sa.Column(
            "criado_em", sa.DateTime(), nullable=False, server_default=sa.func.now()
        ),
        sa.Column("revogada_em", sa.DateTime()),
        sa.Column(
            "revogada_por",
            sa.Integer(),
            sa.ForeignKey("usuarios.id", ondelete="SET NULL"),
        ),
        sa.Column("motivo_revogacao", sa.String(2000)),
    )
    op.create_index(
        "ix_decisoes_organizacao", "decisoes_moderacao", ["organizacao_id", "id"]
    )
    op.create_table(
        "recursos_moderacao",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "decisao_id",
            sa.Integer(),
            sa.ForeignKey("decisoes_moderacao.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "organizacao_id",
            sa.Integer(),
            sa.ForeignKey("organizacoes.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("justificativa", sa.Text(), nullable=False),
        sa.Column("situacao", sa.String(20), nullable=False, server_default="PENDENTE"),
        sa.Column(
            "criado_em", sa.DateTime(), nullable=False, server_default=sa.func.now()
        ),
        sa.Column("analisado_em", sa.DateTime()),
        sa.Column(
            "administrador_id",
            sa.Integer(),
            sa.ForeignKey("usuarios.id", ondelete="SET NULL"),
        ),
        sa.Column("resposta", sa.String(2000)),
        sa.UniqueConstraint("decisao_id", name="uq_recurso_decisao"),
    )


def downgrade():
    op.drop_table("recursos_moderacao")
    op.drop_table("decisoes_moderacao")
    op.drop_table("denuncias")
    op.drop_column("vagas", "removida_moderacao")
    op.drop_column("vagas", "status_antes_moderacao")
    op.drop_column("organizacoes", "ativo_antes_moderacao")
