from datetime import datetime

from sqlalchemy import ForeignKey, Index, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.core.datetime import UTCDateTime


class Notificacao(Base):
    """Aviso interno exibido ao destinatário na área autenticada."""

    __tablename__ = "notificacoes"
    __table_args__ = (
        Index("ix_notificacoes_destinatario_lida", "destinatario_id", "lida_em", "id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    destinatario_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="CASCADE")
    )
    tipo: Mapped[str] = mapped_column(String(40))
    titulo: Mapped[str] = mapped_column(String(200))
    mensagem: Mapped[str] = mapped_column(String(500))
    link: Mapped[str | None] = mapped_column(String(500))
    lida_em: Mapped[datetime | None] = mapped_column(UTCDateTime())
    criado_em: Mapped[datetime] = mapped_column(
        UTCDateTime(), server_default=func.now()
    )

    @property
    def lida(self) -> bool:
        return self.lida_em is not None
