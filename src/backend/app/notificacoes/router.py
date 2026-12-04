from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query
from sqlalchemy.orm import Session

from app.auth.schemas import SessaoResponse
from app.core.database import get_db
from app.dependencies import get_sessao
from app.notificacoes.schemas import (
    LeituraEmLote,
    ListaNotificacoes,
    NotificacaoPublica,
)
from app.notificacoes.service import NotificacaoService

# Cada usuário só consulta e altera os próprios avisos; o titular vem do JWT.
router = APIRouter(prefix="/notificacoes", tags=["Notificações"])
Sessao = Annotated[SessaoResponse, Depends(get_sessao)]


def get_notificacao_service(
    session: Annotated[Session, Depends(get_db)],
) -> NotificacaoService:
    return NotificacaoService(session)


Servico = Annotated[NotificacaoService, Depends(get_notificacao_service)]


@router.get("/me", response_model=ListaNotificacoes)
def listar_notificacoes(
    sessao: Sessao,
    service: Servico,
    nao_lidas: bool = False,
    antes_de: Annotated[int | None, Query(gt=0)] = None,
    por_pagina: Annotated[int, Query(ge=1, le=100)] = 20,
) -> ListaNotificacoes:
    return service.listar(
        sessao.usuario.id,
        nao_lidas=nao_lidas,
        antes_de=antes_de,
        por_pagina=por_pagina,
    )


@router.post("/me/leitura", response_model=LeituraEmLote)
def marcar_todas_como_lidas(sessao: Sessao, service: Servico) -> LeituraEmLote:
    return LeituraEmLote(marcadas=service.marcar_todas(sessao.usuario.id))


@router.post("/{notificacao_id}/leitura", response_model=NotificacaoPublica)
def marcar_como_lida(
    notificacao_id: Annotated[int, Path(gt=0)],
    sessao: Sessao,
    service: Servico,
) -> NotificacaoPublica:
    return service.marcar_lida(sessao.usuario.id, notificacao_id)
