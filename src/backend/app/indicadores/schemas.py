from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.vagas.schemas import VagaPublica


class PeriodoIndicadores(BaseModel):
    model_config = ConfigDict(extra="forbid")
    inicio: date | None = Field(
        default=None, ge=date(1970, 1, 1), le=date(2100, 12, 30)
    )
    fim: date | None = Field(default=None, ge=date(1970, 1, 1), le=date(2100, 12, 30))

    @model_validator(mode="after")
    def intervalo_coerente(self):
        if self.inicio and self.fim and self.inicio > self.fim:
            raise ValueError("O início não pode ser posterior ao fim.")
        return self


class IndicadoresPublicos(BaseModel):
    gerado_em: datetime
    fuso: Literal["America/Sao_Paulo"] = "America/Sao_Paulo"
    periodo: PeriodoIndicadores
    vagas_abertas: int
    contagens_por_causa: dict[str, int]
    organizacoes_verificadas: int
    voluntarios_ativos: int | None
    encontros_previstos: int
    horas_ofertadas: Decimal
    horas_aceitas: Decimal
    horas_validadas: Decimal
    atividades_validadas: int


class IndicadoresPrivados(BaseModel):
    gerado_em: datetime
    fuso: Literal["America/Sao_Paulo"] = "America/Sao_Paulo"
    periodo: PeriodoIndicadores
    criado_em: datetime
    homologada_em: datetime | None = None
    origem_homologacao: str | None = None
    vagas_por_situacao: dict[str, int]
    candidaturas_por_situacao: dict[str, int]
    voluntarios_aceitos: int
    horas_previstas: Decimal
    horas_aceitas: Decimal
    horas_validadas: Decimal
    atividades_validadas: int
    organizacoes_com_participacao: int
    horas_por_mes: dict[str, Decimal]
    pendentes_ha_mais_de_tres_dias: int
    proxima_atividade: dict | None = None
    proximos_encontros: list[dict] = Field(default_factory=list)


class Recomendacao(BaseModel):
    vaga: VagaPublica
    criterios: list[Literal["CAUSA", "DIAS_E_TURNOS"]]


class ListaRecomendacoes(BaseModel):
    itens: list[Recomendacao]
    origem: str = (
        "Causas e combinações de dia/turno salvas no perfil. "
        "Sem percentual de compatibilidade."
    )
