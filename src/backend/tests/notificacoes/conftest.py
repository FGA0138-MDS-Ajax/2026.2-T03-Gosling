import os

import pytest

VARIAVEIS_DE_ENVIO = ("APP_URL",)


@pytest.fixture(autouse=True)
def ambiente_de_envio_limpo(monkeypatch):
    """Isola os testes do .env local: cada teste define o envio que precisa."""
    for nome in list(os.environ):
        if nome.startswith("SMTP_") or nome in VARIAVEIS_DE_ENVIO:
            monkeypatch.delenv(nome)
