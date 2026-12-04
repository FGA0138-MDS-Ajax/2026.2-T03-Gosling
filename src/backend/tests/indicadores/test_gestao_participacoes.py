from decimal import Decimal

import pytest
from sqlalchemy import func, select

from app.candidaturas.models import Candidatura
from app.indicadores.models import ParticipacaoValidada
from app.vagas.models import OcorrenciaVaga
from tests.indicadores.conftest import headers


def alterar(client, inscricao, conta, situacao="ACEITA"):
    return client.put(
        f"/api/v1/candidaturas/{inscricao.id}/situacao",
        headers=headers(conta),
        json={"situacao": situacao},
    )


def validar(client, inscricao, conta, encontro, horas=1.25):
    return client.post(
        f"/api/v1/candidaturas/{inscricao.id}/participacoes",
        headers=headers(conta),
        json={
            "ocorrencia_id": encontro.id,
            "horas": horas,
            "observacao": "Presença conferida pelo responsável.",
        },
    )


def test_triagem_autorizada_capacidade_e_notificacao(
    client, db, contas, criar_vaga, candidatar
):
    vaga = criar_vaga(numero_vagas=1)
    primeira = candidatar(vaga)
    segunda = candidatar(vaga, pessoa=True)
    assert alterar(client, primeira, contas["projeto"]).status_code == 404
    assert alterar(client, primeira, contas["voluntario"]).status_code == 403
    assert alterar(client, primeira, contas["organizacao"]).status_code == 200
    assert (
        alterar(client, primeira, contas["organizacao"]).status_code == 200
    )  # Idempotente.
    cheia = alterar(client, segunda, contas["organizacao"])
    assert cheia.status_code == 409 and "ocupadas" in cheia.text
    dados = client.get(f"/api/v1/vagas/{vaga.id}").json()
    assert dados["vagas_ocupadas"] == 1 and dados["vagas_restantes"] == 0
    institucional = client.get(
        "/api/v1/organizacoes/me/vagas", headers=headers(contas["organizacao"])
    )
    item = institucional.json()["itens"][0]
    assert (
        item["capacidade_total"],
        item["vagas_ocupadas"],
        item["vagas_restantes"],
    ) == (1, 1, 0)
    assert item["proximo_encontro"] is not None
    assert client.put(
        f"/api/v1/vagas/{vaga.id}",
        headers=headers(contas["organizacao"]),
        json={"numero_vagas": 0},
    ).status_code in (409, 422)
    url = f"/api/v1/vagas/{vaga.id}/candidaturas"
    assert client.get(url, headers=headers(contas["projeto"])).status_code == 404
    lista = client.get(url + "?por_pagina=1", headers=headers(contas["organizacao"]))
    assert lista.status_code == 200 and lista.headers["Cache-Control"] == "no-store"
    assert lista.json()["total"] == 2 and len(lista.json()["itens"]) == 1
    assert "email" not in lista.text and "identificacao" not in lista.text
    assert client.get(url).status_code == 401
    avisos = client.get(
        "/api/v1/notificacoes/me", headers=headers(contas["voluntario"])
    ).json()
    assert avisos["itens"][0]["tipo"] == "SITUACAO_CANDIDATURA"
    assert db.get(Candidatura, segunda.id).status.value == "PENDENTE"


def test_recusa_e_cancelamento_liberam_capacidade_e_atualizam_agenda(
    client, contas, criar_vaga, candidatar
):
    vaga = criar_vaga()
    inscricao = candidatar(vaga)
    calendario = "/api/v1/voluntarios/me/calendario?inicio=2028-01-01&fim=2028-02-01"
    vol = headers(contas["voluntario"])
    assert len(client.get(calendario, headers=vol).json()) == 1
    assert (
        alterar(client, inscricao, contas["organizacao"], "RECUSADA").status_code == 200
    )
    assert client.get(calendario, headers=vol).json() == []
    assert alterar(client, inscricao, contas["organizacao"]).status_code == 409
    segunda = candidatar(criar_vaga())
    assert alterar(client, segunda, contas["organizacao"]).status_code == 200
    endpoint = f"/api/v1/candidaturas/{segunda.id}/cancelamento"
    assert client.post(endpoint, headers=vol).status_code == 200
    assert client.post(endpoint, headers=vol).status_code == 200
    assert client.get(calendario, headers=vol).json() == []
    assert (
        client.get("/api/v1/voluntarios/me/candidaturas", headers=vol).json()["total"]
        == 2
    )


