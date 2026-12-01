from datetime import UTC, datetime
from decimal import Decimal

import pytest
from sqlalchemy import select

from app.indicadores.models import ParticipacaoValidada
from app.usuarios.catalogos import Causa
from app.vagas.enums import StatusVaga
from tests.indicadores.conftest import headers

PUBLICOS = "/api/v1/indicadores/publicos"
VOL = "/api/v1/voluntarios/me/indicadores"
ORG = "/api/v1/organizacoes/me/indicadores"


def test_conta_todo_o_catalogo_e_contas_sem_vagas(client, db, contas, criar_vaga):
    for _ in range(105):
        criar_vaga()
    criar_vaga(status=StatusVaga.RASCUNHO)
    criar_vaga(status=StatusVaga.SUSPENSA)
    criar_vaga(status=StatusVaga.ENCERRADA)
    resposta = client.get(PUBLICOS)
    assert resposta.status_code == 200, resposta.text
    dados = resposta.json()
    assert dados["vagas_abertas"] == 105
    assert sum(dados["contagens_por_causa"].values()) == 105
    assert dados["organizacoes_verificadas"] == 2  # Inclui o projeto sem vagas.
    assert dados["voluntarios_ativos"] == 1  # Não inclui conta inativa nem admin.
    assert dados["encontros_previstos"] == 105
    assert Decimal(dados["horas_ofertadas"]) == 210
    assert Decimal(dados["horas_validadas"]) == 0
    assert client.get("/api/v1/vagas?por_pagina=100").json()["total"] == 105
    contas["organizacao"].ativo = False
    db.commit()
    dados = client.get(PUBLICOS).json()
    assert dados["vagas_abertas"] == 0 and dados["organizacoes_verificadas"] == 1


def test_capacidade_deriva_somente_de_aceitas_e_muda_com_cancelamento(
    client, contas, criar_vaga, candidatar
):
    vaga = criar_vaga()
    aceita = candidatar(vaga, "ACEITA")
    candidatar(vaga, "ACEITA", pessoa=True)
    candidatar(vaga, "PENDENTE", pessoa=True)
    candidatar(vaga, "CANCELADA", pessoa=True)
    candidatar(vaga, "RECUSADA", pessoa=True)
    dados = client.get(f"/api/v1/vagas/{vaga.id}").json()
    assert (
        dados["capacidade_total"],
        dados["vagas_ocupadas"],
        dados["vagas_restantes"],
    ) == (5, 2, 3)
    assert (
        client.post(
            f"/api/v1/candidaturas/{aceita.id}/cancelamento",
            headers=headers(contas["voluntario"]),
        ).status_code
        == 200
    )
    assert client.get(f"/api/v1/vagas/{vaga.id}").json()["vagas_restantes"] == 4


def test_horas_planejadas_aceitas_e_validadas_tem_fontes_distintas(
    client, db, contas, criar_vaga, candidatar
):
    vaga = criar_vaga(
        inicio="2026-11-30T23:30:00-03:00", fim="2026-12-01T01:30:00-03:00"
    )
    inscricao = candidatar(vaga, "ACEITA")
    db.add(
        ParticipacaoValidada(
            candidatura_id=inscricao.id,
            ocorrencia_id=vaga.ocorrencias[0].id,
            horas=Decimal("1.25"),
            validada_por=contas["organizacao"].id,
            validada_em=datetime.now(UTC),
        )
    )
    db.commit()
    credenciais = headers(contas["voluntario"])
    dados = client.get(VOL, headers=credenciais).json()
    assert Decimal(dados["horas_previstas"]) == Decimal(dados["horas_aceitas"]) == 2
    assert Decimal(dados["horas_validadas"]) == Decimal("1.25")
    assert dados["horas_por_mes"] == {"2026-12": "1.25"}
    assert dados["atividades_validadas"] == dados["organizacoes_com_participacao"] == 1
    novembro = client.get(
        VOL + "?inicio=2026-11-30&fim=2026-11-30", headers=credenciais
    ).json()
    assert Decimal(novembro["horas_aceitas"]) == Decimal("0.50")
    assert Decimal(novembro["horas_validadas"]) == 0
    dezembro = client.get(
        VOL + "?inicio=2026-12-01&fim=2026-12-01", headers=credenciais
    ).json()
    assert Decimal(dezembro["horas_aceitas"]) == Decimal("1.50")
    assert Decimal(dezembro["horas_validadas"]) == Decimal("1.25")
    institucional = client.get(ORG, headers=headers(contas["organizacao"]))
    assert institucional.headers["Cache-Control"] == "no-store"
    assert Decimal(institucional.json()["horas_validadas"]) == Decimal("1.25")
    assert (
        client.get(ORG, headers=headers(contas["projeto"])).json()["horas_validadas"]
        == "0.00"
    )


