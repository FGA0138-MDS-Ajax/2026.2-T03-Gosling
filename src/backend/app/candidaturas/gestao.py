"""Triagem e participação: as fontes dos estados e das horas nos indicadores."""

from datetime import UTC, datetime
from decimal import Decimal
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, lazyload

from app.candidaturas.enums import STATUS_ATIVOS, StatusCandidatura
from app.candidaturas.models import Candidatura
from app.candidaturas.repository import CandidaturaRepository
from app.core.database import get_db
from app.indicadores.models import ParticipacaoValidada
from app.moderacao.service import transacional
from app.notificacoes.service import registrar_notificacao
from app.usuarios.enums import Perfil
from app.usuarios.models import Organizacao, Voluntario
from app.usuarios.schemas import UsuarioPublico
from app.dependencies import require_perfil
from app.vagas.enums import StatusVaga
from app.vagas.models import OcorrenciaVaga, Vaga
from app.vagas.repository import VagaRepository
from app.vagas.schemas import OcorrenciaPublica, VagaPublica


class SituacaoRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    situacao: Literal["ACEITA", "RECUSADA"]


class ParticipacaoRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    ocorrencia_id: int = Field(gt=0, strict=True)
    horas: Decimal = Field(gt=0, max_digits=7, decimal_places=2)
    observacao: str | None = Field(default=None, max_length=500)