def test_participacao_real_registra_horas_auditoria_e_preserva_historico(
    client, db, contas, criar_vaga, candidatar
):
    vaga = criar_vaga(
        inicio="2026-11-01T09:00:00-03:00", fim="2026-11-01T11:00:00-03:00"
    )
    inscricao = candidatar(vaga, "ACEITA")
    encontro = vaga.ocorrencias[0]
    assert validar(client, inscricao, contas["projeto"], encontro).status_code == 404
    assert (
        validar(client, inscricao, contas["organizacao"], encontro, 3).status_code
        == 422
    )
    resposta = validar(client, inscricao, contas["organizacao"], encontro)
    assert resposta.status_code == 201, resposta.text
    registro = resposta.json()
    assert (
        registro["horas"] == "1.25"
        and registro["validada_por"] == contas["organizacao"].id
    )
    assert registro["validada_em"] and registro["observacao"]
    assert (
        validar(client, inscricao, contas["organizacao"], encontro).status_code == 409
    )
    assert db.scalar(select(func.count(ParticipacaoValidada.id))) == 1
    assert (
        alterar(client, inscricao, contas["organizacao"], "RECUSADA").status_code == 409
    )
    assert (
        client.post(
            f"/api/v1/candidaturas/{inscricao.id}/cancelamento",
            headers=headers(contas["voluntario"]),
        ).status_code
        == 200
    )
    indicadores = client.get(
        "/api/v1/voluntarios/me/indicadores", headers=headers(contas["voluntario"])
    ).json()
    assert Decimal(indicadores["horas_validadas"]) == Decimal("1.25")
    gestao = client.get(
        f"/api/v1/vagas/{vaga.id}/gestao", headers=headers(contas["organizacao"])
    )
    assert gestao.json()["horarios_bloqueados"]
    edicao = client.put(
        f"/api/v1/vagas/{vaga.id}",
        headers=headers(contas["organizacao"]),
        json={
            "ocorrencias": [
                {
                    "inicio": "2026-11-02T09:00:00-03:00",
                    "fim": "2026-11-02T11:00:00-03:00",
                }
            ]
        },
    )
    assert edicao.status_code == 400
    assert db.get(OcorrenciaVaga, encontro.id) is not None
    assert db.scalar(select(func.count(ParticipacaoValidada.id))) == 1


def test_nao_valida_futuro_pendente_ou_encontro_de_outra_vaga(
    client, contas, criar_vaga, candidatar
):
    vaga = criar_vaga()
    inscricao = candidatar(vaga)
    assert (
        validar(
            client, inscricao, contas["organizacao"], vaga.ocorrencias[0]
        ).status_code
        == 409
    )
    assert alterar(client, inscricao, contas["organizacao"]).status_code == 200
    assert (
        validar(
            client, inscricao, contas["organizacao"], vaga.ocorrencias[0]
        ).status_code
        == 409
    )
    outra = criar_vaga(
        inicio="2026-11-01T09:00:00-03:00", fim="2026-11-01T11:00:00-03:00"
    )
    assert (
        validar(
            client, inscricao, contas["organizacao"], outra.ocorrencias[0]
        ).status_code
        == 422
    )


def test_nao_reduz_capacidade_abaixo_do_aceite(client, contas, criar_vaga, candidatar):
    vaga = criar_vaga(numero_vagas=3)
    candidatar(vaga, "ACEITA")
    candidatar(vaga, "ACEITA", pessoa=True)
    resposta = client.put(
        f"/api/v1/vagas/{vaga.id}",
        headers=headers(contas["organizacao"]),
        json={"numero_vagas": 1},
    )
    assert resposta.status_code == 409
    assert client.get(f"/api/v1/vagas/{vaga.id}").json()["capacidade_total"] == 3


