from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.candidaturas.gestao import GestaoCandidaturasService
from app.candidaturas.models import Candidatura
from app.indicadores.models import ParticipacaoValidada
from app.main import app
from app.usuarios.models import Organizacao, Voluntario
from tests.vagas.test_concorrencia_candidatura_mysql import (
    URL_BANCO,
    cenario as cenario,
    disputar,
    pausar_apos_bloqueio,
)

pytestmark = pytest.mark.skipif(
    not URL_BANCO.startswith("mysql"),
    reason="Capacidade e validação concorrentes exigem MySQL.",
)


def preparar(cenario):
    ong = cenario.criar_conta(Organizacao, "Ong")
    pessoa = cenario.criar_conta(Voluntario, "Voluntario")
    primeiro_inicio = datetime.now(UTC).replace(microsecond=0) + timedelta(days=1)
    ocorrencias = [
        {"inicio": inicio.isoformat(), "fim": (inicio + timedelta(hours=2)).isoformat()}
        for inicio in (primeiro_inicio, primeiro_inicio + timedelta(days=1))
    ]
    vaga_id = cenario.publicar(
        ong,
        "Atividade com capacidade limitada",
        ocorrencias[0],
        numero_vagas=1,
        ocorrencias=ocorrencias,
    )
    resposta = TestClient(app).post(
        f"/api/v1/vagas/{vaga_id}/candidaturas", headers=pessoa["headers"]
    )
    assert resposta.status_code == 201, resposta.text
    return ong, pessoa, vaga_id, resposta.json()["id"]


def aceitar(ong, candidatura_id):
    return lambda: TestClient(app).put(
        f"/api/v1/candidaturas/{candidatura_id}/situacao",
        headers=ong["headers"],
        json={"situacao": "ACEITA"},
    )


def test_aceites_simultaneos_nao_excedem_capacidade(cenario, monkeypatch):
    ong, _, vaga_id, primeira = preparar(cenario)
    outra = cenario.criar_conta(Voluntario, "Segunda")
    segunda = TestClient(app).post(
        f"/api/v1/vagas/{vaga_id}/candidaturas", headers=outra["headers"]
    )
    assert segunda.status_code == 201
    respostas = disputar(
        cenario.engine,
        pausar_apos_bloqueio(monkeypatch, GestaoCandidaturasService, "_bloquear"),
        aceitar(ong, primeira),
        aceitar(ong, segunda.json()["id"]),
    )
    assert [r.status_code for r in respostas] == [200, 409]
    with Session(cenario.engine) as db:
        assert (
            db.scalar(
                select(func.count(Candidatura.id)).where(
                    Candidatura.vaga_id == vaga_id, Candidatura.status == "ACEITA"
                )
            )
            == 1
        )


def test_duas_validacoes_nao_duplicam_horas(cenario, monkeypatch):
    ong, _, vaga_id, candidatura = preparar(cenario)
    assert aceitar(ong, candidatura)().status_code == 200
    encontro = (
        TestClient(app)
        .get(f"/api/v1/vagas/{vaga_id}/candidaturas", headers=ong["headers"])
        .json()["encontros"][0]
    )
    depois_do_encontro = datetime.fromisoformat(encontro["fim"]) + timedelta(seconds=1)

    class RelogioAposEncontro(datetime):
        @classmethod
        def now(cls, tz=None):
            return depois_do_encontro.astimezone(tz)

    monkeypatch.setattr("app.candidaturas.gestao.datetime", RelogioAposEncontro)

    def validar():
        return TestClient(app).post(
            f"/api/v1/candidaturas/{candidatura}/participacoes",
            headers=ong["headers"],
            json={"ocorrencia_id": encontro["id"], "horas": 1.25},
        )

    respostas = disputar(
        cenario.engine,
        pausar_apos_bloqueio(monkeypatch, GestaoCandidaturasService, "_bloquear"),
        validar,
        validar,
        tabela="voluntarios",
    )
    assert [r.status_code for r in respostas] == [201, 409]
    with Session(cenario.engine) as db:
        assert (
            db.scalar(
                select(func.count(ParticipacaoValidada.id)).where(
                    ParticipacaoValidada.candidatura_id == candidatura
                )
            )
            == 1
        )
