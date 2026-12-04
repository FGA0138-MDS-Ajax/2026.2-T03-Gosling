from datetime import datetime
from decimal import Decimal

import pytest
from sqlalchemy import select

from app.candidaturas.enums import StatusCandidatura
from app.candidaturas.models import Candidatura
from app.core.security import create_access_token
from app.usuarios.catalogos import Causa
from app.vagas.enums import Modalidade, Periodo, StatusVaga
from app.vagas.models import OcorrenciaVaga, Vaga

URL = "/api/v1/vagas"


@pytest.fixture
def criar_vaga(db, contas):
    causa = db.scalar(select(Causa).where(Causa.codigo == "educacao"))

    def criar(
        titulo="Oficina de leitura",
        inicio="2028-01-03T09:00:00-03:00",
        fim="2028-01-03T11:00:00-03:00",
        **campos,
    ):
        vaga = Vaga(
            organizacao_id=contas["organizacao"].id,
            causa_id=causa.id,
            titulo=titulo,
            descricao="Apoio às crianças da comunidade.",
            atividades="Organização de livros e leitura.",
            local="Brasília, DF",
            modalidade=Modalidade.PRESENCIAL,
            periodo=Periodo.MANHA,
            carga_horaria=Decimal("2.00"),
            numero_vagas=10,
            ocorrencias=[
                OcorrenciaVaga(
                    inicio=datetime.fromisoformat(inicio),
                    fim=datetime.fromisoformat(fim),
                )
            ],
        )
        for campo, valor in campos.items():
            setattr(vaga, campo, valor)
        db.add(vaga)
        db.flush()
        return vaga

    return criar


def headers(conta):
    return {"Authorization": "Bearer " + create_access_token(conta.id, conta.perfil)}


def test_texto_ignora_acentos_e_busca_organizacao_causa_e_atividade(
    client, criar_vaga, contas, db
):
    contas["organizacao"].nome = "Instituto Ação Comunitária"
    vaga = criar_vaga()
    db.flush()
    for termo in ("ACAO", "educacao", "organizacao de livros", "crianças", "LEITURA"):
        resposta = client.get(URL, params={"q": termo})
        assert resposta.status_code == 200, resposta.text
        assert [v["id"] for v in resposta.json()["itens"]] == [vaga.id]
    assert client.get(URL, params={"q": "sem correspondencia"}).json()["total"] == 0


def test_multiplas_causas_contagens_e_paginacao_no_conjunto_completo(
    client, criar_vaga, db
):
    outra = db.scalar(select(Causa).where(Causa.codigo == "meio-ambiente"))
    primeira = criar_vaga()
    for indice in range(104):
        criar_vaga(titulo=f"Oficina {indice}", causa_id=outra.id)
    params = [
        ("causa_ids", str(primeira.causa_id)),
        ("causa_ids", str(outra.id)),
        ("por_pagina", "2"),
        ("pagina", "2"),
    ]
    resposta = client.get(URL, params=params)
    assert resposta.status_code == 200, resposta.text
    dados = resposta.json()
    assert dados["total"] == 105
    assert len(dados["itens"]) == 2
    assert dados["contagens"]["causas"] == {
        str(primeira.causa_id): 1,
        str(outra.id): 104,
    }
    assert dados["contagens"]["modalidades"] == {"PRESENCIAL": 105}
    assert client.get(URL, params={"pagina": 999}).json()["itens"] == []


@pytest.mark.parametrize(
    "params",
    [
        {"carga_min": 5, "carga_max": 1},
        {"carga_min": 0},
        {"carga_max": "NaN"},
        {"data_inicio": "2028-02-01", "data_fim": "2028-01-01"},
        {"latitude": -15},
        {"latitude": 91, "longitude": -48},
        {"latitude": "NaN", "longitude": 0},
        {"raio_km": 5},
        {"ordem": "proximas"},
        {"causa_ids": -1},
        {"causa_ids": 999999},
    ],
)
def test_filtros_invalidos_retornam_422(client, params):
    assert client.get(URL, params=params).status_code == 422


