"""Identificação reservada do responsável pelo projeto social."""

import sqlalchemy as sa
from alembic import op

revision = "0014_cadastro_projeto_social"
down_revision = "0013_notificacoes"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("organizacoes") as batch:
        batch.add_column(sa.Column("cpf_responsavel", sa.String(11), nullable=True))
        batch.create_unique_constraint(
            "uq_organizacoes_cpf_responsavel", ["cpf_responsavel"]
        )


def downgrade() -> None:
    with op.batch_alter_table("organizacoes") as batch:
        batch.drop_constraint("uq_organizacoes_cpf_responsavel", type_="unique")
        batch.drop_column("cpf_responsavel")
