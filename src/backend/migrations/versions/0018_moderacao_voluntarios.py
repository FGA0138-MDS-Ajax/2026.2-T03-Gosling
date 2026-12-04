"""Denúncia, suspensão e recurso da conta de voluntários."""

import sqlalchemy as sa
from alembic import op

revision = "0018_moderacao_voluntarios"
down_revision = "0017_versao_sessao"
branch_labels = None
depends_on = None


def adicionar_voluntario(batch, fk):
    batch.add_column(sa.Column("voluntario_id", sa.Integer(), nullable=True))
    batch.create_foreign_key(
        fk, "voluntarios", ["voluntario_id"], ["id"], ondelete="CASCADE"
    )


def upgrade() -> None:
    op.add_column(
        "voluntarios", sa.Column("ativo_antes_moderacao", sa.Boolean(), nullable=True)
    )
    with op.batch_alter_table("denuncias") as batch:
        batch.alter_column("vaga_id", existing_type=sa.Integer(), nullable=True)
        adicionar_voluntario(batch, "fk_denuncias_voluntario")
        batch.create_index(
            "ix_denuncias_voluntario_situacao", ["voluntario_id", "situacao"]
        )
    with op.batch_alter_table("decisoes_moderacao") as batch:
        batch.alter_column("vaga_id", existing_type=sa.Integer(), nullable=True)
        batch.alter_column("organizacao_id", existing_type=sa.Integer(), nullable=True)
        adicionar_voluntario(batch, "fk_decisoes_voluntario")
        batch.create_index("ix_decisoes_voluntario", ["voluntario_id", "id"])
    with op.batch_alter_table("recursos_moderacao") as batch:
        batch.alter_column("organizacao_id", existing_type=sa.Integer(), nullable=True)
        adicionar_voluntario(batch, "fk_recursos_voluntario")


def downgrade() -> None:
    # O esquema anterior não representa medidas sobre voluntários: devolve o acesso
    # que a conta tinha antes da suspensão e descarta os registros dessas medidas.
    op.execute(
        "UPDATE usuarios SET ativo = (SELECT v.ativo_antes_moderacao FROM voluntarios v"
        " WHERE v.id = usuarios.id) WHERE id IN (SELECT id FROM voluntarios"
        " WHERE ativo_antes_moderacao IS NOT NULL)"
    )
    for tabela in ("recursos_moderacao", "decisoes_moderacao", "denuncias"):
        op.execute(f"DELETE FROM {tabela} WHERE voluntario_id IS NOT NULL")
    with op.batch_alter_table("recursos_moderacao") as batch:
        batch.drop_constraint("fk_recursos_voluntario", type_="foreignkey")
        batch.drop_column("voluntario_id")
        batch.alter_column("organizacao_id", existing_type=sa.Integer(), nullable=False)
    with op.batch_alter_table("decisoes_moderacao") as batch:
        batch.drop_constraint("fk_decisoes_voluntario", type_="foreignkey")
        batch.drop_index("ix_decisoes_voluntario")
        batch.drop_column("voluntario_id")
        batch.alter_column("organizacao_id", existing_type=sa.Integer(), nullable=False)
        batch.alter_column("vaga_id", existing_type=sa.Integer(), nullable=False)
    with op.batch_alter_table("denuncias") as batch:
        batch.drop_constraint("fk_denuncias_voluntario", type_="foreignkey")
        batch.drop_index("ix_denuncias_voluntario_situacao")
        batch.drop_column("voluntario_id")
        batch.alter_column("vaga_id", existing_type=sa.Integer(), nullable=False)
    op.drop_column("voluntarios", "ativo_antes_moderacao")
