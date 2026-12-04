from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect, text

from app.core import database


def test_migracao_registra_fonte_de_horas_e_preserva_usuarios(tmp_path, monkeypatch):
    engine = create_engine(f"sqlite+pysqlite:///{tmp_path / 'horas.db'}")
    monkeypatch.setattr(database, "get_engine", lambda: engine)
    config = Config(str(Path(__file__).resolve().parents[2] / "alembic.ini"))
    try:
        command.upgrade(config, "0015_moderacao_denuncias")
        with engine.begin() as connection:
            connection.execute(
                text(
                    "INSERT INTO usuarios (id,nome,email,senha_hash,perfil) VALUES "
                    "(1,'Ana','ana@example.com','hash','VOLUNTARIO')"
                )
            )
        command.upgrade(config, "head")
        inspetor = inspect(engine)
        assert "participacoes_validadas" in inspetor.get_table_names()
        assert {
            tuple(item["column_names"])
            for item in inspetor.get_unique_constraints("participacoes_validadas")
        } == {("candidatura_id", "ocorrencia_id")}
        command.downgrade(config, "0015_moderacao_denuncias")
        assert "participacoes_validadas" not in inspect(engine).get_table_names()
        with engine.connect() as connection:
            assert (
                connection.scalar(text("SELECT nome FROM usuarios WHERE id=1")) == "Ana"
            )
    finally:
        engine.dispose()
