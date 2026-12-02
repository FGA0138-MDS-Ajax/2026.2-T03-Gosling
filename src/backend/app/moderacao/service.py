from datetime import UTC, datetime
from functools import wraps

from fastapi import HTTPException
from jwt.exceptions import InvalidTokenError
from sqlalchemy import case, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import lazyload

from app.auth.service import DUMMY_HASH
from app.core.errors import NaoAutenticadoError
from app.core.security import create_access_token, decode_access_token, verify_password
from app.moderacao.models import DecisaoModeracao, Denuncia, RecursoModeracao
from app.moderacao.schemas import (
    DecisaoPublica,
    DenunciaAdministrativa,
    DenunciaPublica,
    RecursoPublico,
    RecursoAdministrativo,
)
from app.notificacoes.service import registrar_notificacao
from app.usuarios.enums import Perfil
from app.usuarios.models import Organizacao
from app.vagas.enums import StatusVaga
from app.vagas.models import Vaga
from app.vagas.repository import VagaRepository

ACOES_CONTA = ("BLOQUEAR_ORGANIZACAO", "SUSPENDER_ORGANIZACAO", "REMOVER_ORGANIZACAO")
ACOES_VAGA = ("SUSPENDER_VAGA", "REMOVER_VAGA")
ESCOPO_RECURSO = "RECURSO_MODERACAO"


def transacional(operacao):
    @wraps(operacao)
    def executar(self, *args, **kwargs):
        try:
            return operacao(self, *args, **kwargs)
        except Exception:
            self.session.rollback()
            raise

    return executar


