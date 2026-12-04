import re
from datetime import UTC, datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    HttpUrl,
    TypeAdapter,
    field_validator,
    model_validator,
)

from app.usuarios.enums import Perfil, TipoOrganizacao
from app.localizacao.schemas import Localizacao, LocalizacaoPublica
from app.usuarios.validacoes import PADRAO_TELEFONE, SenhaCadastro, validar_cpf
from app.usuarios.validacoes import normalizar_telefone as normalizar_numero_telefone
from app.causas.schemas import CausaCatalogo, IdCausa


class UsuarioPublico(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nome: str
    email: EmailStr
    perfil: Perfil
    tipo: TipoOrganizacao | None = None


class UsuarioSessao(UsuarioPublico):
    # Conta suspensa pela moderação: a interface mostra só a tela de suspensão.
    suspensa: bool = False


class UsuarioCredenciais(UsuarioSessao):
    senha_hash: str
    versao_sessao: int
    ativo: bool


class AtualizarOrganizacaoRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    nome: str = Field(min_length=3, max_length=150)
    email: EmailStr = Field(max_length=254)
    razao_social: str | None = Field(default=None, min_length=3, max_length=200)
    cnpj: str | None = None
    area_atuacao: str = Field(min_length=3, max_length=150)
    endereco: str = Field(min_length=5, max_length=500)
    localizacao: Localizacao | None = None
    responsavel: str = Field(min_length=3, max_length=150)
    descricao: str = Field(default="", max_length=5000)
    telefone: str = Field(pattern=PADRAO_TELEFONE)

    @field_validator(
        "nome",
        "email",
        "razao_social",
        "area_atuacao",
        "endereco",
        "responsavel",
        "descricao",
        mode="before",
    )
    @classmethod
    def limpar_textos(cls, valor: object) -> object:
        return valor.strip() if isinstance(valor, str) else valor

    @field_validator("email")
    @classmethod
    def normalizar_email(cls, valor: str) -> str:
        return valor.lower() if isinstance(valor, str) else valor

    @field_validator("telefone", mode="before")
    @classmethod
    def normalizar_telefone(cls, valor: object) -> object:
        return normalizar_numero_telefone(valor)

    @field_validator("cnpj")
    @classmethod
    def validar_cnpj(cls, valor: str | None) -> str | None:
        if valor is None:
            return None
        if not valor.isascii():
            raise ValueError("CNPJ inválido.")
        valor = valor.strip().upper().translate(str.maketrans("", "", "./-"))
        if not re.fullmatch(r"[A-Z0-9]{12}[0-9]{2}", valor) or len(set(valor)) == 1:
            raise ValueError("CNPJ inválido.")
        base = valor[:12]
        pesos_dos_digitos = (
            (5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2),
            (6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2),
        )
        for pesos in pesos_dos_digitos:
            soma = sum(
                (ord(caractere) - 48) * peso
                for caractere, peso in zip(base, pesos, strict=True)
            )
            resto = soma % 11
            base += str(0 if resto < 2 else 11 - resto)
        if valor != base:
            raise ValueError("CNPJ inválido.")
        return valor


class DadosPublicosOrganizacao(BaseModel):
    causa_ids: list[IdCausa] = Field(default_factory=list, max_length=20)
    logo_url: str | None = Field(default=None, max_length=500)
    capa_url: str | None = Field(default=None, max_length=500)
    galeria: list[str] = Field(default_factory=list, max_length=8)
    site: str | None = Field(default=None, max_length=2000)
    instagram: str | None = Field(default=None, max_length=2000)
    email_publico: EmailStr | None = None
    telefone_publico: str | None = Field(default=None, pattern=PADRAO_TELEFONE)

    @field_validator("site", "instagram", mode="before")
    @classmethod
    def validar_link_publico(cls, valor, info):
        if valor is None or valor == "":
            return None
        url = TypeAdapter(HttpUrl).validate_python(valor)
        if url.scheme != "https" or url.username or url.password:
            raise ValueError("Use um endereço HTTPS sem credenciais.")
        if info.field_name == "instagram" and url.host not in {
            "instagram.com",
            "www.instagram.com",
        }:
            raise ValueError("Use o endereço do perfil no Instagram.")
        return str(url)

    @field_validator("telefone_publico", mode="before")
    @classmethod
    def normalizar_contato_publico(cls, valor):
        return normalizar_numero_telefone(valor) if valor else None

    @field_validator("logo_url", "capa_url", "galeria")
    @classmethod
    def validar_imagens_publicas(cls, valor):
        urls = valor if isinstance(valor, list) else [valor] if valor else []
        if len(urls) != len(set(urls)) or any(
            not re.fullmatch(r"/api/v1/midia/[a-f0-9]{32}\.webp", url) for url in urls
        ):
            raise ValueError("Selecione imagens distintas enviadas pela sua conta.")
        return valor


class CadastroOrganizacaoRequest(AtualizarOrganizacaoRequest, DadosPublicosOrganizacao):
    razao_social: str = Field(min_length=3, max_length=200)
    cnpj: str = Field(...)
    senha: SenhaCadastro
    consentimento_termos: bool = Field(strict=True)

    @field_validator("consentimento_termos")
    @classmethod
    def exigir_consentimento(cls, valor: bool) -> bool:
        if not valor:
            raise ValueError("É necessário aceitar os termos.")
        return valor


class CadastroProjetoSocialRequest(CadastroOrganizacaoRequest):
    razao_social: None = None
    cnpj: None = None
    cpf_responsavel: str

    @field_validator("cpf_responsavel")
    @classmethod
    def cpf_valido(cls, valor: str) -> str:
        return validar_cpf(valor)


class EdicaoOrganizacaoRequest(AtualizarOrganizacaoRequest, DadosPublicosOrganizacao):
    nome: str | None = Field(default=None, min_length=3, max_length=150)
    email: EmailStr | None = Field(default=None, max_length=254)
    area_atuacao: str | None = Field(default=None, min_length=3, max_length=150)
    endereco: str | None = Field(default=None, min_length=5, max_length=500)
    responsavel: str | None = Field(default=None, min_length=3, max_length=150)
    descricao: str | None = Field(default=None, max_length=5000)
    telefone: str | None = Field(default=None, pattern=PADRAO_TELEFONE)

    @model_validator(mode="after")
    def preservar_campos_obrigatorios(self):
        obrigatorios = {
            "nome",
            "email",
            "area_atuacao",
            "endereco",
            "responsavel",
            "descricao",
            "telefone",
        }
        if any(
            getattr(self, campo) is None
            for campo in self.model_fields_set & obrigatorios
        ):
            raise ValueError("Os campos obrigatórios não podem ser nulos.")
        return self


class OrganizacaoPublica(UsuarioPublico):
    """Resposta da conta autenticada; não usar na consulta pública institucional."""

    razao_social: str | None = None
    cnpj: str | None = None
    cpf_responsavel: str | None = None
    area_atuacao: str | None = None
    endereco: str | None = None
    localizacao: LocalizacaoPublica | None = None
    responsavel: str | None = None
    descricao: str | None = None
    telefone: str | None = None
    homologada: bool
    causa_ids: list[int] = Field(default_factory=list)
    causas: list[CausaCatalogo] = Field(default_factory=list)
    logo_url: str | None = None
    capa_url: str | None = None
    galeria: list[str] = Field(default_factory=list)
    site: str | None = None
    instagram: str | None = None
    email_publico: str | None = None
    telefone_publico: str | None = None
    criado_em: datetime | None = None
    homologada_em: datetime | None = None
    origem_homologacao: str | None = None

    @field_validator("causa_ids", "galeria", mode="before")
    @classmethod
    def listas_legadas(cls, valor):
        return valor or []

    @field_validator("criado_em", "homologada_em", mode="after")
    @classmethod
    def datas_em_utc(cls, valor):
        return valor.replace(tzinfo=UTC) if valor and valor.tzinfo is None else valor


class PerfilPublicoOrganizacao(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nome: str
    tipo: TipoOrganizacao
    descricao: str | None = None
    area_atuacao: str | None = None
    causa_ids: list[int] = Field(default_factory=list)
    causas: list[CausaCatalogo] = Field(default_factory=list)
    cidade: str | None = None
    estado: str | None = None
    logo_url: str | None = None
    capa_url: str | None = None
    galeria: list[str] = Field(default_factory=list)
    site: str | None = None
    instagram: str | None = None
    email_publico: str | None = None
    telefone_publico: str | None = None
    criado_em: datetime
    homologada: bool
    homologada_em: datetime | None = None
    origem_homologacao: str | None = None

    @field_validator("causa_ids", "galeria", mode="before")
    @classmethod
    def listas_legadas(cls, valor):
        return valor or []

    @field_validator("criado_em", "homologada_em", mode="after")
    @classmethod
    def datas_em_utc(cls, valor):
        return valor.replace(tzinfo=UTC) if valor and valor.tzinfo is None else valor
