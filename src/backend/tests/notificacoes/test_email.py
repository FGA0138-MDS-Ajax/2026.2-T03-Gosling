import logging

import pytest

from app.notificacoes import email as modulo
from app.notificacoes.email import Email, enviar_email, url_publica

MENSAGEM = Email(
    destinatario="ong@example.com",
    assunto="Nova candidatura: Vaga\r\nBcc: intruso@example.com",
    corpo="Corpo do aviso.",
)


class SmtpFalso:
    def __init__(self, registro, host, porta, timeout=None, context=None):
        registro.update(host=host, porta=porta, timeout=timeout, chamadas=[])
        self.registro = registro

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.registro["chamadas"].append("quit")

    def starttls(self, context=None):
        self.registro["chamadas"].append("starttls")

    def login(self, usuario, senha):
        self.registro["chamadas"].append(("login", usuario, senha))

    def send_message(self, mensagem):
        self.registro["chamadas"].append("send")
        self.registro["mensagem"] = mensagem


@pytest.fixture
def smtp(monkeypatch):
    registro = {}
    for classe in ("SMTP", "SMTP_SSL"):
        monkeypatch.setattr(
            modulo.smtplib,
            classe,
            lambda *args, **kwargs: SmtpFalso(registro, *args, **kwargs),
        )
    monkeypatch.setenv("SMTP_HOST", "smtp.exemplo.teste")
    monkeypatch.setenv("SMTP_REMETENTE", "VolunJá <avisos@volunja.teste>")
    return registro


def test_sem_smtp_apenas_registra_no_log(monkeypatch, caplog):
    monkeypatch.delenv("SMTP_HOST", raising=False)
    with caplog.at_level(logging.INFO, logger=modulo.__name__):
        assert enviar_email(MENSAGEM) is False
    assert "SMTP não configurado" in caplog.text
    assert MENSAGEM.destinatario not in caplog.text


def test_envia_com_starttls_e_login_na_porta_587(smtp, monkeypatch):
    monkeypatch.setenv("SMTP_USUARIO", "usuario")
    monkeypatch.setenv("SMTP_SENHA", "senha-de-app")

    assert enviar_email(MENSAGEM) is True

    assert (smtp["host"], smtp["porta"], smtp["timeout"]) == (
        "smtp.exemplo.teste",
        587,
        10,
    )
    assert smtp["chamadas"] == [
        "starttls",
        ("login", "usuario", "senha-de-app"),
        "send",
        "quit",
    ]
    mensagem = smtp["mensagem"]
    assert mensagem["To"] == "ong@example.com"
    assert mensagem["From"] == "VolunJá <avisos@volunja.teste>"
    # A quebra de linha no título não cria um cabeçalho novo.
    assert mensagem["Bcc"] is None
    assert "\n" not in mensagem["Subject"] and "\r" not in mensagem["Subject"]
    assert mensagem.get_content().strip() == "Corpo do aviso."


@pytest.mark.parametrize("porta", ["", "  "])
def test_porta_vazia_usa_a_padrao(smtp, monkeypatch, porta):
    monkeypatch.setenv("SMTP_PORTA", porta)
    assert enviar_email(MENSAGEM) is True
    assert smtp["porta"] == 587


def test_ssl_usa_porta_465_sem_starttls(smtp, monkeypatch):
    monkeypatch.setenv("SMTP_SEGURANCA", "ssl")
    monkeypatch.delenv("SMTP_USUARIO", raising=False)

    assert enviar_email(MENSAGEM) is True

    assert smtp["porta"] == 465
    assert smtp["chamadas"] == ["send", "quit"]


@pytest.mark.parametrize(
    "variavel,valor",
    [("SMTP_SEGURANCA", "talvez"), ("SMTP_REMETENTE", ""), ("SMTP_PORTA", "abc")],
)
def test_configuracao_invalida_nao_propaga_erro(
    smtp, monkeypatch, caplog, variavel, valor
):
    monkeypatch.setenv(variavel, valor)
    with caplog.at_level(logging.ERROR, logger=modulo.__name__):
        assert enviar_email(MENSAGEM) is False
    assert "Configuração SMTP inválida" in caplog.text
    assert "send" not in smtp.get("chamadas", [])


def test_falha_do_servidor_e_registrada_sem_propagar(monkeypatch, caplog):
    def recusar(*args, **kwargs):
        raise OSError("Conexão recusada")

    monkeypatch.setenv("SMTP_HOST", "smtp.exemplo.teste")
    monkeypatch.setenv("SMTP_REMETENTE", "avisos@volunja.teste")
    monkeypatch.setattr(modulo.smtplib, "SMTP", recusar)
    with caplog.at_level(logging.ERROR, logger=modulo.__name__):
        assert enviar_email(MENSAGEM) is False
    assert "Falha ao enviar e-mail" in caplog.text


@pytest.mark.parametrize(
    "base,esperado",
    [
        (None, "http://localhost:8080/organizacao/vagas"),
        ("", "http://localhost:8080/organizacao/vagas"),
        (
            "https://volunja.exemplo.com/",
            "https://volunja.exemplo.com/organizacao/vagas",
        ),
    ],
)
def test_url_publica_usa_app_url(monkeypatch, base, esperado):
    if base is None:
        monkeypatch.delenv("APP_URL", raising=False)
    else:
        monkeypatch.setenv("APP_URL", base)
    assert url_publica("/organizacao/vagas") == esperado