class ModeracaoService:
    def __init__(self, session):
        self.session = session

    @transacional
    def denunciar(self, vaga_id, usuario_id, dados):
        vaga = VagaRepository(self.session).buscar_publica(vaga_id)
        if not vaga:
            raise HTTPException(404, "Vaga não encontrada.")
        if vaga.organizacao_id == usuario_id:
            raise HTTPException(403, "Você não pode denunciar sua própria vaga.")
        denuncia = Denuncia(
            vaga_id=vaga_id, denunciante_id=usuario_id, **dados.model_dump()
        )
        self.session.add(denuncia)
        try:
            self.session.commit()
        except IntegrityError as error:
            self.session.rollback()
            raise HTTPException(
                409,
                "Você já denunciou esta vaga. Ela será analisada pela administração.",
            ) from error
        return DenunciaPublica.model_validate(denuncia)

    def _resumo(self):
        return (
            select(
                Vaga.id.label("vaga_id"),
                Vaga.titulo,
                Vaga.organizacao_id,
                Organizacao.nome.label("organizacao_nome"),
                Vaga.status,
                func.count(Denuncia.id).label("total_denuncias"),
                func.sum(case((Denuncia.situacao == "PENDENTE", 1), else_=0)).label(
                    "pendentes"
                ),
                func.max(Denuncia.criado_em).label("ultima_denuncia"),
            )
            .join(Denuncia, Denuncia.vaga_id == Vaga.id)
            .join(Vaga.organizacao)
            .group_by(
                Vaga.id,
                Vaga.titulo,
                Vaga.organizacao_id,
                Organizacao.nome,
                Vaga.status,
            )
        )

    def listar(self, pagina, por_pagina, pendentes):
        consulta = self._resumo()
        if pendentes:
            consulta = consulta.having(
                func.sum(case((Denuncia.situacao == "PENDENTE", 1), else_=0)) > 0
            )
        total = self.session.scalar(
            select(func.count()).select_from(consulta.subquery())
        )
        itens = (
            self.session.execute(
                consulta.order_by(func.max(Denuncia.id).desc())
                .offset((pagina - 1) * por_pagina)
                .limit(por_pagina)
            )
            .mappings()
            .all()
        )
        return dict(itens=itens, total=total, pagina=pagina, por_pagina=por_pagina)

    def _decisao_publica(self, decisao):
        recurso = self.session.scalar(
            select(RecursoModeracao).where(RecursoModeracao.decisao_id == decisao.id)
        )
        return DecisaoPublica.model_validate(decisao).model_copy(
            update={
                "recurso": RecursoPublico.model_validate(recurso) if recurso else None,
            }
        )

    def detalhe(self, vaga_id, pagina, por_pagina):
        vaga = (
            self.session.execute(self._resumo().where(Vaga.id == vaga_id))
            .mappings()
            .first()
        )
        if not vaga:
            raise HTTPException(404, "Não há denúncias para esta vaga.")
        denuncias = self.session.scalars(
            select(Denuncia)
            .where(Denuncia.vaga_id == vaga_id)
            .order_by(Denuncia.id.desc())
            .offset((pagina - 1) * por_pagina)
            .limit(por_pagina)
        ).all()
        decisoes = self.session.scalars(
            select(DecisaoModeracao)
            .where(DecisaoModeracao.vaga_id == vaga_id)
            .order_by(DecisaoModeracao.id.desc())
        ).all()
        return dict(
            vaga=vaga,
            denuncias=[DenunciaAdministrativa.model_validate(d) for d in denuncias],
            decisoes=[self._decisao_publica(d) for d in decisoes],
            total=vaga["total_denuncias"],
            pagina=pagina,
            por_pagina=por_pagina,
        )

    def _bloquear_alvos(self, vaga_id):
        # Mesma ordem da publicação/candidatura: vaga antes da organização.
        vaga = self.session.scalar(
            select(Vaga)
            .options(lazyload("*"))
            .where(Vaga.id == vaga_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        if not vaga:
            raise HTTPException(404, "Vaga não encontrada.")
        org = self.session.scalar(
            select(Organizacao)
            .where(Organizacao.id == vaga.organizacao_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        return vaga, org

    @transacional
    def decidir(self, vaga_id, administrador_id, dados):
        vaga, org = self._bloquear_alvos(vaga_id)
        if not self.session.scalar(
            select(Denuncia.id).where(Denuncia.vaga_id == vaga_id).limit(1)
        ):
            raise HTTPException(404, "Não há denúncias para esta vaga.")
        # Leitura atual: outra medida pode ter sido confirmada durante a espera.
        if (
            self.session.scalar(
                select(DecisaoModeracao.id)
                .where(
                    DecisaoModeracao.vaga_id == vaga_id,
                    DecisaoModeracao.acao == dados.acao,
                    DecisaoModeracao.revogada_em.is_(None),
                )
                .limit(1)
                .with_for_update()
            )
            and dados.acao != "ARQUIVAR"
        ):
            raise HTTPException(409, "Esta medida já está em vigor.")
        if dados.acao in ACOES_VAGA:
            if vaga.status_antes_moderacao is None:
                vaga.status_antes_moderacao = vaga.status.value
            vaga.status = StatusVaga.SUSPENSA
            vaga.removida_moderacao = (
                vaga.removida_moderacao or dados.acao == "REMOVER_VAGA"
            )
            vaga.versao += 1
        if dados.acao in ACOES_CONTA:
            if org.ativo_antes_moderacao is None:
                org.ativo_antes_moderacao = org.ativo
            org.ativo = False
        decisao = DecisaoModeracao(
            vaga_id=vaga_id,
            organizacao_id=org.id,
            administrador_id=administrador_id,
            **dados.model_dump(),
        )
        self.session.add(decisao)
        self.session.execute(
            update(Denuncia)
            .where(Denuncia.vaga_id == vaga_id, Denuncia.situacao == "PENDENTE")
            .values(situacao="ARQUIVADA" if dados.acao == "ARQUIVAR" else "ANALISADA")
        )
        if dados.acao != "ARQUIVAR":
            registrar_notificacao(
                self.session,
                destinatario_id=org.id,
                tipo="MODERACAO",
                titulo="Decisão de moderação",
                mensagem=(
                    "Uma medida foi aplicada à sua conta ou vaga. "
                    "Consulte a justificativa e envie seu recurso."
                ),
                link="/recorrer",
            )
        self.session.commit()
        return self._decisao_publica(decisao)

    def acesso_recurso(self, email, senha):
        org = self.session.scalar(
            select(Organizacao).where(Organizacao.email == email.strip().lower())
        )
        valida = verify_password(senha, org.senha_hash if org else DUMMY_HASH)
        if (
            not org
            or not valida
            or (not org.ativo and org.ativo_antes_moderacao is None)
        ):
            raise NaoAutenticadoError("E-mail ou senha inválidos.")
        return {
            "access_token": create_access_token(
                org.id,
                Perfil.ORGANIZACAO.value,
                escopo=ESCOPO_RECURSO,
                versao_sessao=org.versao_sessao,
            )
        }

    def titular_recurso(self, token):
        try:
            payload = decode_access_token(token)
            if (
                payload.get("escopo") != ESCOPO_RECURSO
                or payload["perfil"] != Perfil.ORGANIZACAO.value
            ):
                raise ValueError()
            org = self.session.get(Organizacao, int(payload["sub"]))
            if (
                org is None
                or org.versao_sessao != payload.get("versao_sessao", 0)
                or (not org.ativo and org.ativo_antes_moderacao is None)
            ):
                raise ValueError()
        except (InvalidTokenError, ValueError, TypeError) as error:
            raise NaoAutenticadoError() from error
        return org.id

    def minhas_decisoes(self, org_id, pagina, por_pagina):
        filtros = (
            DecisaoModeracao.organizacao_id == org_id,
            DecisaoModeracao.acao != "ARQUIVAR",
        )
        total = self.session.scalar(
            select(func.count(DecisaoModeracao.id)).where(*filtros)
        )
        itens = self.session.scalars(
            select(DecisaoModeracao)
            .where(*filtros)
            .order_by(DecisaoModeracao.id.desc())
            .offset((pagina - 1) * por_pagina)
            .limit(por_pagina)
        ).all()
        return dict(
            itens=[self._decisao_publica(d) for d in itens],
            total=total,
            pagina=pagina,
            por_pagina=por_pagina,
        )

    @transacional
    def recorrer(self, org_id, decisao_id, dados):
        decisao = self.session.scalar(
            select(DecisaoModeracao)
            .where(
                DecisaoModeracao.id == decisao_id,
                DecisaoModeracao.organizacao_id == org_id,
            )
            .with_for_update()
        )
        if not decisao or decisao.acao == "ARQUIVAR":
            raise HTTPException(404, "Decisão não encontrada.")
        if decisao.revogada_em:
            raise HTTPException(409, "Esta medida já foi revogada.")
        recurso = RecursoModeracao(
            decisao_id=decisao.id, organizacao_id=org_id, **dados.model_dump()
        )
        self.session.add(recurso)
        try:
            self.session.commit()
        except IntegrityError as error:
            self.session.rollback()
            raise HTTPException(
                409, "Já existe um recurso para esta decisão."
            ) from error
        return RecursoPublico.model_validate(recurso)

    def listar_recursos(self, pagina, por_pagina, pendentes):
        filtros = [RecursoModeracao.situacao == "PENDENTE"] if pendentes else []
        total = self.session.scalar(
            select(func.count(RecursoModeracao.id)).where(*filtros)
        )
        itens = self.session.scalars(
            select(RecursoModeracao)
            .where(*filtros)
            .order_by(RecursoModeracao.id.desc())
            .offset((pagina - 1) * por_pagina)
            .limit(por_pagina)
        ).all()
        administrativos = []
        for recurso in itens:
            decisao = self.session.get(DecisaoModeracao, recurso.decisao_id)
            administrativos.append(
                RecursoAdministrativo(
                    **RecursoPublico.model_validate(recurso).model_dump(),
                    vaga_id=decisao.vaga_id,
                    organizacao_id=decisao.organizacao_id,
                    acao=decisao.acao,
                    motivo_medida=decisao.justificativa,
                )
            )
        return dict(
            itens=administrativos,
            total=total,
            pagina=pagina,
            por_pagina=por_pagina,
        )

    @transacional
    def analisar(self, recurso_id, admin_id, dados):
        recurso = self.session.get(RecursoModeracao, recurso_id)
        if not recurso:
            raise HTTPException(404, "Recurso não encontrado.")
        decisao = self.session.get(DecisaoModeracao, recurso.decisao_id)
        vaga, org = self._bloquear_alvos(decisao.vaga_id)
        decisao = self.session.scalar(
            select(DecisaoModeracao)
            .where(DecisaoModeracao.id == decisao.id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        recurso = self.session.scalar(
            select(RecursoModeracao)
            .where(RecursoModeracao.id == recurso_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        if recurso.situacao != "PENDENTE":
            raise HTTPException(409, "Este recurso já foi analisado.")
        recurso.situacao = dados.resultado
        recurso.resposta = dados.justificativa
        recurso.administrador_id = admin_id
        recurso.analisado_em = datetime.now(UTC)
        if dados.resultado == "DEFERIDO":
            decisao.revogada_em = recurso.analisado_em
            decisao.revogada_por = admin_id
            decisao.motivo_revogacao = dados.justificativa
            self.session.flush()
            if decisao.acao in ACOES_VAGA:
                medidas = list(
                    self.session.scalars(
                        select(DecisaoModeracao.acao)
                        .where(
                            DecisaoModeracao.vaga_id == vaga.id,
                            DecisaoModeracao.revogada_em.is_(None),
                            DecisaoModeracao.acao.in_(ACOES_VAGA),
                        )
                        .with_for_update()
                    )
                )
                vaga.removida_moderacao = "REMOVER_VAGA" in medidas
                if not medidas and vaga.status_antes_moderacao is not None:
                    vaga.status = StatusVaga(vaga.status_antes_moderacao)
                    vaga.status_antes_moderacao = None
                vaga.versao += 1
            if decisao.acao in ACOES_CONTA:
                outra = self.session.scalar(
                    select(DecisaoModeracao.id)
                    .where(
                        DecisaoModeracao.organizacao_id == org.id,
                        DecisaoModeracao.revogada_em.is_(None),
                        DecisaoModeracao.acao.in_(ACOES_CONTA),
                    )
                    .limit(1)
                    .with_for_update()
                )
                if outra is None and org.ativo_antes_moderacao is not None:
                    org.ativo = org.ativo_antes_moderacao
                    org.ativo_antes_moderacao = None
        registrar_notificacao(
            self.session,
            destinatario_id=org.id,
            tipo="RECURSO_MODERACAO",
            titulo="Seu recurso foi analisado",
            mensagem="Consulte a decisão da administração no portal de recursos.",
            link="/recorrer",
        )
        self.session.commit()
        return RecursoPublico.model_validate(recurso)
