"""Envio de e-mails do sistema, sempre fora da transação que gerou o aviso.

Sem `SMTP_HOST`, o envio fica desativado e só é registrado no log. É o
comportamento esperado em desenvolvimento e no CI. Em produção, configure um
serviço de envio (porta 587 com STARTTLS, por padrão) nas variáveis `SMTP_*`.
"""

import logging
import os
import smtplib
import ssl
from dataclasses import dataclass
from email.message import EmailMessage

logger = logging.getLogger(__name__)

SEGURANCAS = {"starttls", "ssl", "nenhuma"}


@dataclass(frozen=True)
class Email:
    destinatario: str
    assunto: str
    corpo: str


@dataclass(frozen=True)
class ConfiguracaoSmtp:
    host: str
    porta: int
    usuario: str
    senha: str
    remetente: str
    seguranca: str


def configuracao_smtp() -> ConfiguracaoSmtp | None:
    host = os.getenv("SMTP_HOST", "").strip()
    if not host:
        return None
    seguranca = os.getenv("SMTP_SEGURANCA", "starttls").strip().lower()
    if seguranca not in SEGURANCAS:
        raise RuntimeError("SMTP_SEGURANCA deve ser starttls, ssl ou nenhuma.")
    remetente = os.getenv("SMTP_REMETENTE", "").strip()
    if not remetente:
        raise RuntimeError("Configure SMTP_REMETENTE para enviar e-mails.")
    return ConfiguracaoSmtp(
        host=host,
        # Variável vazia (como o compose repassa) também usa a porta padrão.
        porta=int(
            os.getenv("SMTP_PORTA", "").strip()
            or ("465" if seguranca == "ssl" else "587")
        ),
        usuario=os.getenv("SMTP_USUARIO", ""),
        senha=os.getenv("SMTP_SENHA", ""),
        remetente=remetente,
        seguranca=seguranca,
    )


def url_publica(caminho: str) -> str:
    # Vazia (como no .env copiado do exemplo) também usa o endereço local.
    base = os.getenv("APP_URL", "").strip().rstrip("/") or "http://localhost:8080"
    return f"{base}{caminho}"


def _linha_unica(texto: str) -> str:
    # Impede quebra de cabeçalho com dados vindos do usuário, como o título da vaga.
    return " ".join(texto.split())


def montar_mensagem(email: Email, remetente: str) -> EmailMessage:
    mensagem = EmailMessage()
    mensagem["From"] = remetente
    mensagem["To"] = _linha_unica(email.destinatario)
    mensagem["Subject"] = _linha_unica(email.assunto)
    mensagem.set_content(email.corpo)
    return mensagem


def enviar_email(email: Email) -> bool:
    """Tenta entregar o e-mail. Nunca propaga erro: o aviso interno já existe."""
    try:
        configuracao = configuracao_smtp()
    except (RuntimeError, ValueError):
        logger.exception("Configuração SMTP inválida; e-mail não enviado.")
        return False
    if configuracao is None:
        logger.info("SMTP não configurado; e-mail não enviado: %s", email.assunto)
        return False

    mensagem = montar_mensagem(email, configuracao.remetente)
    try:
        if configuracao.seguranca == "ssl":
            conexao = smtplib.SMTP_SSL(
                configuracao.host,
                configuracao.porta,
                timeout=10,
                context=ssl.create_default_context(),
            )
        else:
            conexao = smtplib.SMTP(configuracao.host, configuracao.porta, timeout=10)
        with conexao as smtp:
            if configuracao.seguranca == "starttls":
                smtp.starttls(context=ssl.create_default_context())
            if configuracao.usuario:
                smtp.login(configuracao.usuario, configuracao.senha)
            smtp.send_message(mensagem)
    except (smtplib.SMTPException, OSError):
        logger.exception("Falha ao enviar e-mail: %s", email.assunto)
        return False
    return True
