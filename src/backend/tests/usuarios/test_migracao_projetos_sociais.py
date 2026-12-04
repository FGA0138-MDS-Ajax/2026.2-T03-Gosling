from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect, text

from app.core import database


def test_migracao_preserva_ong_legada_e_cpf_reservado(tmp_path, monkeypatch):
    engine = create_engine(f"sqlite+pysqlite:///{tmp_path / 'projetos.db'}")
    monkeypatch.setattr(database, "get_engine", lambda: engine)
    config = Config(str(Path(__file__).resolve().parents[2] / "alembic.ini"))
    try:
        command.upgrade(config, "0013_notificacoes")
        with engine.begin() as connection:
            connection.execute(text(
                "INSERT INTO usuarios (id,nome,email,senha_hash,perfil) VALUES "
                "(1,'ONG anterior','ong@example.com','hash','ORGANIZACAO')"
            ))
            connection.execute(text(
                "INSERT INTO organizacoes (id,tipo) VALUES (1,'ONG')"
            ))
        command.upgrade(config, "head")
        with engine.connect() as connection:
            assert connection.execute(text(
                "SELECT tipo,cpf_responsavel FROM organizacoes WHERE id=1"
            )).one() == ("ONG", None)
        assert any(
            constraint["column_names"] == ["cpf_responsavel"]
            for constraint in inspect(engine).get_unique_constraints("organizacoes")
        )
        command.downgrade(config, "0013_notificacoes")
        assert "cpf_responsavel" not in {
            column["name"] for column in inspect(engine).get_columns("organizacoes")
        }
        with engine.connect() as connection:
            nome = connection.scalar(text("SELECT nome FROM usuarios WHERE id=1"))
            assert nome == "ONG anterior"
    finally:
        engine.dispose()
