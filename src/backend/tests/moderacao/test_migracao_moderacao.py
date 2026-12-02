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


def test_reverter_moderacao_de_voluntarios_devolve_o_acesso(tmp_path, monkeypatch):
    engine = create_engine(f"sqlite+pysqlite:///{tmp_path / 'voluntarios.db'}")
    monkeypatch.setattr(database, "get_engine", lambda: engine)
    config = Config(str(Path(__file__).resolve().parents[2] / "alembic.ini"))
    try:
        command.upgrade(config, "head")
        with engine.begin() as connection:
            for sql in (
                "INSERT INTO usuarios (id,nome,email,senha_hash,perfil,ativo) VALUES "
                "(1,'Ana','ana@example.com','hash','VOLUNTARIO',0)",
                "INSERT INTO voluntarios (id,ativo_antes_moderacao) VALUES (1,1)",
                "INSERT INTO denuncias (voluntario_id,motivo,descricao) VALUES "
                "(1,'FRAUDE','Relato fictício com detalhes suficientes.')",
                "INSERT INTO decisoes_moderacao (voluntario_id,acao,justificativa) "
                "VALUES (1,'SUSPENDER_VOLUNTARIO','Justificativa fictícia.')",
            ):
                connection.execute(text(sql))
        command.downgrade(config, "0017_versao_sessao")
        with engine.connect() as connection:
            assert connection.scalar(text("SELECT ativo FROM usuarios")) == 1
            for tabela in ("denuncias", "decisoes_moderacao"):
                total = connection.scalar(text(f"SELECT COUNT(*) FROM {tabela}"))
                assert total == 0
        colunas = inspect(engine).get_columns("denuncias")
        assert "voluntario_id" not in {coluna["name"] for coluna in colunas}
    finally:
        engine.dispose()