@pytest.mark.parametrize("url,perfil", [(VOL, "voluntario"), (ORG, "organizacao")])
def test_agregados_privados_autorizam_apenas_o_proprio_perfil(
    client, contas, url, perfil
):
    assert client.get(url).status_code == 401
    outro = "organizacao" if perfil == "voluntario" else "voluntario"
    assert client.get(url, headers=headers(contas[outro])).status_code == 403
    resposta = client.get(url, headers=headers(contas[perfil]))
    assert (
        resposta.status_code == 200 and resposta.headers["Cache-Control"] == "no-store"
    )
    assert "email" not in resposta.text and "identificacao" not in resposta.text
    assert (
        client.get(
            url + "?voluntario_id=999", headers=headers(contas[perfil])
        ).status_code
        == 422
    )


@pytest.mark.parametrize(
    "consulta", ["inicio=2026-12-02&fim=2026-12-01", "inicio=ontem", "fim=9999-12-31"]
)
def test_valida_intervalos(client, consulta):
    assert client.get(PUBLICOS + "?" + consulta).status_code == 422


def test_recomendacoes_buscam_todo_catalogo_e_explicam_criterios_reais(
    client, db, contas, criar_vaga
):
    ambiente = db.scalar(select(Causa).where(Causa.codigo == "meio-ambiente"))
    primeira = criar_vaga(causa_id=ambiente.id)
    for _ in range(101):
        criar_vaga(inicio="2028-01-04T09:00:00-03:00", fim="2028-01-04T11:00:00-03:00")
    conta = contas["voluntario"]
    conta.causa_ids = [ambiente.id]
    conta.disponibilidade_semanal = [{"dia": "SEGUNDA", "periodo": "MANHA"}]
    db.commit()
    resposta = client.get(
        "/api/v1/voluntarios/me/recomendacoes", headers=headers(conta)
    )
    assert resposta.status_code == 200, resposta.text
    assert resposta.json()["itens"][0]["vaga"]["id"] == primeira.id
    assert resposta.json()["itens"][0]["criterios"] == ["CAUSA", "DIAS_E_TURNOS"]
    assert "percentual" not in resposta.json()["itens"][0]


def test_preencimento_e_ingresso_vem_da_conta_e_regra_unica(client, db, contas):
    conta = contas["voluntario"]
    conta.criado_em = datetime(2025, 4, 7, 12, 0)
    db.commit()
    resposta = client.get("/api/v1/voluntarios/me", headers=headers(conta)).json()
    assert resposta["percentual_preenchimento"] == 13
    assert resposta["criado_em"] == "2025-04-07T12:00:00Z"
    conta.identificacao = "52998224725"
    conta.telefone = "61999990000"
    conta.cidade = "Brasília"
    conta.estado = "DF"
    conta.causas = ["Educação"]
    conta.disponibilidades = ["DIA:SEGUNDA", "PERIODO:MANHA", "CARGA_HORARIA:4"]
    db.commit()
    resposta = client.get("/api/v1/voluntarios/me", headers=headers(conta)).json()
    assert (
        resposta["percentual_preenchimento"] == 100
        and resposta["campos_pendentes"] == []
    )
    assert (
        client.put(
            "/api/v1/voluntarios/me",
            headers=headers(conta),
            json={"percentual_preenchimento": 100},
        ).status_code
        == 422
    )


def test_indicador_publico_institucional_nao_expoe_totais_de_outras_contas(
    client, contas, criar_vaga
):
    criar_vaga()
    resposta = client.get(f"/api/v1/organizacoes/{contas['projeto'].id}/indicadores")
    assert resposta.status_code == 200 and resposta.json()["vagas_abertas"] == 0
    assert resposta.json()["voluntarios_ativos"] is None
    assert "email" not in resposta.text
    assert client.get("/api/v1/organizacoes/999999/indicadores").status_code == 404
