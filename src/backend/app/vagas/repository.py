import unicodedata
from typing import Any
from datetime import UTC, datetime

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session, lazyload
from sqlalchemy.orm.attributes import set_committed_value

from app.candidaturas.enums import STATUS_ATIVOS
from app.candidaturas.enums import StatusCandidatura
from app.candidaturas.models import Candidatura
from app.indicadores.models import ParticipacaoValidada
from app.usuarios.catalogos import Causa
from app.usuarios.models import Organizacao
from app.vagas.enums import StatusVaga
from app.vagas.models import OcorrenciaVaga, Vaga


class VagaRepository:
    def __init__(self, session: Session):
        self.session = session

    def buscar_organizacao(self, usuario_id: int) -> Organizacao | None:
        return self.session.get(Organizacao, usuario_id)

    def contar_aceitas(self, vaga_id: int, *, bloquear=False) -> int:
        consulta = select(Candidatura.id).where(
            Candidatura.vaga_id == vaga_id,
            Candidatura.status == StatusCandidatura.ACEITA,
        )
        if bloquear:
            consulta = consulta.with_for_update()
        return len(list(self.session.scalars(consulta)))

    def tem_participacoes_validadas(self, vaga_id: int) -> bool:
        return (
            self.session.scalar(
                select(ParticipacaoValidada.id)
                .join(
                    Candidatura, Candidatura.id == ParticipacaoValidada.candidatura_id
                )
                .where(Candidatura.vaga_id == vaga_id)
                .limit(1)
            )
            is not None
        )

    def adicionar(self, vaga: Vaga) -> None:
        self.session.add(vaga)
        self.session.flush()

    def listar_publicas(
        self,
        pagina: int,
        por_pagina: int,
        causa=None,
        modalidade=None,
        periodo=None,
        causa_id=None,
    ):
        filtros = [
            Vaga.status == StatusVaga.ABERTA,
            Organizacao.ativo.is_(True),
            Organizacao.homologada.is_(True),
        ]
        if causa_id is not None:
            filtros.append(Vaga.causa_id == causa_id)
        elif causa:
            normalizado = unicodedata.normalize("NFKC", causa.strip()).casefold()
            filtros.append(
                Vaga.causa_id.in_(
                    select(Causa.id).where(Causa.nome_normalizado == normalizado)
                )
            )
        if modalidade:
            filtros.append(Vaga.modalidade == modalidade)
        if periodo:
            filtros.append(Vaga.periodo == periodo)
        total = self.session.scalar(
            select(func.count(Vaga.id)).join(Vaga.organizacao).where(*filtros)
        )
        vagas = self.session.scalars(
            select(Vaga)
            .join(Vaga.organizacao)
            .where(*filtros)
            .order_by(Vaga.id.desc())
            .offset((pagina - 1) * por_pagina)
            .limit(por_pagina)
        ).all()
        return vagas, total

    def buscar_publica(self, vaga_id: int) -> Vaga | None:
        return self.session.scalar(
            select(Vaga)
            .join(Vaga.organizacao)
            .where(
                Vaga.id == vaga_id,
                Vaga.status == StatusVaga.ABERTA,
                Organizacao.ativo.is_(True),
                Organizacao.homologada.is_(True),
            )
        )

    def buscar_vaga_do_titular(self, vaga_id: int, organizacao_id: int) -> Vaga | None:
        return self.session.scalar(
            select(Vaga)
            .options(lazyload("*"))
            .where(Vaga.id == vaga_id, Vaga.organizacao_id == organizacao_id)
        )

    def reservar_edicao_rascunho(self, vaga: Vaga, versao: int) -> bool:
        alteracao = self.session.execute(
            update(Vaga)
            .where(
                Vaga.id == vaga.id,
                Vaga.organizacao_id == vaga.organizacao_id,
                Vaga.status == StatusVaga.RASCUNHO,
                Vaga.versao == versao,
            )
            .values(versao=versao + 1)
            .execution_options(synchronize_session=False)
        )
        if alteracao.rowcount != 1:
            return False

        self.session.refresh(vaga, attribute_names=["versao", "atualizado_em"])
        return True

    def listar_vagas_por_organizacao(
        self,
        organizacao_id: int,
        pagina: int = 1,
        tamanho_pagina: int = 10,
        estado: StatusVaga | None = None,
    ) -> tuple[list[dict[str, Any]], int]:
        filtros = [Vaga.organizacao_id == organizacao_id]
        if estado is None:
            filtros.append(Vaga.status != StatusVaga.RASCUNHO)
        else:
            filtros.append(Vaga.status == estado)
        total_itens = self.session.execute(
            select(func.count(Vaga.id)).where(*filtros)
        ).scalar_one()

        candidaturas = (
            select(func.count(Candidatura.id))
            .where(Candidatura.vaga_id == Vaga.id)
            .scalar_subquery()
        )
        consulta = select(
            Vaga.id,
            Vaga.titulo,
            Vaga.descricao,
            Vaga.status.label("estado_vaga"),
            Vaga.local,
            Vaga.cidade,
            Vaga.estado.label("estado_uf"),
            Vaga.criado_em.label("data_criacao"),
            Vaga.atualizado_em,
            Vaga.rascunho,
            candidaturas.label("total_candidaturas"),
            Vaga.numero_vagas.label("capacidade_total"),
            Vaga.vagas_ocupadas,
            Vaga.fotos,
            select(func.min(OcorrenciaVaga.inicio))
            .where(
                OcorrenciaVaga.vaga_id == Vaga.id,
                OcorrenciaVaga.fim > datetime.now(UTC),
            )
            .scalar_subquery()
            .label("proximo_encontro"),
        ).where(*filtros)
        linhas = (
            self.session.execute(
                consulta.order_by(Vaga.atualizado_em.desc(), Vaga.id.desc())
                .limit(tamanho_pagina)
                .offset((pagina - 1) * tamanho_pagina)
            )
            .mappings()
            .all()
        )
        itens = []
        for linha in linhas:
            item = dict(linha)
            item["vagas_restantes"] = (
                max(0, item["capacidade_total"] - item["vagas_ocupadas"])
                if item["capacidade_total"] is not None
                else None
            )
            item["foto_capa"] = item["fotos"][0] if item["fotos"] else None
            itens.append(item)
        return itens, total_itens

    def confirmar(self) -> None:
        self.session.commit()

    def desfazer(self) -> None:
        self.session.rollback()

    def buscar_por_id(self, vaga_id: int, *, bloquear: bool = False) -> Vaga | None:
        consulta = select(Vaga).where(Vaga.id == vaga_id)
        if bloquear:
            consulta = (
                consulta.options(lazyload("*"))
                .with_for_update()
                .execution_options(populate_existing=True)
            )
        return self.session.scalar(consulta)

    def carregar_ocorrencias_para_edicao(self, vaga: Vaga) -> None:
        consulta = (
            select(OcorrenciaVaga)
            .where(OcorrenciaVaga.vaga_id == vaga.id)
            .order_by(OcorrenciaVaga.inicio)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        set_committed_value(vaga, "ocorrencias", list(self.session.scalars(consulta)))

    def tem_candidaturas_ativas(self, vaga_id: int, *, bloquear: bool = False) -> bool:
        consulta = (
            select(Candidatura.id)
            .where(
                Candidatura.vaga_id == vaga_id,
                Candidatura.status.in_(STATUS_ATIVOS),
            )
            .limit(1)
        )
        if bloquear:
            consulta = consulta.with_for_update()
        return self.session.scalar(consulta) is not None
