from app.candidaturas.models import Candidatura
from app.usuarios.models import Voluntario
from tests.moderacao.test_moderacao import ADMIN, JUSTIFICATIVA, RELATO, analisar, auth

pytest_plugins = ["tests.moderacao.test_moderacao"]
RECURSO = {"justificativa": "Houve um engano: não participei da situação relatada."}


def candidatura(db, vaga, conta):
    item = Candidatura(vaga_id=vaga.id, voluntario_id=conta.id)
    db.add(item)
    db.commit()
    return item


def denunciar_candidato(client, contas, inscricao, conta="organizacao"):
    return client.post(
        f"/api/v1/candidaturas/{inscricao.id}/denuncias",
        headers=auth(contas[conta]),
        json=RELATO,
    )


def decidir_voluntario(client, contas, voluntario, acao="SUSPENDER_VOLUNTARIO"):
    return client.post(
        f"{ADMIN}/denuncias/voluntarios/{voluntario.id}/decisoes",
        headers=auth(contas["administrador"]),
        json={"acao": acao, "justificativa": JUSTIFICATIVA},
    )


def test_organizacao_denuncia_somente_candidatos_das_proprias_vagas(
    client, db, contas, vaga
):
    inscricao = candidatura(db, vaga, contas["voluntario"])
    assert denunciar_candidato(client, contas, inscricao).status_code == 201
    assert denunciar_candidato(client, contas, inscricao).status_code == 409
    assert denunciar_candidato(client, contas, inscricao, "projeto").status_code == 404
    perfil_errado = denunciar_candidato(client, contas, inscricao, "voluntario")
    assert perfil_errado.status_code == 403
    admin = auth(contas["administrador"])
    lista = client.get(ADMIN + "/denuncias/voluntarios?pendentes=true", headers=admin)
    item = lista.json()["itens"][0]
    assert lista.json()["total"] == 1
    assert (item["voluntario_id"], item["pendentes"]) == (contas["voluntario"].id, 1)
    detalhe = client.get(
        f"{ADMIN}/denuncias/voluntarios/{contas['voluntario'].id}", headers=admin
    ).json()
    assert detalhe["denuncias"][0]["denunciante_id"] == contas["organizacao"].id
    url = ADMIN + "/denuncias/voluntarios"
    assert client.get(url, headers=auth(contas["organizacao"])).status_code == 403
    # Denúncias de contas não entram na lista de vagas denunciadas.
    assert client.get(ADMIN + "/denuncias", headers=admin).json()["total"] == 0


def test_suspensao_leva_o_voluntario_ao_recurso_e_o_deferimento_devolve_o_acesso(
    client, db, contas, vaga
):
    voluntario = contas["voluntario"]
    normal = auth(voluntario)
    denunciar_candidato(client, contas, candidatura(db, vaga, voluntario))
    resposta = decidir_voluntario(client, contas, voluntario)
    assert resposta.status_code == 201, resposta.text
    decisao = resposta.json()
    assert (decisao["voluntario_id"], decisao["vaga_id"]) == (voluntario.id, None)
    assert decidir_voluntario(client, contas, voluntario).status_code == 409

    login = client.post(
        "/api/v1/auth/login",
        json={"email": voluntario.email, "senha": "SenhaDeTeste123!"},
    )
    assert login.status_code == 200 and login.json()["usuario"]["suspensa"] is True
    bloqueada = client.get("/api/v1/voluntarios/me", headers=normal)
    assert bloqueada.status_code == 403
    assert bloqueada.json()["detail"]["codigo"] == "CONTA_SUSPENSA"
    decisoes = client.get("/api/v1/moderacao/me/decisoes", headers=normal).json()
    assert [item["id"] for item in decisoes["itens"]] == [decisao["id"]]

    url = f"/api/v1/moderacao/me/decisoes/{decisao['id']}/recurso"
    pedido = client.post(url, headers=normal, json=RECURSO)
    assert pedido.status_code == 201, pedido.text
    assert client.post(url, headers=normal, json=RECURSO).status_code == 409
    recursos = client.get(ADMIN + "/recursos", headers=auth(contas["administrador"]))
    recebido = recursos.json()["itens"][0]
    assert (recebido["voluntario_id"], recebido["organizacao_id"]) == (
        voluntario.id,
        None,
    )
    analisar(client, pedido.json(), contas)
    assert client.get("/api/v1/voluntarios/me", headers=normal).status_code == 200
    conta = db.get(Voluntario, voluntario.id)
    assert conta.ativo and conta.ativo_antes_moderacao is None


def test_decisao_de_outra_conta_nao_aparece_nem_admite_recurso(
    client, db, contas, vaga
):
    denunciar_candidato(client, contas, candidatura(db, vaga, contas["voluntario"]))
    decisao = decidir_voluntario(client, contas, contas["voluntario"]).json()
    outra = auth(contas["organizacao"])
    assert client.get("/api/v1/moderacao/me/decisoes", headers=outra).json()[
        "total"
    ] == 0
    url = f"/api/v1/moderacao/me/decisoes/{decisao['id']}/recurso"
    assert client.post(url, headers=outra, json=RECURSO).status_code == 404
    admin = auth(contas["administrador"])
    assert client.get("/api/v1/moderacao/me/decisoes", headers=admin).status_code == 403


def test_arquivar_nao_suspende_e_acoes_de_vaga_nao_valem_para_conta(
    client, db, contas, vaga
):
    voluntario = contas["voluntario"]
    denunciar_candidato(client, contas, candidatura(db, vaga, voluntario))
    assert decidir_voluntario(client, contas, voluntario, "ARQUIVAR").status_code == 201
    perfil = client.get("/api/v1/voluntarios/me", headers=auth(voluntario))
    assert perfil.status_code == 200
    detalhe = client.get(
        f"{ADMIN}/denuncias/voluntarios/{voluntario.id}",
        headers=auth(contas["administrador"]),
    ).json()
    assert detalhe["denuncias"][0]["situacao"] == "ARQUIVADA"
    assert (
        decidir_voluntario(client, contas, voluntario, "SUSPENDER_VAGA").status_code
        == 422
    )
    assert decidir_voluntario(client, contas, contas["inativo"]).status_code == 404


def test_nova_denuncia_e_aceita_depois_que_a_anterior_e_analisada(
    client, db, contas, vaga
):
    voluntario = contas["voluntario"]
    inscricao = candidatura(db, vaga, voluntario)
    assert denunciar_candidato(client, contas, inscricao).status_code == 201
    repetida = denunciar_candidato(client, contas, inscricao)
    assert repetida.status_code == 409 and "em análise" in repetida.json()["detail"]
    assert decidir_voluntario(client, contas, voluntario, "ARQUIVAR").status_code == 201
    assert denunciar_candidato(client, contas, inscricao).status_code == 201
    lista = client.get(
        ADMIN + "/denuncias/voluntarios?pendentes=true",
        headers=auth(contas["administrador"]),
    ).json()
    item = lista["itens"][0]
    assert (item["total_denuncias"], item["pendentes"]) == (2, 1)
