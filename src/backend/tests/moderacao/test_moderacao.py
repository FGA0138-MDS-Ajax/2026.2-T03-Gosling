from datetime import datetime
from decimal import Decimal

import pytest
from sqlalchemy import func, select

from app.candidaturas.models import Candidatura
from app.core.security import create_access_token, decode_access_token
from app.moderacao.models import DecisaoModeracao, Denuncia, RecursoModeracao
from app.notificacoes.models import Notificacao
from app.usuarios.models import Voluntario
from app.vagas.enums import Modalidade, Periodo, StatusVaga
from app.vagas.models import OcorrenciaVaga, Vaga

ADMIN = "/api/v1/admin"
PORTAL = "/api/v1/moderacao/recursos"
RELATO = {
    "motivo": "FRAUDE",
    "descricao": "A inscrição exige um pagamento não informado no anúncio.",
}
JUSTIFICATIVA = "Medida aplicada após análise do conteúdo e das informações recebidas."


def auth(conta):
    return {
        "Authorization": "Bearer " + create_access_token(conta.id, conta.perfil.value)
    }


@pytest.fixture
def vaga(db, contas):
    from app.usuarios.catalogos import Causa

    causa = db.scalar(select(Causa).where(Causa.codigo == "educacao"))
    item = Vaga(
        organizacao_id=contas["organizacao"].id,
        causa_id=causa.id,
        titulo="Oficina na comunidade",
        descricao="Atividade de leitura comunitária.",
        atividades="Organizar livros e ler histórias.",
        local="Brasília, DF",
        modalidade=Modalidade.PRESENCIAL,
        periodo=Periodo.MANHA,
        carga_horaria=Decimal("2.00"),
        numero_vagas=10,
        ocorrencias=[
            OcorrenciaVaga(
                inicio=datetime.fromisoformat("2028-01-03T09:00:00-03:00"),
                fim=datetime.fromisoformat("2028-01-03T11:00:00-03:00"),
            )
        ],
    )
    db.add(item)
    db.commit()
    return item


def denunciar(client, vaga, contas):
    resposta = client.post(
        f"/api/v1/vagas/{vaga.id}/denuncias",
        headers=auth(contas["voluntario"]),
        json=RELATO,
    )
    assert resposta.status_code == 201, resposta.text
    return resposta.json()


def decidir(client, vaga, contas, acao):
    resposta = client.post(
        f"{ADMIN}/denuncias/vagas/{vaga.id}/decisoes",
        headers=auth(contas["administrador"]),
        json={"acao": acao, "justificativa": JUSTIFICATIVA},
    )
    assert resposta.status_code == 201, resposta.text
    return resposta.json()


def acesso(client, conta):
    resposta = client.post(
        PORTAL + "/acesso", json={"email": conta.email, "senha": "SenhaDeTeste123!"}
    )
    assert resposta.status_code == 200, resposta.text
    return {"Authorization": "Bearer " + resposta.json()["access_token"]}


def recurso(client, decisao, credenciais):
    resposta = client.post(
        f"{PORTAL}/decisoes/{decisao['id']}",
        headers=credenciais,
        json={
            "justificativa": (
                "Corrigimos a divulgação e anexamos as explicações para análise."
            )
        },
    )
    assert resposta.status_code == 201, resposta.text
    return resposta.json()


def analisar(client, pedido, contas, resultado="DEFERIDO"):
    resposta = client.post(
        f"{ADMIN}/recursos/{pedido['id']}/analise",
        headers=auth(contas["administrador"]),
        json={
            "resultado": resultado,
            "justificativa": (
                "Documentação e esclarecimentos avaliados pela administração."
            ),
        },
    )
    assert resposta.status_code == 200, resposta.text
    return resposta.json()


