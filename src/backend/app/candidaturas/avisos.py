"""Aviso à organização quando uma candidatura é confirmada (RF16)."""

from sqlalchemy.orm import Session

from app.notificacoes.email import Email, url_publica
from app.notificacoes.service import registrar_notificacao
from app.vagas.models import Vaga

TIPO_NOVA_CANDIDATURA = "NOVA_CANDIDATURA"
LINK_PAINEL = "/organizacao/vagas"


def avisar_nova_candidatura(session: Session, vaga: Vaga) -> Email:
    """Registra o aviso interno na transação da candidatura e prepara o e-mail.

    O aviso não identifica a pessoa voluntária: os dados de contato só são
    liberados à organização depois da triagem (CN08).
    """
    organizacao = vaga.organizacao
    registrar_notificacao(
        session,
        destinatario_id=organizacao.id,
        tipo=TIPO_NOVA_CANDIDATURA,
        titulo="Nova candidatura recebida",
        mensagem=(
            f"Uma pessoa voluntária se candidatou à vaga “{vaga.titulo}”. "
            "Acompanhe as candidaturas em Minhas vagas."
        ),
        link=LINK_PAINEL,
    )
    return Email(
        destinatario=organizacao.email,
        assunto=f"Nova candidatura: {vaga.titulo}",
        corpo=(
            f"Olá, {organizacao.nome}.\n\n"
            f"Uma pessoa voluntária se candidatou à vaga “{vaga.titulo}”.\n"
            f"Acompanhe as candidaturas em {url_publica(LINK_PAINEL)}\n\n"
            "Esta é uma mensagem automática do VolunJá."
        ),
    )
