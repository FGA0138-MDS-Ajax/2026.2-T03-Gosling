from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect, text

from app.core import database


def test_migracao_cria_e_remove_avisos_sem_tocar_nas_contas(tmp_path, monkeypatch):
    engine = create_engine(f"sqlite+pysqlite:///{tmp_path / 'avisos.db'}")
    monkeypatch.setattr(database, "get_engine", lambda: engine)
    config = Config(str(Path(__file__).resolve().parents[2] / "alembic.ini"))
    try:
        command.upgrade(config, "0012_perfil_institucional")
        with engine.begin() as connection:
            connection.execute(
                text(
                    "INSERT INTO usuarios (id,nome,email,senha_hash,perfil) VALUES "
                    "(1,'ONG','ong@example.com','hash','ORGANIZACAO')"
                )
            )
        command.upgrade(config, "head")
        assert "notificacoes" in inspect(engine).get_table_names()
        with engine.begin() as connection:
            connection.execute(
                text(
                    "INSERT INTO notificacoes (destinatario_id,tipo,titulo,mensagem) "
                    "VALUES (1,'NOVA_CANDIDATURA','Título','Mensagem')"
                )
            )
            assert (
                connection.scalar(text("SELECT criado_em FROM notificacoes"))
                is not None
            )

        command.downgrade(config, "0012_perfil_institucional")
        assert "notificacoes" not in inspect(engine).get_table_names()
        with engine.connect() as connection:
            assert connection.scalar(text("SELECT nome FROM usuarios")) == "ONG"
    finally:
        engine.dispose()