def test_denuncia_autenticada_privada_e_sem_duplicacao(client, contas, vaga, db):
    url = f"/api/v1/vagas/{vaga.id}/denuncias"
    assert client.post(url, json=RELATO).status_code == 401
    assert (
        client.post(url, headers=auth(contas["organizacao"]), json=RELATO).status_code
        == 403
    )
    resultado = denunciar(client, vaga, contas)
    assert resultado["situacao"] == "PENDENTE"
    assert "denunciante_id" not in resultado
    assert (
        client.post(url, headers=auth(contas["voluntario"]), json=RELATO).status_code
        == 409
    )
    assert db.scalar(select(func.count(Denuncia.id))) == 1
    assert client.get(f"/api/v1/vagas/{vaga.id}").status_code == 200
    assert "denunc" not in client.get(f"/api/v1/vagas/{vaga.id}").text


@pytest.mark.parametrize("perfil", [None, "voluntario", "organizacao", "projeto"])
def test_restricoes_administrativas(client, contas, vaga, perfil):
    credenciais = auth(contas[perfil]) if perfil else {}
    esperado = 403 if perfil else 401
    assert client.get(ADMIN + "/denuncias", headers=credenciais).status_code == esperado
    assert (
        client.get(
            f"{ADMIN}/denuncias/vagas/{vaga.id}", headers=credenciais
        ).status_code
        == esperado
    )
    assert (
        client.post(
            f"{ADMIN}/denuncias/vagas/{vaga.id}/decisoes",
            headers=credenciais,
            json={"acao": "REMOVER_VAGA", "justificativa": JUSTIFICATIVA},
        ).status_code
        == esperado
    )
    assert client.get(ADMIN + "/recursos", headers=credenciais).status_code == esperado
    assert (
        client.post(
            ADMIN + "/recursos/1/analise",
            headers=credenciais,
            json={"resultado": "DEFERIDO", "justificativa": JUSTIFICATIVA},
        ).status_code
        == esperado
    )


def test_contagens_filtros_e_paginas_de_denuncias(client, contas, vaga, db, senha_hash):
    denunciar(client, vaga, contas)
    outro = Voluntario(
        nome="Outro denunciante", email="outro@example.com", senha_hash=senha_hash
    )
    db.add(outro)
    db.flush()
    assert (
        client.post(
            f"/api/v1/vagas/{vaga.id}/denuncias",
            headers=auth(outro),
            json={**RELATO, "motivo": "OUTRO"},
        ).status_code
        == 201
    )
    resposta = client.get(
        ADMIN + "/denuncias?por_pagina=1", headers=auth(contas["administrador"])
    )
    assert resposta.headers["Cache-Control"] == "no-store"
    item = resposta.json()["itens"][0]
    assert item["total_denuncias"] == item["pendentes"] == 2
    detalhe = client.get(
        f"{ADMIN}/denuncias/vagas/{vaga.id}?pagina=2&por_pagina=1",
        headers=auth(contas["administrador"]),
    ).json()
    assert detalhe["total"] == 2 and len(detalhe["denuncias"]) == 1
    assert detalhe["denuncias"][0]["denunciante_id"] == contas["voluntario"].id
    decidir(client, vaga, contas, "ARQUIVAR")
    assert (
        client.get(
            ADMIN + "/denuncias?pendentes=true", headers=auth(contas["administrador"])
        ).json()["total"]
        == 0
    )
    assert client.get(f"/api/v1/vagas/{vaga.id}").status_code == 200


