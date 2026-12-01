from datetime import datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, ForeignKey, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.core.datetime import UTCDateTime


class ParticipacaoValidada(Base):
    __tablename__ = "participacoes_validadas"
    __table_args__ = (
        UniqueConstraint(
            "candidatura_id", "ocorrencia_id", name="uq_participacao_encontro"
        ),
        CheckConstraint("horas > 0", name="ck_participacao_horas_positivas"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    candidatura_id: Mapped[int] = mapped_column(
        ForeignKey("candidaturas.id", ondelete="CASCADE"), index=True
    )
    ocorrencia_id: Mapped[int] = mapped_column(
        ForeignKey("ocorrencias_vaga.id", ondelete="CASCADE")
    )
    horas: Mapped[Decimal] = mapped_column(Numeric(7, 2))
    validada_por: Mapped[int | None] = mapped_column(
        ForeignKey("usuarios.id", ondelete="SET NULL")
    )
    validada_em: Mapped[datetime] = mapped_column(UTCDateTime())
    observacao: Mapped[str | None] = mapped_column(String(500))
