from datetime import UTC, datetime

from fastapi import HTTPException
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.notificacoes.models import Notificacao
from app.notificacoes.schemas import ListaNotificacoes, NotificacaoPublica


def registrar_notificacao(
    session: Session,
    *,
    destinatario_id: int,
    tipo: str,
    titulo: str,
    mensagem: str,
    link: str | None = None,
) -> Notificacao:
    """Adiciona o aviso à transação em curso; quem chama decide o commit."""
    notificacao = Notificacao(
        destinatario_id=destinatario_id,
        tipo=tipo,
        titulo=titulo[:200],
        mensagem=mensagem[:500],
        link=link,
    )
    session.add(notificacao)
    return notificacao


class NotificacaoService:
    def __init__(self, session: Session):
        self.session = session

    def listar(
        self,
        usuario_id: int,
        *,
        nao_lidas: bool,
        antes_de: int | None,
        por_pagina: int,
    ) -> ListaNotificacoes:
        do_usuario = Notificacao.destinatario_id == usuario_id
        pendentes = Notificacao.lida_em.is_(None)
        filtros = [do_usuario, pendentes] if nao_lidas else [do_usuario]
        total = self.session.scalar(select(func.count(Notificacao.id)).where(*filtros))
        total_nao_lidas = self.session.scalar(
            select(func.count(Notificacao.id)).where(do_usuario, pendentes)
        )
        # Cursor pelo id: avisos que chegam entre uma página e outra têm id
        # maior e não deslocam as próximas páginas (offset repetiria itens).
        consulta = select(Notificacao).where(*filtros)
        if antes_de is not None:
            consulta = consulta.where(Notificacao.id < antes_de)
        itens = list(
            self.session.scalars(
                consulta.order_by(Notificacao.id.desc()).limit(por_pagina + 1)
            )
        )
        return ListaNotificacoes(
            itens=[
                NotificacaoPublica.model_validate(item) for item in itens[:por_pagina]
            ],
            total=total,
            total_nao_lidas=total_nao_lidas,
            tem_mais=len(itens) > por_pagina,
            por_pagina=por_pagina,
        )

    def marcar_lida(self, usuario_id: int, notificacao_id: int) -> NotificacaoPublica:
        notificacao = self.session.scalar(
            select(Notificacao).where(
                Notificacao.id == notificacao_id,
                Notificacao.destinatario_id == usuario_id,
            )
        )
        if notificacao is None:
            raise HTTPException(404, "Notificação não encontrada.")
        if notificacao.lida_em is None:
            notificacao.lida_em = datetime.now(UTC)
            self.session.commit()
        return NotificacaoPublica.model_validate(notificacao)

    def marcar_todas(self, usuario_id: int) -> int:
        resultado = self.session.execute(
            update(Notificacao)
            .where(
                Notificacao.destinatario_id == usuario_id,
                Notificacao.lida_em.is_(None),
            )
            .values(lida_em=datetime.now(UTC))
            .execution_options(synchronize_session=False)
        )
        self.session.commit()
        return resultado.rowcount