@pytest.mark.parametrize("acao", ["SUSPENDER_VAGA", "REMOVER_VAGA"])
def test_medida_oculta_vaga_preserva_historico_e_admite_recurso(
    client, contas, vaga, db, acao
):
    db.add(Candidatura(voluntario_id=contas["voluntario"].id, vaga_id=vaga.id))
    db.flush()
    denunciar(client, vaga, contas)
    decisao = decidir(client, vaga, contas, acao)
    assert db.get(Vaga, vaga.id).status == StatusVaga.SUSPENSA
    assert client.get(f"/api/v1/vagas/{vaga.id}").status_code == 404
    assert client.get("/api/v1/vagas").json()["total"] == 0
    assert db.scalar(select(func.count(Candidatura.id))) == 1
    assert db.scalar(select(func.count(Denuncia.id))) == 1
    assert (
        client.put(
            f"/api/v1/vagas/{vaga.id}",
            headers=auth(contas["organizacao"]),
            json={"estado_vaga": "ABERTA"},
        ).status_code
        == 422
    )
    if acao == "REMOVER_VAGA":
        assert (
            client.put(
                f"/api/v1/vagas/{vaga.id}",
                headers=auth(contas["organizacao"]),
                json={"titulo": "Título alterado"},
            ).status_code
            == 409
        )
    credenciais = acesso(client, contas["organizacao"])
    minhas = client.get(PORTAL + "/decisoes", headers=credenciais)
    assert minhas.headers["Cache-Control"] == "no-store"
    assert "denunciante" not in minhas.text
    pedido = recurso(client, decisao, credenciais)
    assert analisar(client, pedido, contas)["situacao"] == "DEFERIDO"
    assert client.get(f"/api/v1/vagas/{vaga.id}").status_code == 200
    db.refresh(vaga)
    assert vaga.status_antes_moderacao is None and not vaga.removida_moderacao
    historico = db.get(DecisaoModeracao, decisao["id"])
    assert (
        historico.revogada_em and historico.revogada_por == contas["administrador"].id
    )
    assert db.scalar(select(func.count(Notificacao.id))) == 2


@pytest.mark.parametrize(
    "acao", ["BLOQUEAR_ORGANIZACAO", "SUSPENDER_ORGANIZACAO", "REMOVER_ORGANIZACAO"]
)
def test_conta_bloqueada_so_consegue_recorrer_e_token_nunca_serve_como_sessao(
    client, contas, vaga, db, acao
):
    normal = auth(contas["organizacao"])
    denunciar(client, vaga, contas)
    decisao = decidir(client, vaga, contas, acao)
    # A sessão continua válida, mas só para a tela de suspensão e o recurso.
    bloqueada = client.get("/api/v1/organizacoes/me", headers=normal)
    assert bloqueada.status_code == 403
    assert bloqueada.json()["detail"]["codigo"] == "CONTA_SUSPENSA"
    login = client.post(
        "/api/v1/auth/login",
        json={"email": contas["organizacao"].email, "senha": "SenhaDeTeste123!"},
    )
    assert login.status_code == 200 and login.json()["usuario"]["suspensa"] is True
    me = client.get("/api/v1/auth/me", headers=normal)
    assert me.status_code == 200 and me.json()["usuario"]["suspensa"] is True
    assert client.get("/api/v1/vagas").json()["total"] == 0
    credenciais = acesso(client, contas["organizacao"])
    payload = decode_access_token(credenciais["Authorization"][7:])
    assert payload["exp"] - payload["iat"] == 900
    for url in ("/api/v1/organizacoes/me", "/api/v1/auth/me", ADMIN + "/denuncias"):
        assert client.get(url, headers=credenciais).status_code == 401
    pedido = recurso(client, decisao, credenciais)
    analisar(client, pedido, contas)
    assert client.get("/api/v1/organizacoes/me", headers=credenciais).status_code == 401
    assert client.get("/api/v1/organizacoes/me", headers=normal).status_code == 200
    assert db.get(type(contas["organizacao"]), contas["organizacao"].id).ativo


def test_recursos_pertencem_apenas_ao_titular_e_sao_unicos(client, contas, vaga):
    denunciar(client, vaga, contas)
    decisao = decidir(client, vaga, contas, "SUSPENDER_VAGA")
    outra = acesso(client, contas["projeto"])
    assert client.get(PORTAL + "/decisoes", headers=outra).json()["total"] == 0
    assert (
        client.post(
            f"{PORTAL}/decisoes/{decisao['id']}",
            headers=outra,
            json={"justificativa": JUSTIFICATIVA},
        ).status_code
        == 404
    )
    credenciais = acesso(client, contas["organizacao"])
    pedido = recurso(client, decisao, credenciais)
    assert (
        client.post(
            f"{PORTAL}/decisoes/{decisao['id']}",
            headers=credenciais,
            json={"justificativa": JUSTIFICATIVA},
        ).status_code
        == 409
    )
    analisar(client, pedido, contas, "INDEFERIDO")
    assert client.get(f"/api/v1/vagas/{vaga.id}").status_code == 404
    assert (
        client.post(
            f"{ADMIN}/recursos/{pedido['id']}/analise",
            headers=auth(contas["administrador"]),
            json={"resultado": "DEFERIDO", "justificativa": JUSTIFICATIVA},
        ).status_code
        == 409
    )


