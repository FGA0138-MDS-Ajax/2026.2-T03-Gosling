from collections import Counter, defaultdict
from datetime import UTC, datetime, time, timedelta
from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy import func, select

from app.candidaturas.enums import STATUS_ATIVOS, StatusCandidatura
from app.candidaturas.models import Candidatura
from app.indicadores.models import ParticipacaoValidada
from app.usuarios.disponibilidade import ler_disponibilidade_legada
from app.usuarios.models import Organizacao, Voluntario
from app.vagas.busca import BRASILIA, BuscaVagas, FiltrosBusca, cabe_nas_preferencias
from app.vagas.enums import StatusVaga
from app.vagas.models import OcorrenciaVaga, Vaga
from app.vagas.schemas import VagaPublica

ZERO = Decimal("0.00")


def em_utc(valor):
    return valor.replace(tzinfo=UTC) if valor.tzinfo is None else valor.astimezone(UTC)


def limites(periodo):
    inicio = (
        datetime.combine(periodo.inicio, time.min, BRASILIA) if periodo.inicio else None
    )
    fim = (
        datetime.combine(periodo.fim + timedelta(days=1), time.min, BRASILIA)
        if periodo.fim
        else None
    )
    return inicio, fim


def no_periodo(encontro, periodo):
    inicio, fim = limites(periodo)
    return (inicio is None or encontro.fim > inicio) and (
        fim is None or encontro.inicio < fim
    )


def duracao(encontro, periodo):
    inicio, fim = limites(periodo)
    inicio = max(encontro.inicio, inicio) if inicio else encontro.inicio
    fim = min(encontro.fim, fim) if fim else encontro.fim
    return max(ZERO, Decimal(str((fim - inicio).total_seconds())) / Decimal(3600))


