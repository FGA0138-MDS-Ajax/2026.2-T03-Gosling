from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, text

from app.core import database


def test_migracao_preserva_contatos_e_nao_publica_nem_data_aprovacao_antiga(
    tmp_path, monkeypatch
):
    engine = create_engine(f"sqlite+pysqlite:///{tmp_path / 'organizacoes.db'}")
    monkeypatch.setattr(database, "get_engine", lambda: engine)
    config = Config(str(Path(__file__).resolve().parents[2] / "alembic.ini"))
    try:
        command.upgrade(config, "0011_merge_midia")
        with engine.begin() as connection:
            connection.execute(
                text(
                    "INSERT INTO usuarios (id,nome,email,senha_hash,perfil) VALUES "
                    "(1,'ONG antiga','acesso@example.com','hash','ORGANIZACAO')"
                )
            )
            connection.execute(
                text(
                    "INSERT INTO organizacoes (id,responsavel,telefone,endereco,"
                    "area_atuacao,homologada) VALUES (1,'Responsável privado',"
                    "'1234567890123','Endereço privado','Área anterior',1)"
                )
            )
        command.upgrade(config, "head")
        with engine.connect() as connection:
            dados = connection.execute(
                text(
                    "SELECT responsavel,telefone,endereco,area_atuacao,homologada,"
                    "email_publico,telefone_publico,homologada_em,origem_homologacao "
                    "FROM organizacoes WHERE id=1"
                )
            ).one()
            assert dados == (
                "Responsável privado",
                "1234567890123",
                "Endereço privado",
                "Área anterior",
                True,
                None,
                None,
                None,
                None,
            )
        command.downgrade(config, "0011_merge_midia")
        with engine.connect() as connection:
            assert (
                connection.scalar(text("SELECT telefone FROM organizacoes WHERE id=1"))
                == "1234567890123"
            )
    finally:
        engine.dispose()