def test_deferir_um_recurso_nao_revoga_outras_sancoes(client, contas, vaga):
    denunciar(client, vaga, contas)
    d1 = decidir(client, vaga, contas, "SUSPENDER_VAGA")
    d2 = decidir(client, vaga, contas, "REMOVER_VAGA")
    d3 = decidir(client, vaga, contas, "BLOQUEAR_ORGANIZACAO")
    d4 = decidir(client, vaga, contas, "SUSPENDER_ORGANIZACAO")
    credenciais = acesso(client, contas["organizacao"])
    analisar(client, recurso(client, d1, credenciais), contas)
    assert client.get(f"/api/v1/vagas/{vaga.id}").status_code == 404
    analisar(client, recurso(client, d3, credenciais), contas)
    assert (
        client.get(
            "/api/v1/organizacoes/me", headers=auth(contas["organizacao"])
        ).status_code
        == 403
    )
    analisar(client, recurso(client, d4, credenciais), contas)
    assert (
        client.get(
            "/api/v1/organizacoes/me", headers=auth(contas["organizacao"])
        ).status_code
        == 200
    )
    assert client.get(f"/api/v1/vagas/{vaga.id}").status_code == 404
    analisar(client, recurso(client, d2, credenciais), contas)
    assert client.get(f"/api/v1/vagas/{vaga.id}").status_code == 200


def test_revogacao_preserva_vaga_previamente_encerrada_e_conta_inativa(
    client, contas, vaga, db
):
    denunciar(client, vaga, contas)
    vaga.status = StatusVaga.ENCERRADA
    contas["organizacao"].ativo = False
    db.flush()
    d1 = decidir(client, vaga, contas, "SUSPENDER_VAGA")
    d2 = decidir(client, vaga, contas, "BLOQUEAR_ORGANIZACAO")
    credenciais = acesso(client, contas["organizacao"])
    analisar(client, recurso(client, d1, credenciais), contas)
    analisar(client, recurso(client, d2, credenciais), contas)
    db.refresh(vaga)
    db.refresh(contas["organizacao"])
    assert vaga.status == StatusVaga.ENCERRADA
    assert not contas["organizacao"].ativo
    assert client.get(PORTAL + "/decisoes", headers=credenciais).status_code == 401


@pytest.mark.parametrize(
    "dados",
    [
        {**RELATO, "descricao": " " * 20},
        {**RELATO, "descricao": "x" * 2001},
        {**RELATO, "motivo": "INVENTADO"},
        {**RELATO, "denunciante_id": 1},
    ],
)
def test_valida_relato(client, contas, vaga, dados):
    assert (
        client.post(
            f"/api/v1/vagas/{vaga.id}/denuncias",
            headers=auth(contas["voluntario"]),
            json=dados,
        ).status_code
        == 422
    )


@pytest.mark.parametrize("perfil", ["voluntario", "inativo", "administrador"])
def test_portal_exige_credencial_institucional(client, contas, perfil):
    assert (
        client.post(
            PORTAL + "/acesso",
            json={"email": contas[perfil].email, "senha": "SenhaDeTeste123!"},
        ).status_code
        == 401
    )


def test_portal_nega_token_normal_sem_escopo(client, contas):
    assert (
        client.get(
            PORTAL + "/decisoes", headers=auth(contas["organizacao"])
        ).status_code
        == 401
    )
    assert (
        client.get(
            PORTAL + "/decisoes", headers={"Authorization": "Bearer invalido"}
        ).status_code
        == 401
    )
    assert client.get(PORTAL + "/decisoes").status_code == 401


