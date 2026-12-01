"""Busca pública; preferências e agenda são filtros privados independentes."""

import math
import unicodedata
from collections import Counter
from datetime import UTC, date, datetime, time, timedelta, timezone
from decimal import Decimal
from typing import Literal

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import select

from app.candidaturas.repository import CandidaturaRepository
from app.causas.repository import CausaRepository
from app.causas.service import CatalogoService
from app.usuarios.disponibilidade import DIAS, ler_disponibilidade_legada
from app.usuarios.models import Organizacao, Voluntario
from app.vagas.enums import Modalidade, Periodo, StatusVaga
from app.vagas.models import Vaga
from app.vagas.schemas import ListaVagasResponse, VagaPublica

BRASILIA = timezone(timedelta(hours=-3))


class FiltrosBusca(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    pagina: int = Field(default=1, ge=1)
    por_pagina: int = Field(default=20, ge=1, le=100)
    causa: str | None = Field(default=None, min_length=1, max_length=100)
    causa_id: int | None = Field(default=None, gt=0)
    causa_ids: list[int] = Field(default_factory=list, max_length=20)
    modalidade: Modalidade | None = None
    periodo: Periodo | None = None
    q: str | None = Field(default=None, max_length=200)
    local: str | None = Field(default=None, max_length=150)
    carga_min: Decimal | None = Field(default=None, gt=0, le=99999.99)
    carga_max: Decimal | None = Field(default=None, gt=0, le=99999.99)
    data_inicio: date | None = None
    data_fim: date | None = None
    fim_de_semana: bool = False
    latitude: float | None = Field(default=None, ge=-90, le=90, allow_inf_nan=False)
    longitude: float | None = Field(default=None, ge=-180, le=180, allow_inf_nan=False)
    raio_km: float | None = Field(default=None, gt=0, le=1000, allow_inf_nan=False)
    ordem: Literal["recentes", "proximas", "data"] = "recentes"
    agenda_livre: bool = False
    usar_preferencias: bool = False

    @model_validator(mode="after")
    def limites_coerentes(self):
        if any(id <= 0 for id in self.causa_ids):
            raise ValueError("Selecione causas válidas.")
        if self.carga_min and self.carga_max and self.carga_min > self.carga_max:
            raise ValueError("A carga mínima não pode superar a máxima.")
        if self.data_inicio and self.data_fim and self.data_inicio > self.data_fim:
            raise ValueError("A data inicial não pode superar a final.")
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("Informe latitude e longitude juntas.")
        if (self.raio_km or self.ordem == "proximas") and self.latitude is None:
            raise ValueError("Informe sua localização para usar raio ou proximidade.")
        return self


def texto_busca(valor):
    return "".join(
        c
        for c in unicodedata.normalize("NFKD", valor or "").casefold()
        if not unicodedata.combining(c)
    )


def distancia_km(lat_a, lon_a, lat_b, lon_b):
    if lat_b is None or lon_b is None:
        return None
    lat_a, lon_a, lat_b, lon_b = map(
        math.radians, (float(lat_a), float(lon_a), float(lat_b), float(lon_b))
    )
    a = (
        math.sin((lat_b - lat_a) / 2) ** 2
        + math.cos(lat_a) * math.cos(lat_b) * math.sin((lon_b - lon_a) / 2) ** 2
    )
    return 6371.0088 * 2 * math.asin(math.sqrt(min(1, max(0, a))))


def cruza_fim_de_semana(encontro):
    inicio = encontro.inicio.astimezone(BRASILIA)
    fim = encontro.fim.astimezone(BRASILIA)
    dia = inicio.date()
    for _ in range(7):
        if datetime.combine(dia, time.min, BRASILIA) >= fim:
            break
        if dia.weekday() >= 5:
            return True
        dia += timedelta(days=1)
    return False


def cabe_nas_preferencias(encontro, faixas):
    cursor = encontro.inicio.astimezone(BRASILIA)
    fim = encontro.fim.astimezone(BRASILIA)
    while cursor < fim:
        if cursor.hour < 6:
            return False
        limite, turno = (
            (12, "MANHA")
            if cursor.hour < 12
            else (18, "TARDE")
            if cursor.hour < 18
            else (24, "NOITE")
        )
        if (DIAS[cursor.weekday()], turno) not in faixas:
            return False
        cursor = datetime.combine(cursor.date(), time.min, BRASILIA) + timedelta(
            hours=limite
        )
    return True


class BuscaVagas:
    def __init__(self, session):
        self.session = session

    def consultar(self, filtros: FiltrosBusca, voluntario_id=None):
        catalogo = CatalogoService(CausaRepository(self.session))
        ids = filtros.causa_ids or ([filtros.causa_id] if filtros.causa_id else [])
        if any(id not in catalogo.por_id for id in ids):
            raise HTTPException(422, "Causa não encontrada.")
        consulta = (
            select(Vaga)
            .join(Vaga.organizacao)
            .where(
                Vaga.status == StatusVaga.ABERTA,
                Organizacao.ativo.is_(True),
                Organizacao.homologada.is_(True),
            )
        )
        if ids:
            consulta = consulta.where(Vaga.causa_id.in_(ids))
        elif filtros.causa:
            causa = catalogo.por_nome.get(texto_busca(filtros.causa))
            # O catálogo mantém sua própria normalização para clientes antigos.
            if causa is None:
                causa = next(
                    (
                        c
                        for c in catalogo.por_id.values()
                        if texto_busca(c.nome) == texto_busca(filtros.causa)
                    ),
                    None,
                )
            if causa is None:
                return [], {}
            consulta = consulta.where(Vaga.causa_id == causa.id)
        for campo in ("modalidade", "periodo"):
            if getattr(filtros, campo):
                consulta = consulta.where(
                    getattr(Vaga, campo) == getattr(filtros, campo)
                )
        if filtros.carga_min is not None:
            consulta = consulta.where(Vaga.carga_horaria >= filtros.carga_min)
        if filtros.carga_max is not None:
            consulta = consulta.where(Vaga.carga_horaria <= filtros.carga_max)
        vagas = list(self.session.scalars(consulta).unique().all())
        if filtros.q:
            termos = texto_busca(filtros.q).split()
            vagas = [
                v
                for v in vagas
                if all(
                    termo
                    in texto_busca(
                        " ".join(
                            [
                                v.titulo,
                                v.descricao,
                                v.atividades,
                                v.organizacao.nome,
                                v.causa.nome,
                            ]
                        )
                    )
                    for termo in termos
                )
            ]
        if filtros.local:
            termos = texto_busca(filtros.local).split()
            vagas = [
                v
                for v in vagas
                if all(
                    termo
                    in texto_busca(
                        " ".join(
                            str(getattr(v, campo) or "")
                            for campo in (
                                "local",
                                "cidade",
                                "estado",
                                "bairro",
                                "regiao_administrativa",
                            )
                        )
                    )
                    for termo in termos
                )
            ]
        if filtros.data_inicio or filtros.data_fim:
            inicio = datetime.combine(
                filtros.data_inicio or date.min, time.min, BRASILIA
            )
            fim = datetime.combine(filtros.data_fim or date.max, time.max, BRASILIA)
            vagas = [
                v
                for v in vagas
                if any(o.inicio <= fim and o.fim > inicio for o in v.ocorrencias)
            ]
        if filtros.fim_de_semana:
            vagas = [
                v for v in vagas if any(cruza_fim_de_semana(o) for o in v.ocorrencias)
            ]
        distancias = {}
        if filtros.latitude is not None:
            distancias = {
                v.id: distancia_km(
                    filtros.latitude, filtros.longitude, v.latitude, v.longitude
                )
                for v in vagas
            }
            if filtros.raio_km:
                vagas = [
                    v
                    for v in vagas
                    if distancias[v.id] is not None
                    and distancias[v.id] <= filtros.raio_km
                ]
        if filtros.agenda_livre or filtros.usar_preferencias:
            if voluntario_id is None:
                raise HTTPException(
                    401, "Entre como voluntário para filtrar sua agenda."
                )
            if filtros.agenda_livre and vagas:
                encontros = [o for v in vagas for o in v.ocorrencias]
                eventos = (
                    CandidaturaRepository(self.session).listar_eventos(
                        voluntario_id,
                        min(o.inicio for o in encontros),
                        max(o.fim for o in encontros),
                    )
                    if encontros
                    else []
                )
                vagas = [
                    v
                    for v in vagas
                    if not any(
                        o.inicio < evento["fim"] and o.fim > evento["inicio"]
                        for o in v.ocorrencias
                        for evento in eventos
                    )
                ]
            if filtros.usar_preferencias:
                perfil = self.session.get(Voluntario, voluntario_id)
                faixas = perfil.disponibilidade_semanal
                if faixas is None:
                    faixas = ler_disponibilidade_legada(perfil.disponibilidades)
                pares = {(f["dia"], f["periodo"]) for f in faixas}
                vagas = [
                    v
                    for v in vagas
                    if v.ocorrencias
                    and all(cabe_nas_preferencias(o, pares) for o in v.ocorrencias)
                ]
        vagas.sort(
            key=lambda v: (v.criado_em or datetime.min.replace(tzinfo=UTC), v.id),
            reverse=True,
        )
        if filtros.ordem == "proximas":
            vagas.sort(
                key=lambda v: (
                    distancias[v.id] if distancias[v.id] is not None else math.inf
                )
            )
        elif filtros.ordem == "data":
            agora = datetime.now(UTC)
            vagas.sort(
                key=lambda v: min(
                    (o.inicio for o in v.ocorrencias if o.fim > agora),
                    default=datetime.max.replace(tzinfo=UTC),
                )
            )
        return vagas, distancias

    def listar(self, filtros, voluntario_id=None):
        vagas, distancias = self.consultar(filtros, voluntario_id)
        inicio = (filtros.pagina - 1) * filtros.por_pagina
        itens = [
            VagaPublica.model_validate(v).model_copy(
                update={
                    "distancia_km": round(distancias[v.id], 2)
                    if distancias.get(v.id) is not None
                    else None,
                }
            )
            for v in vagas[inicio : inicio + filtros.por_pagina]
        ]
        return ListaVagasResponse(
            itens=itens,
            total=len(vagas),
            pagina=filtros.pagina,
            por_pagina=filtros.por_pagina,
            contagens={
                "causas": {
                    str(id): total
                    for id, total in Counter(v.causa_id for v in vagas).items()
                },
                "modalidades": dict(Counter(v.modalidade.value for v in vagas)),
                "periodos": dict(Counter(v.periodo.value for v in vagas)),
            },
        )
