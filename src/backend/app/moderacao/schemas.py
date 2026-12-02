from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Texto = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=10, max_length=2000)
]
AcaoVaga = Literal[
    "ARQUIVAR",
    "SUSPENDER_VAGA",
    "REMOVER_VAGA",
    "BLOQUEAR_ORGANIZACAO",
    "SUSPENDER_ORGANIZACAO",
    "REMOVER_ORGANIZACAO",
]
AcaoVoluntario = Literal["ARQUIVAR", "SUSPENDER_VOLUNTARIO"]
Acao = Literal[AcaoVaga, AcaoVoluntario]
Motivo = Literal[
    "FRAUDE", "CONTEUDO_INADEQUADO", "INFORMACAO_INCORRETA", "RISCO_SEGURANCA", "OUTRO"
]


class DenunciaRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    motivo: Motivo
    descricao: Texto


class DecisaoRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    acao: AcaoVaga
    justificativa: Texto


class DecisaoVoluntarioRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    acao: AcaoVoluntario
    justificativa: Texto


class RecursoRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    justificativa: Texto


class AnaliseRecursoRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    resultado: Literal["DEFERIDO", "INDEFERIDO"]
    justificativa: Texto


class DenunciaPublica(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    motivo: Motivo
    descricao: str
    situacao: str
    criado_em: datetime


class DenunciaAdministrativa(DenunciaPublica):
    denunciante_id: int | None


class RecursoPublico(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    decisao_id: int
    justificativa: str
    situacao: str
    criado_em: datetime
    analisado_em: datetime | None
    resposta: str | None


class DecisaoPublica(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    vaga_id: int | None
    voluntario_id: int | None = None
    acao: Acao
    justificativa: str
    criado_em: datetime
    revogada_em: datetime | None
    motivo_revogacao: str | None
    administrador_id: int | None
    revogada_por: int | None
    recurso: RecursoPublico | None = None


class VagaDenunciada(BaseModel):
    vaga_id: int
    titulo: str | None
    organizacao_id: int
    organizacao_nome: str
    total_denuncias: int
    pendentes: int
    ultima_denuncia: datetime
    status: str


class ListaDenuncias(BaseModel):
    itens: list[VagaDenunciada]
    total: int
    pagina: int
    por_pagina: int


class DetalheDenuncias(BaseModel):
    vaga: VagaDenunciada
    denuncias: list[DenunciaAdministrativa]
    decisoes: list[DecisaoPublica]
    total: int
    pagina: int
    por_pagina: int


class VoluntarioDenunciado(BaseModel):
    voluntario_id: int
    nome: str
    ativo: bool
    total_denuncias: int
    pendentes: int
    ultima_denuncia: datetime


class ListaVoluntariosDenunciados(BaseModel):
    itens: list[VoluntarioDenunciado]
    total: int
    pagina: int
    por_pagina: int


class DetalheVoluntarioDenunciado(BaseModel):
    voluntario: VoluntarioDenunciado
    denuncias: list[DenunciaAdministrativa]
    decisoes: list[DecisaoPublica]
    total: int
    pagina: int
    por_pagina: int


class ListaDecisoes(BaseModel):
    itens: list[DecisaoPublica]
    total: int
    pagina: int
    por_pagina: int


class ListaRecursos(BaseModel):
    itens: list["RecursoAdministrativo"]
    total: int
    pagina: int
    por_pagina: int


class RecursoAdministrativo(RecursoPublico):
    vaga_id: int | None
    organizacao_id: int | None
    voluntario_id: int | None = None
    acao: Acao
    motivo_medida: str


class AcessoRecurso(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int = Field(default=900)