class ParticipacaoPublica(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    ocorrencia_id: int
    horas: Decimal
    validada_em: datetime
    validada_por: int | None
    observacao: str | None


class CandidaturaGestao(BaseModel):
    id: int
    situacao: StatusCandidatura
    criado_em: datetime
    voluntario: dict
    participacoes: list[ParticipacaoPublica]


class ListaGestao(BaseModel):
    itens: list[CandidaturaGestao]
    total: int
    pagina: int
    por_pagina: int
    encontros: list[OcorrenciaPublica]
    vagas_ocupadas: int
    capacidade_total: int


class MinhaCandidatura(BaseModel):
    id: int
    situacao: StatusCandidatura
    criado_em: datetime
    vaga: VagaPublica
    participacoes: list[ParticipacaoPublica]
    contato_organizacao: dict | None = None


class ListaMinhasCandidaturas(BaseModel):
    itens: list[MinhaCandidatura]
    total: int
    pagina: int
    por_pagina: int


class GestaoCandidaturasService:
    def __init__(self, session):
        self.session = session

    def participacoes(self, candidatura_id):
        return list(
            self.session.scalars(
                select(ParticipacaoValidada)
                .where(ParticipacaoValidada.candidatura_id == candidatura_id)
                .order_by(ParticipacaoValidada.id)
            )
        )

    def resposta(self, candidatura):
        pessoa = self.session.get(Voluntario, candidatura.voluntario_id)
        return dict(
            id=candidatura.id,
            situacao=candidatura.status,
            criado_em=candidatura.criado_em,
            voluntario=dict(id=pessoa.id, nome=pessoa.nome, foto_url=pessoa.foto_url),
            participacoes=self.participacoes(candidatura.id),
        )

    def listar(self, vaga_id, org_id, pagina, por_pagina):
        vaga = self.session.scalar(
            select(Vaga).where(Vaga.id == vaga_id, Vaga.organizacao_id == org_id)
        )
        if not vaga or vaga.status == StatusVaga.RASCUNHO:
            raise HTTPException(404, "Vaga não encontrada.")
        total = self.session.scalar(
            select(func.count(Candidatura.id)).where(Candidatura.vaga_id == vaga_id)
        )
        itens = self.session.scalars(
            select(Candidatura)
            .where(Candidatura.vaga_id == vaga_id)
            .order_by(Candidatura.id.desc())
            .offset((pagina - 1) * por_pagina)
            .limit(por_pagina)
        ).all()
        return dict(
            itens=[self.resposta(c) for c in itens],
            total=total,
            pagina=pagina,
            por_pagina=por_pagina,
            encontros=vaga.ocorrencias,
            vagas_ocupadas=vaga.vagas_ocupadas,
            capacidade_total=vaga.numero_vagas,
        )

    def minhas(self, vol_id, pagina, por_pagina, somente_validadas=False):
        filtro = Candidatura.voluntario_id == vol_id
        if somente_validadas:
            filtro = (
                filtro
                & select(ParticipacaoValidada.id)
                .where(ParticipacaoValidada.candidatura_id == Candidatura.id)
                .exists()
            )
        total = self.session.scalar(select(func.count(Candidatura.id)).where(filtro))
        itens = self.session.scalars(
            select(Candidatura)
            .where(filtro)
            .order_by(Candidatura.id.desc())
            .offset((pagina - 1) * por_pagina)
            .limit(por_pagina)
        ).all()
        return dict(
            itens=[
                dict(
                    id=c.id,
                    situacao=c.status,
                    criado_em=c.criado_em,
                    vaga=VagaPublica.model_validate(c.vaga),
                    participacoes=self.participacoes(c.id),
                    contato_organizacao=(
                        dict(
                            nome=c.vaga.organizacao.responsavel
                            or c.vaga.organizacao.nome,
                            email=c.vaga.organizacao.email,
                            telefone=c.vaga.organizacao.telefone,
                        )
                        if c.status == StatusCandidatura.ACEITA
                        and c.vaga.organizacao.ativo
                        and c.vaga.status != StatusVaga.SUSPENSA
                        else None
                    ),
                )
                for c in itens
            ],
            total=total,
            pagina=pagina,
            por_pagina=por_pagina,
        )

    def _bloquear(self, candidatura_id, titular, *, voluntario=False):
        consulta = (
            select(Candidatura.voluntario_id, Candidatura.vaga_id)
            .join(Vaga, Vaga.id == Candidatura.vaga_id)
            .where(Candidatura.id == candidatura_id)
        )
        consulta = (
            consulta.where(Candidatura.voluntario_id == titular)
            if voluntario
            else consulta.where(Vaga.organizacao_id == titular)
        )
        referencia = self.session.execute(consulta).first()
        if not referencia or (voluntario and referencia.voluntario_id != titular):
            raise HTTPException(404, "Candidatura não encontrada.")
        # Mesma ordem do envio: voluntário -> vaga -> candidatura.
        CandidaturaRepository(self.session).bloquear_voluntario(
            referencia.voluntario_id
        )
        vaga = self.session.scalar(
            select(Vaga)
            .options(lazyload("*"))
            .where(Vaga.id == referencia.vaga_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        if not vaga or (not voluntario and vaga.organizacao_id != titular):
            raise HTTPException(404, "Candidatura não encontrada.")
        if not voluntario:
            org = self.session.scalar(
                select(Organizacao)
                .where(Organizacao.id == titular)
                .with_for_update()
                .execution_options(populate_existing=True)
            )
            if not org.ativo:
                raise HTTPException(403, "O acesso da organização está suspenso.")
        candidatura = self.session.scalar(
            select(Candidatura)
            .where(Candidatura.id == candidatura_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        if not candidatura:
            raise HTTPException(404, "Candidatura não encontrada.")
        return candidatura, vaga

    @transacional
    def alterar(self, candidatura_id, org_id, situacao):
        candidatura, vaga = self._bloquear(candidatura_id, org_id)
        if vaga.status in (StatusVaga.SUSPENSA, StatusVaga.RASCUNHO):
            raise HTTPException(
                409, "A moderação ou o estado da vaga impede a triagem."
            )
        if candidatura.status.value == situacao:
            return self.resposta(candidatura)
        if candidatura.status not in STATUS_ATIVOS:
            raise HTTPException(409, "Esta candidatura já foi encerrada.")
        if self.participacoes(candidatura_id):
            raise HTTPException(
                409, "Esta candidatura já possui participação validada."
            )
        if (
            situacao == "ACEITA"
            and VagaRepository(self.session).contar_aceitas(vaga.id, bloquear=True)
            >= vaga.numero_vagas
        ):
            raise HTTPException(409, "Todas as vagas já estão ocupadas.")
        candidatura.status = StatusCandidatura(situacao)
        registrar_notificacao(
            self.session,
            destinatario_id=candidatura.voluntario_id,
            tipo="SITUACAO_CANDIDATURA",
            titulo="Sua candidatura foi analisada",
            mensagem=(
                f"Sua candidatura em {vaga.titulo} foi "
                f"{'aceita' if situacao == 'ACEITA' else 'recusada'}."
            ),
            link="/voluntario/candidaturas",
        )
        self.session.commit()
        return self.resposta(candidatura)

    @transacional
    def cancelar(self, candidatura_id, vol_id):
        candidatura, vaga = self._bloquear(candidatura_id, vol_id, voluntario=True)
        if candidatura.status == StatusCandidatura.CANCELADA:
            return {"situacao": "CANCELADA"}
        if candidatura.status not in STATUS_ATIVOS:
            raise HTTPException(409, "Esta candidatura já foi encerrada.")
        candidatura.status = StatusCandidatura.CANCELADA
        registrar_notificacao(
            self.session,
            destinatario_id=vaga.organizacao_id,
            tipo="CANDIDATURA_CANCELADA",
            titulo="Candidatura cancelada",
            mensagem=f"Uma candidatura em {vaga.titulo} foi cancelada pelo voluntário.",
            link=f"/organizacao/vagas/{vaga.id}/candidaturas",
        )
        self.session.commit()
        return {"situacao": "CANCELADA"}

    @transacional
    def validar_participacao(self, candidatura_id, org_id, dados):
        candidatura, vaga = self._bloquear(candidatura_id, org_id)
        if candidatura.status != StatusCandidatura.ACEITA:
            raise HTTPException(
                409, "Somente candidaturas aceitas podem ter participação validada."
            )
        if vaga.status in (StatusVaga.SUSPENSA, StatusVaga.RASCUNHO):
            raise HTTPException(409, "O estado da vaga impede validar participação.")
        encontro = self.session.get(OcorrenciaVaga, dados.ocorrencia_id)
        if not encontro or encontro.vaga_id != vaga.id:
            raise HTTPException(
                422, "O encontro não pertence à vaga desta candidatura."
            )
        agora = datetime.now(UTC)
        if encontro.fim > agora:
            raise HTTPException(
                409, "Aguarde o encerramento do encontro para validar a participação."
            )
        if dados.horas > Decimal(
            str((encontro.fim - encontro.inicio).total_seconds())
        ) / Decimal(3600):
            raise HTTPException(
                422, "As horas realizadas não podem exceder a duração do encontro."
            )
        participacao = ParticipacaoValidada(
            candidatura_id=candidatura_id,
            ocorrencia_id=encontro.id,
            horas=dados.horas,
            observacao=dados.observacao,
            validada_por=org_id,
            validada_em=agora,
        )
        self.session.add(participacao)
        registrar_notificacao(
            self.session,
            destinatario_id=candidatura.voluntario_id,
            tipo="PARTICIPACAO_VALIDADA",
            titulo="Participação validada",
            mensagem=(
                f"Sua organização validou {dados.horas} h "
                f"de participação em {vaga.titulo}."
            ),
            link="/voluntario/horas",
        )
        try:
            self.session.commit()
        except IntegrityError as error:
            raise HTTPException(
                409, "A participação neste encontro já foi validada."
            ) from error
        return participacao


router = APIRouter(tags=["Triagem e participação"])
Banco = Annotated[Session, Depends(get_db)]
Org = Annotated[UsuarioPublico, Depends(require_perfil(Perfil.ORGANIZACAO))]
Vol = Annotated[UsuarioPublico, Depends(require_perfil(Perfil.VOLUNTARIO))]
Pagina = Annotated[int, Query(ge=1)]
Tamanho = Annotated[int, Query(ge=1, le=100)]


@router.get("/vagas/{vaga_id}/candidaturas", response_model=ListaGestao)
def listar(
    vaga_id: int, db: Banco, usuario: Org, pagina: Pagina = 1, por_pagina: Tamanho = 20
):
    return GestaoCandidaturasService(db).listar(vaga_id, usuario.id, pagina, por_pagina)


@router.get("/voluntarios/me/candidaturas", response_model=ListaMinhasCandidaturas)
def minhas(
    db: Banco,
    usuario: Vol,
    pagina: Pagina = 1,
    por_pagina: Tamanho = 20,
    somente_validadas: bool = False,
):
    return GestaoCandidaturasService(db).minhas(
        usuario.id, pagina, por_pagina, somente_validadas
    )


@router.put("/candidaturas/{candidatura_id}/situacao", response_model=CandidaturaGestao)
def alterar(candidatura_id: int, dados: SituacaoRequest, db: Banco, usuario: Org):
    return GestaoCandidaturasService(db).alterar(
        candidatura_id, usuario.id, dados.situacao
    )


@router.post("/candidaturas/{candidatura_id}/cancelamento")
def cancelar(candidatura_id: int, db: Banco, usuario: Vol):
    return GestaoCandidaturasService(db).cancelar(candidatura_id, usuario.id)


@router.post(
    "/candidaturas/{candidatura_id}/participacoes",
    response_model=ParticipacaoPublica,
    status_code=201,
)
def validar(candidatura_id: int, dados: ParticipacaoRequest, db: Banco, usuario: Org):
    return GestaoCandidaturasService(db).validar_participacao(
        candidatura_id, usuario.id, dados
    )
