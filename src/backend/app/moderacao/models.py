from datetime import datetime

from sqlalchemy import ForeignKey, Index, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.core.datetime import UTCDateTime


class Denuncia(Base):
    __tablename__ = "denuncias"
    __table_args__ = (
        UniqueConstraint("vaga_id", "denunciante_id", name="uq_denuncia_usuario_vaga"),
        Index("ix_denuncias_vaga_situacao", "vaga_id", "situacao"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    vaga_id: Mapped[int] = mapped_column(ForeignKey("vagas.id", ondelete="CASCADE"))
    denunciante_id: Mapped[int | None] = mapped_column(
        ForeignKey("usuarios.id", ondelete="SET NULL")
    )
    motivo: Mapped[str] = mapped_column(String(40))
    descricao: Mapped[str] = mapped_column(String(2000))
    situacao: Mapped[str] = mapped_column(
        String(20), default="PENDENTE", server_default="PENDENTE"
    )
    criado_em: Mapped[datetime] = mapped_column(
        UTCDateTime(), server_default=func.now()
    )


class DecisaoModeracao(Base):
    __tablename__ = "decisoes_moderacao"
    __table_args__ = (Index("ix_decisoes_organizacao", "organizacao_id", "id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    vaga_id: Mapped[int] = mapped_column(ForeignKey("vagas.id", ondelete="CASCADE"))
    organizacao_id: Mapped[int] = mapped_column(
        ForeignKey("organizacoes.id", ondelete="CASCADE")
    )
    administrador_id: Mapped[int | None] = mapped_column(
        ForeignKey("usuarios.id", ondelete="SET NULL")
    )
    acao: Mapped[str] = mapped_column(String(40))
    justificativa: Mapped[str] = mapped_column(String(2000))
    criado_em: Mapped[datetime] = mapped_column(
        UTCDateTime(), server_default=func.now()
    )
    revogada_em: Mapped[datetime | None] = mapped_column(UTCDateTime())
    revogada_por: Mapped[int | None] = mapped_column(
        ForeignKey("usuarios.id", ondelete="SET NULL")
    )
    motivo_revogacao: Mapped[str | None] = mapped_column(String(2000))


class RecursoModeracao(Base):
    __tablename__ = "recursos_moderacao"
    __table_args__ = (UniqueConstraint("decisao_id", name="uq_recurso_decisao"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    decisao_id: Mapped[int] = mapped_column(
        ForeignKey("decisoes_moderacao.id", ondelete="CASCADE")
    )
    organizacao_id: Mapped[int] = mapped_column(
        ForeignKey("organizacoes.id", ondelete="CASCADE")
    )
    justificativa: Mapped[str] = mapped_column(Text)
    situacao: Mapped[str] = mapped_column(
        String(20), default="PENDENTE", server_default="PENDENTE"
    )
    criado_em: Mapped[datetime] = mapped_column(
        UTCDateTime(), server_default=func.now()
    )
    analisado_em: Mapped[datetime | None] = mapped_column(UTCDateTime())
    administrador_id: Mapped[int | None] = mapped_column(
        ForeignKey("usuarios.id", ondelete="SET NULL")
    )
    resposta: Mapped[str | None] = mapped_column(String(2000))
