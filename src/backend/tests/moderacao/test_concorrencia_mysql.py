"""Moderação concorrente usa conexões e bloqueios reais no MySQL de teste."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.main import app
from app.moderacao.models import DecisaoModeracao
from app.moderacao.service import ModeracaoService
from app.usuarios.models import Organizacao, Usuario, Voluntario
from tests.vagas.test_concorrencia_candidatura_mysql import (
    HORARIO_ORIGINAL,
    URL_BANCO,
    cenario as cenario,
    disputar,
    pausar_apos_bloqueio,
)

pytestmark = pytest.mark.skipif(
    not URL_BANCO.startswith("mysql"), reason="Exige MySQL com conexões independentes."
)
MOTIVO = "Análise administrativa da atividade e dos relatos recebidos."


def preparar(cenario):
    ong = cenario.criar_conta(Organizacao, "Ong")
    vol = cenario.criar_conta(Voluntario, "Voluntario")
    admin = cenario.criar_conta(Usuario, "Admin")
    vaga_id = cenario.publicar(ong, "Vaga denunciada", HORARIO_ORIGINAL)
    resposta = TestClient(app).post(
        f"/api/v1/vagas/{vaga_id}/denuncias",
        headers=vol["headers"],
        json={"motivo": "FRAUDE", "descricao": MOTIVO},
    )
    assert resposta.status_code == 201, resposta.text
    return ong, admin, vaga_id


def decidir(vaga_id, admin, acao):
    return lambda: TestClient(app).post(
        f"/api/v1/admin/denuncias/vagas/{vaga_id}/decisoes",
        headers=admin["headers"],
        json={"acao": acao, "justificativa": MOTIVO},
    )


def test_mesma_medida_concorrente_so_e_registrada_uma_vez(cenario, monkeypatch):
    _, admin, vaga_id = preparar(cenario)
    chamada = decidir(vaga_id, admin, "SUSPENDER_VAGA")
    respostas = disputar(
        cenario.engine,
        pausar_apos_bloqueio(monkeypatch, ModeracaoService, "_bloquear_alvos"),
        chamada,
        chamada,
    )
    assert [r.status_code for r in respostas] == [201, 409]
    with Session(cenario.engine) as db:
        assert (
            db.scalar(
                select(func.count(DecisaoModeracao.id)).where(
                    DecisaoModeracao.vaga_id == vaga_id
                )
            )
            == 1
        )


@pytest.mark.parametrize("analise_primeiro", [True, False])
def test_recurso_concorrente_nao_desfaz_novo_bloqueio(
    cenario, monkeypatch, analise_primeiro
):
    ong, admin, vaga_id = preparar(cenario)
    decisao = decidir(vaga_id, admin, "BLOQUEAR_ORGANIZACAO")()
    assert decisao.status_code == 201, decisao.text
    from app.core.security import create_access_token
    from app.moderacao.service import ESCOPO_RECURSO

    token = create_access_token(ong["id"], "ORGANIZACAO", escopo=ESCOPO_RECURSO)
    recurso = TestClient(app).post(
        f"/api/v1/moderacao/recursos/decisoes/{decisao.json()['id']}",
        headers={"Authorization": "Bearer " + token},
        json={"justificativa": MOTIVO},
    )
    assert recurso.status_code == 201, recurso.text
    nova_medida = decidir(vaga_id, admin, "SUSPENDER_ORGANIZACAO")

    def analisar():
        return TestClient(app).post(
            f"/api/v1/admin/recursos/{recurso.json()['id']}/analise",
            headers=admin["headers"],
            json={"resultado": "DEFERIDO", "justificativa": MOTIVO},
        )

    primeira, segunda = (
        (analisar, nova_medida) if analise_primeiro else (nova_medida, analisar)
    )
    respostas = disputar(
        cenario.engine,
        pausar_apos_bloqueio(monkeypatch, ModeracaoService, "_bloquear_alvos"),
        primeira,
        segunda,
    )
    assert sorted(r.status_code for r in respostas) == [200, 201]
    with Session(cenario.engine) as db:
        assert not db.get(Organizacao, ong["id"]).ativo
        assert (
            db.scalar(
                select(func.count(DecisaoModeracao.id)).where(
                    DecisaoModeracao.organizacao_id == ong["id"],
                    DecisaoModeracao.revogada_em.is_(None),
                )
            )
            == 1
        )
