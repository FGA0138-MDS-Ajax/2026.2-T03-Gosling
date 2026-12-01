"""Aviso à organização quando a candidatura é confirmada (RF16, issue #44)."""

from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import event, func, select

from app.candidaturas import router as candidaturas_router
from app.candidaturas.models import Candidatura
from app.core.security import create_access_token
from app.notificacoes.models import Notificacao
from app.notificacoes.service import registrar_notificacao
from app.usuarios.models import Organizacao
from tests.candidaturas.test_criar_candidatura import (
    criar_vaga,
    endpoint_candidatura,
    payload_vaga,
)

URL = "/api/v1/notificacoes"


def token(conta) -> dict:
    return {
        "Authorization": f"Bearer {create_access_token(conta.id, conta.perfil.value)}"
    }


@pytest.fixture
def headers(contas, jwt_secret):
    return {nome: token(conta) for nome, conta in contas.items()}


@pytest.fixture
def emails(monkeypatch):
    """Substitui o envio real e registra o estado do banco no momento do envio."""
    enviados = []
    monkeypatch.setattr(
        candidaturas_router, "enviar_email", lambda email: enviados.append(email)
    )
    return enviados


def em_dias(dias: int) -> list[dict]:
    inicio = datetime.now(UTC).replace(microsecond=0) + timedelta(days=dias)
    return [
        {
            "inicio": inicio.isoformat(),
            "fim": (inicio + timedelta(hours=2)).isoformat(),
        }
    ]


def avisos(db, destinatario_id=None):
    consulta = select(Notificacao)
    if destinatario_id is not None:
        consulta = consulta.where(Notificacao.destinatario_id == destinatario_id)
    return db.scalars(consulta).all()


def test_candidatura_confirmada_avisa_somente_a_organizacao_dona(
    client, db, contas, headers, emails
):
    vaga_id = criar_vaga(client, headers["organizacao"], titulo="Mutirão de leitura")

    resposta = client.post(endpoint_candidatura(vaga_id), headers=headers["voluntario"])

    assert resposta.status_code == 201, resposta.text
    [aviso] = avisos(db)
    assert aviso.destinatario_id == contas["organizacao"].id
    assert aviso.tipo == "NOVA_CANDIDATURA"
    assert "Mutirão de leitura" in aviso.mensagem
    assert aviso.link == "/organizacao/vagas"
    assert aviso.lida_em is None
    # O aviso não revela quem se candidatou: o contato só é liberado na triagem.
    assert contas["voluntario"].nome not in aviso.mensagem
    assert contas["voluntario"].email not in aviso.mensagem

    [email] = emails
    assert email.destinatario == contas["organizacao"].email
    assert email.assunto == "Nova candidatura: Mutirão de leitura"
    assert "http://localhost:8080/organizacao/vagas" in email.corpo
    assert contas["voluntario"].email not in email.corpo


def test_email_e_disparado_somente_depois_do_commit(client, db, headers, monkeypatch):
    vaga_id = criar_vaga(client, headers["organizacao"])
    confirmado = []

    def registrar_commit(sessao):
        confirmado.append(True)

    momentos = []
    monkeypatch.setattr(
        candidaturas_router,
        "enviar_email",
        lambda email: momentos.append(bool(confirmado)),
    )
    event.listen(db, "after_commit", registrar_commit)
    try:
        resposta = client.post(
            endpoint_candidatura(vaga_id), headers=headers["voluntario"]
        )
    finally:
        event.remove(db, "after_commit", registrar_commit)

    assert resposta.status_code == 201, resposta.text
    assert momentos == [True]


@pytest.mark.parametrize("cenario", ["duplicada", "encerrada", "conflito"])
def test_candidatura_recusada_nao_cria_aviso_nem_email(
    client, db, contas, headers, emails, cenario
):
    vaga_id = criar_vaga(client, headers["organizacao"])
    if cenario == "duplicada":
        assert (
            client.post(
                endpoint_candidatura(vaga_id), headers=headers["voluntario"]
            ).status_code
            == 201
        )
    elif cenario == "encerrada":
        assert (
            client.put(
                f"/api/v1/vagas/{vaga_id}",
                json={"estado_vaga": "ENCERRADA"},
                headers=headers["organizacao"],
            ).status_code
            == 200
        )
    else:
        # Outra vaga no mesmo horário, já com candidatura do voluntário.
        ocupada = criar_vaga(
            client,
            headers["organizacao"],
            ocorrencias=payload_vaga()["ocorrencias"],
        )
        assert (
            client.post(
                endpoint_candidatura(ocupada), headers=headers["voluntario"]
            ).status_code
            == 201
        )
    antes, emails_antes = len(avisos(db)), len(emails)

    resposta = client.post(endpoint_candidatura(vaga_id), headers=headers["voluntario"])

    assert resposta.status_code in (400, 409), resposta.text
    assert len(avisos(db)) == antes
    assert len(emails) == emails_antes


def test_falha_antes_do_commit_desfaz_candidatura_e_aviso(client, db, headers, emails):
    vaga_id = criar_vaga(client, headers["organizacao"])

    def falhar(sessao):
        sessao.flush()
        assert sessao.scalar(select(func.count(Notificacao.id))) == 1
        raise RuntimeError("Falha injetada antes do commit")

    event.listen(db, "before_commit", falhar)
    try:
        with TestClient(client.app, raise_server_exceptions=False) as api:
            resposta = api.post(
                endpoint_candidatura(vaga_id), headers=headers["voluntario"]
            )
    finally:
        event.remove(db, "before_commit", falhar)

    assert resposta.status_code == 500
    assert db.scalar(select(func.count(Candidatura.id))) == 0
    assert avisos(db) == []
    assert emails == []


