from datetime import datetime

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.core.datetime import UTCDateTime
from app.localizacao.models import LocalizacaoMixin, restricao_coordenadas
from app.usuarios.enums import Perfil, TipoOrganizacao


class Usuario(Base):
    __tablename__ = "usuarios"
    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(150))
    email: Mapped[str] = mapped_column(String(254), unique=True)
    senha_hash: Mapped[str] = mapped_column(String(255))
    versao_sessao: Mapped[int] = mapped_column(default=0, server_default="0")
    perfil: Mapped[Perfil] = mapped_column(Enum(Perfil, name="perfil_usuario"))
    ativo: Mapped[bool] = mapped_column(Boolean, default=True, server_default="1")
    criado_em: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    atualizado_em: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )
    __mapper_args__ = {
        "polymorphic_on": perfil,
        "polymorphic_identity": Perfil.ADMINISTRADOR,
    }

    @property
    def suspensa(self) -> bool:
        """Conta desativada por uma medida de moderação ainda vigente."""
        anterior = getattr(self, "ativo_antes_moderacao", None)
        return not self.ativo and anterior is not None


class Voluntario(LocalizacaoMixin, Usuario):
    __tablename__ = "voluntarios"
    __table_args__ = (
        UniqueConstraint("identificacao", name="uq_voluntarios_identificacao"),
        restricao_coordenadas("voluntarios"),
    )
    id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="CASCADE"), primary_key=True
    )
    identificacao: Mapped[str | None] = mapped_column(String(20))
    consentimento_termos: Mapped[bool] = mapped_column(Boolean, server_default="0")
    telefone: Mapped[str | None] = mapped_column(String(20))
    cidade: Mapped[str | None] = mapped_column(String(100))
    estado: Mapped[str | None] = mapped_column(String(2))
    biografia: Mapped[str | None] = mapped_column(String(500))
    causas: Mapped[list[str] | None] = mapped_column(JSON)
    causa_ids: Mapped[list[int] | None] = mapped_column(JSON)
    disponibilidades: Mapped[list[str] | None] = mapped_column(JSON)
    disponibilidade_semanal: Mapped[list[dict[str, str]] | None] = mapped_column(JSON)
    carga_horaria_semanal: Mapped[int | None]
    foto_url: Mapped[str | None] = mapped_column(String(500))
    ativo_antes_moderacao: Mapped[bool | None] = mapped_column(Boolean)
    __mapper_args__ = {"polymorphic_identity": Perfil.VOLUNTARIO}


class Organizacao(LocalizacaoMixin, Usuario):
    __tablename__ = "organizacoes"
    __table_args__ = (
        UniqueConstraint("cnpj", name="uq_organizacoes_cnpj"),
        UniqueConstraint("cpf_responsavel", name="uq_organizacoes_cpf_responsavel"),
        restricao_coordenadas("organizacoes"),
    )

    id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="CASCADE"), primary_key=True
    )
    tipo: Mapped[TipoOrganizacao] = mapped_column(
        Enum(TipoOrganizacao, name="tipo_organizacao"),
        default=TipoOrganizacao.ONG,
        server_default="ONG",
    )

    razao_social: Mapped[str | None] = mapped_column(String(200))
    cnpj: Mapped[str | None] = mapped_column(String(14))
    cpf_responsavel: Mapped[str | None] = mapped_column(String(11))
    area_atuacao: Mapped[str | None] = mapped_column(String(150))
    endereco: Mapped[str | None] = mapped_column(String(500))
    responsavel: Mapped[str | None] = mapped_column(String(150))
    descricao: Mapped[str | None] = mapped_column(Text)
    telefone: Mapped[str | None] = mapped_column(String(15))
    causa_ids: Mapped[list[int] | None] = mapped_column(JSON)
    logo_url: Mapped[str | None] = mapped_column(String(500))
    capa_url: Mapped[str | None] = mapped_column(String(500))
    galeria: Mapped[list[str] | None] = mapped_column(JSON)
    site: Mapped[str | None] = mapped_column(String(2000))
    instagram: Mapped[str | None] = mapped_column(String(2000))
    email_publico: Mapped[str | None] = mapped_column(String(254))
    telefone_publico: Mapped[str | None] = mapped_column(String(20))
    homologada_em: Mapped[datetime | None] = mapped_column(UTCDateTime())
    origem_homologacao: Mapped[str | None] = mapped_column(String(20))

    consentimento_termos: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="0"
    )
    homologada: Mapped[bool] = mapped_column(Boolean, default=True, server_default="1")
    ativo_antes_moderacao: Mapped[bool | None] = mapped_column(Boolean)

    __mapper_args__ = {"polymorphic_identity": Perfil.ORGANIZACAO}
