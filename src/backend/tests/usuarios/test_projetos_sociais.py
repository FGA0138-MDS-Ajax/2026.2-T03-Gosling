import pytest
from sqlalchemy import func, select

from app.core.security import verify_password
from app.usuarios.models import Organizacao, Usuario
from tests.usuarios.test_organizacoes import autenticar

URL = "/api/v1/projetos-sociais"


@pytest.fixture
def dados_projeto():
    return {
        "nome": "Projeto Leitura Comunitária", "responsavel": "Ana da Silva",
        "cpf_responsavel": "529.982.247-25", "email": "projeto-teste@example.com",
        "senha": "SenhaDeTeste123!", "telefone": "(61) 99999-0000",
        "area_atuacao": "Educação", "endereco": "Rua da Comunidade, Brasília",
        "consentimento_termos": True,
    }


def test_cadastra_projeto_com_perfil_institucional_e_contatos_reservados(
    client, db, dados_projeto
):
    resposta = client.post(URL, json=dados_projeto)
    assert resposta.status_code == 201, resposta.text
    assert resposta.headers["cache-control"] == "no-store"
    projeto = resposta.json()
    assert projeto["tipo"] == "PROJETO_SOCIAL"
    assert projeto["perfil"] == "ORGANIZACAO"
    assert projeto["cpf_responsavel"] == "52998224725"
    assert projeto["cnpj"] is None
    assert projeto["razao_social"] is None
    assert projeto["homologada"] is True
    assert projeto["origem_homologacao"] == "AUTOMATICA"
    salvo = db.get(Organizacao, projeto["id"])
    assert verify_password(dados_projeto["senha"], salvo.senha_hash)
    assert salvo.consentimento_termos is True
    headers = autenticar(client, dados_projeto["email"])
    perfil = client.get("/api/v1/organizacoes/me", headers=headers)
    assert perfil.status_code == 200
    assert perfil.json()["cpf_responsavel"] == "52998224725"
    publico = client.get(f"/api/v1/organizacoes/{projeto['id']}")
    assert publico.status_code == 200
    for campo in ("cpf_responsavel", "responsavel", "email", "telefone", "senha"):
        assert campo not in publico.json()
    assert dados_projeto["senha"] not in resposta.text


@pytest.mark.parametrize("campo,valor", [
    ("cpf_responsavel", "11111111111"),
    ("cpf_responsavel", "52998224724"),
    ("cpf_responsavel", "５2998224725"),
    ("cpf_responsavel", ""), ("email", "invalido"),
    ("senha", "abc12345"), ("consentimento_termos", False),
    ("cnpj", "11222333000181"), ("tipo", "ONG"),
    ("perfil", "ADMINISTRADOR"), ("homologada", True),
])
def test_rejeita_dados_invalidos_sem_criar_conta(
    client, db, dados_projeto, campo, valor
):
    antes = db.scalar(select(func.count()).select_from(Usuario))
    resposta = client.post(URL, json={**dados_projeto, campo: valor})
    assert resposta.status_code == 422, resposta.text
    assert db.scalar(select(func.count()).select_from(Usuario)) == antes


@pytest.mark.parametrize("campo,valor", [
    ("email", "projeto-teste@example.com"),
    ("cpf_responsavel", "52998224725"),
])
def test_cpf_e_email_duplicados_retornam_409(client, dados_projeto, campo, valor):
    assert client.post(URL, json=dados_projeto).status_code == 201
    novo = {**dados_projeto, "email": "outro-projeto@example.com",
            "cpf_responsavel": "11144477735", campo: valor}
    assert client.post(URL, json=novo).status_code == 409


def test_projeto_nao_altera_identidade_nem_cadastro_da_ong(client, dados_projeto):
    projeto = client.post(URL, json=dados_projeto).json()
    headers = autenticar(client, dados_projeto["email"])
    resposta = client.patch("/api/v1/organizacoes/me", headers=headers,
                           json={"cpf_responsavel": "11144477735"})
    assert resposta.status_code == 422
    perfil = client.get("/api/v1/organizacoes/me", headers=headers).json()
    assert perfil["id"] == projeto["id"]
    assert perfil["tipo"] == "PROJETO_SOCIAL"
    assert perfil["cpf_responsavel"] == "52998224725"