def test_operacoes_inexistentes_e_medida_duplicada(client, contas, vaga):
    admin = auth(contas["administrador"])
    assert (
        client.get(f"{ADMIN}/denuncias/vagas/{vaga.id}", headers=admin).status_code
        == 404
    )
    assert (
        client.post(
            f"{ADMIN}/denuncias/vagas/{vaga.id}/decisoes",
            headers=admin,
            json={"acao": "REMOVER_VAGA", "justificativa": JUSTIFICATIVA},
        ).status_code
        == 404
    )
    denunciar(client, vaga, contas)
    decidir(client, vaga, contas, "SUSPENDER_VAGA")
    assert (
        client.post(
            f"{ADMIN}/denuncias/vagas/{vaga.id}/decisoes",
            headers=admin,
            json={"acao": "SUSPENDER_VAGA", "justificativa": JUSTIFICATIVA},
        ).status_code
        == 409
    )
    assert (
        client.post(
            f"{ADMIN}/recursos/999999/analise",
            headers=admin,
            json={"resultado": "DEFERIDO", "justificativa": JUSTIFICATIVA},
        ).status_code
        == 404
    )


def test_recurso_e_decisao_sao_auditados_na_lista_administrativa(
    client, contas, vaga, db
):
    denunciar(client, vaga, contas)
    decisao = decidir(client, vaga, contas, "SUSPENDER_VAGA")
    pedido = recurso(client, decisao, acesso(client, contas["organizacao"]))
    resposta = client.get(
        ADMIN + "/recursos", headers=auth(contas["administrador"])
    ).json()
    assert resposta["total"] == 1
    assert resposta["itens"][0]["vaga_id"] == vaga.id
    assert resposta["itens"][0]["motivo_medida"] == JUSTIFICATIVA
    assert (
        db.get(RecursoModeracao, pedido["id"]).organizacao_id
        == contas["organizacao"].id
    )


def test_falha_no_aviso_reverte_medida_e_decisao(client, contas, vaga, db, monkeypatch):
    from app.moderacao.schemas import DecisaoRequest
    from app.moderacao.service import ModeracaoService

    denunciar(client, vaga, contas)

    def falhar(*args, **kwargs):
        raise RuntimeError("Falha de persistência simulada")

    monkeypatch.setattr("app.moderacao.service.registrar_notificacao", falhar)
    with pytest.raises(RuntimeError):
        ModeracaoService(db).decidir(
            vaga.id,
            contas["administrador"].id,
            DecisaoRequest(
                acao="BLOQUEAR_ORGANIZACAO",
                justificativa=JUSTIFICATIVA,
            ),
        )
    db.refresh(contas["organizacao"])
    assert contas["organizacao"].ativo
    assert db.scalar(select(func.count(DecisaoModeracao.id))) == 0
    assert db.scalar(select(Denuncia.situacao)) == "PENDENTE"


def test_falha_na_analise_reverte_revogacao(client, contas, vaga, db, monkeypatch):
    from app.moderacao.schemas import AnaliseRecursoRequest
    from app.moderacao.service import ModeracaoService

    denunciar(client, vaga, contas)
    decisao = decidir(client, vaga, contas, "SUSPENDER_VAGA")
    pedido = recurso(client, decisao, acesso(client, contas["organizacao"]))

    def falhar(*args, **kwargs):
        raise RuntimeError("Falha de persistência simulada")

    monkeypatch.setattr("app.moderacao.service.registrar_notificacao", falhar)
    with pytest.raises(RuntimeError):
        ModeracaoService(db).analisar(
            pedido["id"],
            contas["administrador"].id,
            AnaliseRecursoRequest(
                resultado="DEFERIDO",
                justificativa=JUSTIFICATIVA,
            ),
        )
    db.refresh(vaga)
    assert vaga.status == StatusVaga.SUSPENSA
    assert db.get(DecisaoModeracao, decisao["id"]).revogada_em is None
    assert db.get(RecursoModeracao, pedido["id"]).situacao == "PENDENTE"
