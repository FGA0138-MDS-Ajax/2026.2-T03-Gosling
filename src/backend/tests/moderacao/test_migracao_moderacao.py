from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect, text

from app.core import database


def test_migracao_preserva_contas_e_reverte_moderacao(tmp_path, monkeypatch):
    engine = create_engine(f"sqlite+pysqlite:///{tmp_path / 'moderacao.db'}")
    monkeypatch.setattr(database, "get_engine", lambda: engine)
    config = Config(str(Path(__file__).resolve().parents[2] / "alembic.ini"))
    try:
        command.upgrade(config, "0014_cadastro_projeto_social")
        with engine.begin() as connection:
            connection.execute(
                text(
                    "INSERT INTO usuarios (id,nome,email,senha_hash,perfil) VALUES "
                    "(1,'ONG','ong@example.com','hash','ORGANIZACAO')"
                )
            )
            connection.execute(
                text("INSERT INTO organizacoes (id,tipo) VALUES (1,'ONG')")
            )
        command.upgrade(config, "head")
        assert {"denuncias", "decisoes_moderacao", "recursos_moderacao"} <= set(
            inspect(engine).get_table_names()
        )
        with engine.connect() as connection:
            assert (
                connection.scalar(
                    text("SELECT ativo_antes_moderacao FROM organizacoes")
                )
                is None
            )
            assert connection.scalar(text("SELECT ativo FROM usuarios")) == 1
        command.downgrade(config, "0014_cadastro_projeto_social")
        assert "denuncias" not in inspect(engine).get_table_names()
        with engine.connect() as connection:
            assert connection.scalar(text("SELECT nome FROM usuarios")) == "ONG"
    finally:
        engine.dispose()