def test_falha_no_envio_nao_afeta_a_candidatura(client, db, headers, monkeypatch):
    vaga_id = criar_vaga(client, headers["organizacao"])

    def smtp_indisponivel(*args, **kwargs):
        raise OSError("Servidor SMTP fora do ar")

    monkeypatch.setenv("SMTP_HOST", "smtp.invalido.teste")
    monkeypatch.setenv("SMTP_REMETENTE", "avisos@volunja.teste")
    monkeypatch.setattr("smtplib.SMTP", smtp_indisponivel)

    resposta = client.post(endpoint_candidatura(vaga_id), headers=headers["voluntario"])

    assert resposta.status_code == 201, resposta.text
    assert db.scalar(select(func.count(Candidatura.id))) == 1
    assert len(avisos(db)) == 1


def test_titular_lista_e_marca_os_proprios_avisos(client, contas, headers, emails):
    for dias in (30, 31, 32):
        vaga_id = criar_vaga(client, headers["organizacao"], ocorrencias=em_dias(dias))
        resposta = client.post(
            endpoint_candidatura(vaga_id), headers=headers["voluntario"]
        )
        assert resposta.status_code == 201, resposta.text

    lista = client.get(f"{URL}/me", headers=headers["organizacao"])
    assert lista.status_code == 200, lista.text
    assert lista.headers["Cache-Control"] == "no-store"
    corpo = lista.json()
    assert corpo["total"] == corpo["total_nao_lidas"] == 3
    ids = [item["id"] for item in corpo["itens"]]
    assert ids == sorted(ids, reverse=True)
    primeiro = corpo["itens"][0]
    assert primeiro["lida"] is False

    assert corpo["tem_mais"] is False
    pagina = client.get(
        f"{URL}/me",
        params={"por_pagina": 2, "antes_de": ids[1]},
        headers=headers["organizacao"],
    ).json()
    assert [item["id"] for item in pagina["itens"]] == ids[2:]
    assert pagina["tem_mais"] is False

    lido = client.post(
        f"{URL}/{primeiro['id']}/leitura", headers=headers["organizacao"]
    )
    assert lido.status_code == 200, lido.text
    assert lido.json()["lida"] is True
    repetido = client.post(
        f"{URL}/{primeiro['id']}/leitura", headers=headers["organizacao"]
    )
    assert repetido.json()["lida_em"] == lido.json()["lida_em"]

    pendentes = client.get(
        f"{URL}/me", params={"nao_lidas": True}, headers=headers["organizacao"]
    ).json()
    assert pendentes["total"] == pendentes["total_nao_lidas"] == 2
    assert primeiro["id"] not in [item["id"] for item in pendentes["itens"]]

    todas = client.post(f"{URL}/me/leitura", headers=headers["organizacao"])
    assert todas.json() == {"marcadas": 2}
    final = client.get(f"{URL}/me", headers=headers["organizacao"]).json()
    assert final["total"] == 3
    assert final["total_nao_lidas"] == 0


def test_aviso_novo_entre_paginas_nao_repete_nem_pula_itens(
    client, db, contas, headers
):
    organizacao_id = contas["organizacao"].id
    for numero in range(5):
        registrar_notificacao(
            db,
            destinatario_id=organizacao_id,
            tipo="TESTE",
            titulo=f"Aviso {numero}",
            mensagem="Aviso de teste.",
        )
    db.commit()
    originais = sorted((aviso.id for aviso in avisos(db)), reverse=True)

    def pagina(**params):
        resposta = client.get(
            f"{URL}/me",
            params={"por_pagina": 2, **params},
            headers=headers["organizacao"],
        )
        assert resposta.status_code == 200, resposta.text
        return resposta.json()

    primeira = pagina()
    assert primeira["tem_mais"] is True
    vistos = [item["id"] for item in primeira["itens"]]

    # Chega um aviso novo antes de o titular pedir a próxima página.
    registrar_notificacao(
        db,
        destinatario_id=organizacao_id,
        tipo="TESTE",
        titulo="Aviso novo",
        mensagem="Aviso de teste.",
    )
    db.commit()

    atual = primeira
    while atual["tem_mais"] and len(vistos) < 20:
        atual = pagina(antes_de=vistos[-1])
        vistos += [item["id"] for item in atual["itens"]]

    assert vistos == originais
    assert atual["total"] == 6


def test_avisos_sao_isolados_entre_contas(client, db, contas, headers, emails):
    vaga_id = criar_vaga(client, headers["organizacao"])
    assert (
        client.post(
            endpoint_candidatura(vaga_id), headers=headers["voluntario"]
        ).status_code
        == 201
    )
    [aviso] = avisos(db)
    outra = Organizacao(nome="Outra ONG", email="outra@example.com", senha_hash="hash")
    db.add(outra)
    db.commit()

    for intruso in (token(outra), headers["voluntario"]):
        assert client.get(f"{URL}/me", headers=intruso).json()["total"] == 0
        assert (
            client.post(f"{URL}/{aviso.id}/leitura", headers=intruso).status_code == 404
        )
        assert client.post(f"{URL}/me/leitura", headers=intruso).json() == {
            "marcadas": 0
        }
    db.refresh(aviso)
    assert aviso.lida_em is None


def test_avisos_exigem_sessao(client):
    assert client.get(f"{URL}/me").status_code == 401
    assert client.post(f"{URL}/1/leitura").status_code == 401
    assert client.post(f"{URL}/me/leitura").status_code == 401
