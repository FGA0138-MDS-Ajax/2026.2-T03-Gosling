import logging

from app.main import configurar_logs


def test_logs_da_aplicacao_aparecem_em_nivel_info(monkeypatch):
    monkeypatch.delenv("LOG_LEVEL", raising=False)
    configurar_logs()
    logger = logging.getLogger("app.notificacoes.email")
    assert logger.isEnabledFor(logging.INFO)
    assert logging.getLogger("app").handlers


def test_nivel_configuravel_e_sem_handlers_duplicados(monkeypatch):
    monkeypatch.setenv("LOG_LEVEL", "warning")
    configurar_logs()
    configurar_logs()
    raiz = logging.getLogger("app")
    try:
        assert not raiz.isEnabledFor(logging.INFO)
        assert len(raiz.handlers) == 1
    finally:
        monkeypatch.delenv("LOG_LEVEL")
        configurar_logs()