@pytest.mark.parametrize("horas", [0, -1, True, 0.001, 100000])
def test_valida_precisao_e_limites_da_participacao(
    client, contas, criar_vaga, candidatar, horas
):
    vaga = criar_vaga(
        inicio="2026-11-01T09:00:00-03:00", fim="2026-11-01T11:00:00-03:00"
    )
    inscricao = candidatar(vaga, "ACEITA")
    assert (
        validar(
            client, inscricao, contas["organizacao"], vaga.ocorrencias[0], horas
        ).status_code
        == 422
    )


def test_minha_listagem_nao_retoma_candidaturas_de_outro_voluntario(
    client, contas, criar_vaga, candidatar
):
    vaga = criar_vaga()
    outra = candidatar(vaga, pessoa=True)
    vol = headers(contas["voluntario"])
    assert (
        client.get("/api/v1/voluntarios/me/candidaturas", headers=vol).json()["total"]
        == 0
    )
    assert (
        client.post(
            f"/api/v1/candidaturas/{outra.id}/cancelamento", headers=vol
        ).status_code
        == 404
    )


def test_contato_reservado_so_e_liberado_ao_candidato_aceito(
    client, contas, criar_vaga, candidatar
):
    vaga = criar_vaga()
    inscricao = candidatar(vaga)
    credenciais = headers(contas["voluntario"])
    endpoint = "/api/v1/voluntarios/me/candidaturas"
    assert (
        client.get(endpoint, headers=credenciais).json()["itens"][0][
            "contato_organizacao"
        ]
        is None
    )
    assert alterar(client, inscricao, contas["organizacao"]).status_code == 200
    contato = client.get(endpoint, headers=credenciais).json()["itens"][0][
        "contato_organizacao"
    ]
    assert contato["email"] == contas["organizacao"].email
    assert "senha_hash" not in contato and "cpf_responsavel" not in contato
    assert "contato_organizacao" not in client.get(f"/api/v1/vagas/{vaga.id}").json()


def test_historico_filtra_validadas_antes_da_paginacao(
    client, db, contas, criar_vaga, candidatar
):
    from app.indicadores.models import ParticipacaoValidada
    from datetime import UTC, datetime

    inscricao = candidatar(
        criar_vaga(inicio="2026-11-01T09:00:00-03:00", fim="2026-11-01T11:00:00-03:00"),
        "ACEITA",
    )
    encontro = db.get(Candidatura, inscricao.id).vaga.ocorrencias[0]
    db.add(
        ParticipacaoValidada(
            candidatura_id=inscricao.id,
            ocorrencia_id=encontro.id,
            horas=Decimal("1.00"),
            validada_em=datetime.now(UTC),
            validada_por=contas["organizacao"].id,
        )
    )
    db.commit()
    for _ in range(22):
        candidatar(criar_vaga())
    resposta = client.get(
        "/api/v1/voluntarios/me/candidaturas?somente_validadas=true&por_pagina=1",
        headers=headers(contas["voluntario"]),
    )
    assert resposta.status_code == 200
    assert (
        resposta.json()["total"] == 1
        and resposta.json()["itens"][0]["id"] == inscricao.id
    )


def test_lista_do_voluntario_filtra_a_vaga_consultada(
    client, contas, criar_vaga, candidatar
):
    vaga = criar_vaga()
    inscricao = candidatar(vaga, "CANCELADA")
    candidatar(criar_vaga())
    candidatar(vaga, pessoa=True)
    credenciais = headers(contas["voluntario"])
    endpoint = "/api/v1/voluntarios/me/candidaturas?vaga_id="
    dados = client.get(endpoint + str(vaga.id), headers=credenciais).json()
    assert dados["total"] == 1
    assert (dados["itens"][0]["id"], dados["itens"][0]["situacao"]) == (
        inscricao.id,
        "CANCELADA",
    )
    sem_inscricao = client.get(endpoint + str(criar_vaga().id), headers=credenciais)
    assert sem_inscricao.json()["itens"] == []
    assert client.get(endpoint + "0", headers=credenciais).status_code == 422