class IndicadoresService:
    def __init__(self, session):
        self.session = session

    def _participacoes(self, periodo, *, org_id=None, vol_id=None):
        consulta = (
            select(
                ParticipacaoValidada,
                Candidatura.vaga_id,
                Vaga.organizacao_id,
                OcorrenciaVaga.fim,
            )
            .join(Candidatura, Candidatura.id == ParticipacaoValidada.candidatura_id)
            .join(Vaga, Vaga.id == Candidatura.vaga_id)
            .join(
                OcorrenciaVaga, OcorrenciaVaga.id == ParticipacaoValidada.ocorrencia_id
            )
        )
        if org_id is not None:
            consulta = consulta.where(Vaga.organizacao_id == org_id)
        if vol_id is not None:
            consulta = consulta.where(Candidatura.voluntario_id == vol_id)
        inicio, fim = limites(periodo)
        if inicio:
            consulta = consulta.where(OcorrenciaVaga.fim >= inicio)
        if fim:
            consulta = consulta.where(OcorrenciaVaga.fim < fim)
        return self.session.execute(consulta).all()

    def publicos(self, periodo, org_id=None):
        agora = datetime.now(UTC)
        consulta = (
            select(Vaga)
            .join(Vaga.organizacao)
            .where(
                Vaga.status == StatusVaga.ABERTA,
                Organizacao.ativo.is_(True),
                Organizacao.homologada.is_(True),
            )
        )
        if org_id is not None:
            org = self.session.get(Organizacao, org_id)
            if not org or not org.ativo or not org.homologada:
                raise HTTPException(404, "Organização não encontrada.")
            consulta = consulta.where(Vaga.organizacao_id == org_id)
        vagas = [
            v
            for v in self.session.scalars(consulta).unique()
            if any(no_periodo(o, periodo) for o in v.ocorrencias)
        ]
        proximos = [
            o
            for v in vagas
            for o in v.ocorrencias
            if o.fim > agora and no_periodo(o, periodo)
        ]
        aceitas = Counter(
            dict(
                self.session.execute(
                    select(Candidatura.vaga_id, func.count())
                    .where(Candidatura.status == StatusCandidatura.ACEITA)
                    .group_by(Candidatura.vaga_id)
                ).all()
            )
        )
        realizadas = self._participacoes(periodo, org_id=org_id)
        return dict(
            gerado_em=agora,
            periodo=periodo,
            vagas_abertas=len(vagas),
            contagens_por_causa=dict(Counter(str(v.causa_id) for v in vagas)),
            organizacoes_verificadas=self.session.scalar(
                select(func.count(Organizacao.id)).where(
                    Organizacao.ativo.is_(True),
                    Organizacao.homologada.is_(True),
                    *([Organizacao.id == org_id] if org_id else []),
                )
            ),
            voluntarios_ativos=self.session.scalar(
                select(func.count(Voluntario.id)).where(Voluntario.ativo.is_(True))
            )
            if org_id is None
            else None,
            encontros_previstos=len(proximos),
            horas_ofertadas=sum((duracao(o, periodo) for o in proximos), ZERO).quantize(
                Decimal("0.01")
            ),
            horas_aceitas=sum(
                (
                    duracao(o, periodo) * aceitas[v.id]
                    for v in vagas
                    for o in v.ocorrencias
                    if no_periodo(o, periodo)
                ),
                ZERO,
            ).quantize(Decimal("0.01")),
            horas_validadas=sum((p.horas for p, *_ in realizadas), ZERO),
            atividades_validadas=len({v for _, v, _, _ in realizadas}),
        )

    def privados(self, usuario_id, perfil, periodo):
        agora = datetime.now(UTC)
        voluntario = perfil == "VOLUNTARIO"
        conta = self.session.get(Voluntario if voluntario else Organizacao, usuario_id)
        if not conta:
            raise HTTPException(404, "Conta não encontrada.")
        consulta = select(Vaga)
        if voluntario:
            consulta = consulta.join(Candidatura, Candidatura.vaga_id == Vaga.id).where(
                Candidatura.voluntario_id == usuario_id
            )
        else:
            consulta = consulta.where(Vaga.organizacao_id == usuario_id)
        todas = list(self.session.scalars(consulta).unique())
        vagas = {
            v.id: v
            for v in todas
            if not (periodo.inicio or periodo.fim)
            or any(no_periodo(o, periodo) for o in v.ocorrencias)
        }
        candidaturas_base = self.session.scalars(
            select(Candidatura).where(
                Candidatura.vaga_id.in_([v.id for v in todas]),
                *([Candidatura.voluntario_id == usuario_id] if voluntario else []),
            )
        ).all()
        candidaturas = [c for c in candidaturas_base if c.vaga_id in vagas]
        realizadas = self._participacoes(
            periodo,
            vol_id=usuario_id if voluntario else None,
            org_id=None if voluntario else usuario_id,
        )
        mensais = defaultdict(lambda: ZERO)
        for participacao, _, _, fim in realizadas:
            mensais[fim.astimezone(BRASILIA).strftime("%Y-%m")] += participacao.horas
        por_id = {v.id: v for v in todas}
        proximos = [
            (o, v, c)
            for c in candidaturas_base
            if c.status in STATUS_ATIVOS
            for v in [por_id[c.vaga_id]]
            for o in v.ocorrencias
            if o.fim > agora
        ]
        proximos.sort(key=lambda item: (item[0].inicio, item[1].id, item[2].id))
        encontros = {}
        for encontro, vaga, candidatura in proximos:
            item = encontros.setdefault(
                encontro.id,
                dict(
                    id=encontro.id,
                    vaga_id=vaga.id,
                    titulo=vaga.titulo,
                    inicio=encontro.inicio,
                    fim=encontro.fim,
                    aceitos=0,
                    pendentes=0,
                ),
            )
            item[
                "aceitos"
                if candidatura.status == StatusCandidatura.ACEITA
                else "pendentes"
            ] += 1
        proxima = None
        if voluntario and proximos:
            o, v, c = proximos[0]
            proxima = dict(
                vaga_id=v.id,
                titulo=v.titulo,
                status=c.status.value,
                inicio=o.inicio,
                fim=o.fim,
                local=v.local,
                foto=v.foto_capa,
                organizacao=dict(id=v.organizacao.id, nome=v.organizacao.nome),
            )
        return dict(
            gerado_em=agora,
            periodo=periodo,
            criado_em=em_utc(conta.criado_em),
            homologada_em=getattr(conta, "homologada_em", None),
            origem_homologacao=getattr(conta, "origem_homologacao", None),
            vagas_por_situacao=dict(Counter(v.status.value for v in vagas.values())),
            candidaturas_por_situacao=dict(
                Counter(c.status.value for c in candidaturas)
            ),
            voluntarios_aceitos=len(
                {
                    c.voluntario_id
                    for c in candidaturas
                    if c.status == StatusCandidatura.ACEITA
                }
            ),
            horas_previstas=sum(
                (
                    duracao(o, periodo)
                    for c in candidaturas
                    if c.status in STATUS_ATIVOS
                    for o in vagas[c.vaga_id].ocorrencias
                    if no_periodo(o, periodo)
                ),
                ZERO,
            ).quantize(Decimal("0.01")),
            horas_aceitas=sum(
                (
                    duracao(o, periodo)
                    for c in candidaturas
                    if c.status == StatusCandidatura.ACEITA
                    for o in vagas[c.vaga_id].ocorrencias
                    if no_periodo(o, periodo)
                ),
                ZERO,
            ).quantize(Decimal("0.01")),
            horas_validadas=sum((p.horas for p, *_ in realizadas), ZERO),
            atividades_validadas=len({v for _, v, _, _ in realizadas}),
            organizacoes_com_participacao=len({org for _, _, org, _ in realizadas}),
            horas_por_mes=dict(sorted(mensais.items())),
            pendentes_ha_mais_de_tres_dias=sum(
                c.status == StatusCandidatura.PENDENTE
                and em_utc(c.criado_em) < agora - timedelta(days=3)
                for c in candidaturas
            ),
            proxima_atividade=proxima,
            proximos_encontros=list(encontros.values())[:5],
        )

    def recomendar(self, usuario_id, limite):
        conta = self.session.get(Voluntario, usuario_id)
        faixas = (
            conta.disponibilidade_semanal
            if conta.disponibilidade_semanal is not None
            else ler_disponibilidade_legada(conta.disponibilidades)
        )
        pares = {(f["dia"], f["periodo"]) for f in faixas}
        vagas, _ = BuscaVagas(self.session).consultar(FiltrosBusca())
        agora = datetime.now(UTC)
        itens = []
        for vaga in vagas:
            futuros = [o for o in vaga.ocorrencias if o.fim > agora]
            if not futuros:
                continue
            criterios = []
            if vaga.causa_id in (conta.causa_ids or []):
                criterios.append("CAUSA")
            if pares and all(cabe_nas_preferencias(o, pares) for o in futuros):
                criterios.append("DIAS_E_TURNOS")
            itens.append(
                dict(vaga=VagaPublica.model_validate(vaga), criterios=criterios)
            )
        itens.sort(key=lambda item: (-len(item["criterios"]), -item["vaga"].id))
        return {"itens": itens[:limite]}