def test_local_raio_e_ordem_excluem_coordenadas_ausentes(client, criar_vaga):
    perto = criar_vaga(
        latitude=Decimal("-15.8000000"), longitude=Decimal("-47.9000000")
    )
    criar_vaga(latitude=Decimal("-16.1000000"), longitude=Decimal("-48.2000000"))
    criar_vaga()
    resposta = client.get(
        URL,
        params={
            "latitude": -15.8,
            "longitude": -47.9,
            "raio_km": 5,
            "ordem": "proximas",
            "local": "BRASILIA",
            "carga_min": 1.25,
            "carga_max": 3,
        },
    )
    assert resposta.status_code == 200, resposta.text
    assert [v["id"] for v in resposta.json()["itens"]] == [perto.id]
    assert resposta.json()["itens"][0]["distancia_km"] == 0


def test_fim_de_semana_e_datas_usam_dias_de_brasilia(client, criar_vaga):
    cruza = criar_vaga(inicio="2028-01-08T02:30:00Z", fim="2028-01-08T03:30:00Z")
    somente_sexta = criar_vaga(
        inicio="2028-01-08T01:30:00Z", fim="2028-01-08T02:30:00Z"
    )
    fim_semana = client.get(URL, params={"fim_de_semana": True}).json()
    assert [v["id"] for v in fim_semana["itens"]] == [cruza.id]
    sexta = client.get(
        URL,
        params={
            "data_inicio": "2028-01-07",
            "data_fim": "2028-01-07",
        },
    ).json()
    assert {v["id"] for v in sexta["itens"]} == {cruza.id, somente_sexta.id}
    sabado = client.get(
        URL,
        params={
            "data_inicio": "2028-01-08",
            "data_fim": "2028-01-08",
        },
    ).json()
    assert [v["id"] for v in sabado["itens"]] == [cruza.id]


@pytest.mark.parametrize("campo", ["agenda_livre", "usar_preferencias"])
def test_filtros_privados_exigem_voluntario(client, contas, campo):
    assert client.get(URL, params={campo: True}).status_code == 401
    assert (
        client.get(
            URL, params={campo: True}, headers=headers(contas["organizacao"])
        ).status_code
        == 403
    )


@pytest.mark.parametrize(
    "status,ocupa",
    [
        (StatusCandidatura.PENDENTE, True),
        (StatusCandidatura.ACEITA, True),
        (StatusCandidatura.RECUSADA, False),
        (StatusCandidatura.CANCELADA, False),
    ],
)
def test_agenda_reutiliza_estados_ativos_e_permite_horarios_consecutivos(
    client, db, contas, criar_vaga, status, ocupa
):
    reservada = criar_vaga()
    conflito = criar_vaga(
        inicio="2028-01-03T10:00:00-03:00", fim="2028-01-03T12:00:00-03:00"
    )
    consecutiva = criar_vaga(
        inicio="2028-01-03T11:00:00-03:00", fim="2028-01-03T13:00:00-03:00"
    )
    db.add(
        Candidatura(
            vaga_id=reservada.id, voluntario_id=contas["voluntario"].id, status=status
        )
    )
    db.flush()
    dados = client.get(
        URL, params={"agenda_livre": True}, headers=headers(contas["voluntario"])
    ).json()
    ids = {v["id"] for v in dados["itens"]}
    assert consecutiva.id in ids
    assert (conflito.id not in ids) is ocupa
    # Preferência não é compromisso: a vaga só cabe no turno da manhã se não o cruza.
    contas["voluntario"].disponibilidade_semanal = [
        {"dia": "SEGUNDA", "periodo": "MANHA"},
    ]
    db.flush()
    preferidas = client.get(
        URL, params={"usar_preferencias": True}, headers=headers(contas["voluntario"])
    ).json()
    assert consecutiva.id not in {v["id"] for v in preferidas["itens"]}
    assert conflito.id in {v["id"] for v in preferidas["itens"]}


def test_nao_expoe_rascunhos_suspensas_ou_organizacao_inativa(
    client, db, contas, criar_vaga
):
    criar_vaga(status=StatusVaga.SUSPENSA)
    criar_vaga(status=StatusVaga.RASCUNHO)
    assert client.get(URL).json()["total"] == 0
    criar_vaga()
    contas["organizacao"].ativo = False
    db.flush()
    assert client.get(URL).json()["total"] == 0
