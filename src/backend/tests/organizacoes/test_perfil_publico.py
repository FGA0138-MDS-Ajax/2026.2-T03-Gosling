import io
import os
import time

import pytest
from PIL import Image
from sqlalchemy import select

from app.core.limpeza_midia import limpar_imagens_orfas
from app.core.security import create_access_token
from app.usuarios.catalogos import Causa
from app.usuarios.models import Organizacao
from app.midias.models import ArquivoMidia

URL = "/api/v1/organizacoes"
CADASTRO_ONG = {
    "nome": "Instituto novo",
    "razao_social": "Instituto novo de educação",
    "cnpj": "11222333000181",
    "email": "novo@example.com",
    "area_atuacao": "Educação",
    "endereco": "Rua de exemplo, 100",
    "responsavel": "Pessoa responsável",
    "telefone": "61999999999",
    "senha": "SenhaDeTeste123!",
    "consentimento_termos": True,
}


def auth(conta):
    token = create_access_token(conta.id, conta.perfil.value)
    return {"Authorization": f"Bearer {token}"}


def test_perfil_publico_exclui_dados_reservados_e_preserva_legado(client, contas):
    conta = contas["organizacao"]
    conta.responsavel = "Responsável privado"
    conta.telefone = "5511987654321"
    conta.endereco = "Endereço reservado do responsável"
    conta.area_atuacao = "Educação"
    resposta = client.get(f"{URL}/{conta.id}")
    assert resposta.status_code == 200, resposta.text
    publico = resposta.json()
    assert publico["nome"] == conta.nome
    assert publico["causas"][0]["nome"] == "Educação"
    assert publico["homologada"] is True
    assert publico["homologada_em"] is None
    assert publico["origem_homologacao"] is None
    assert publico["email_publico"] is None
    assert publico["telefone_publico"] is None
    assert publico["galeria"] == []
    assert (
        not {
            "email",
            "telefone",
            "responsavel",
            "endereco",
            "localizacao",
            "cnpj",
            "senha_hash",
            "consentimento_termos",
        }
        & publico.keys()
    )
    assert conta.email not in resposta.text


@pytest.mark.parametrize("campo", ["ativo", "homologada"])
def test_perfil_indisponivel_e_inexistente_retornam_404(client, contas, campo):
    conta = contas["organizacao"]
    setattr(conta, campo, False)
    assert client.get(f"{URL}/{conta.id}").status_code == 404
    assert client.get(f"{URL}/999999999").status_code == 404


def test_edicao_parcial_preserva_telefone_legado_e_contatos(client, db, contas):
    conta = contas["organizacao"]
    conta.telefone = "5511987654321"
    db.commit()
    resposta = client.patch(
        f"{URL}/me", headers=auth(conta), json={"descricao": "Descrição atualizada"}
    )
    assert resposta.status_code == 200, resposta.text
    assert resposta.headers["cache-control"] == "no-store"
    assert resposta.json()["telefone"] == "5511987654321"
    assert resposta.json()["email"] == conta.email
    db.refresh(conta)
    assert conta.telefone == "5511987654321"
    assert conta.descricao == "Descrição atualizada"


def test_canais_publicos_sao_explicitos_e_podem_ser_removidos(client, contas):
    conta = contas["organizacao"]
    canais = {
        "email_publico": "institucional@example.com",
        "telefone_publico": "(61) 99999-9999",
        "site": "https://example.com/ong",
        "instagram": "https://www.instagram.com/ong/",
    }
    resposta = client.patch(f"{URL}/me", headers=auth(conta), json=canais)
    assert resposta.status_code == 200, resposta.text
    publico = client.get(f"{URL}/{conta.id}").json()
    assert publico["email_publico"] == canais["email_publico"]
    assert publico["telefone_publico"] == "61999999999"
    assert publico["site"] == canais["site"]
    assert publico["instagram"] == canais["instagram"]
    assert (
        client.patch(
            f"{URL}/me", headers=auth(conta), json=dict.fromkeys(canais)
        ).status_code
        == 200
    )
    assert client.get(f"{URL}/{conta.id}").json()["email_publico"] is None


@pytest.mark.parametrize(
    "campo,valor",
    [
        ("site", "javascript:alert(1)"),
        ("site", "http://example.com"),
        ("site", "https://usuario:senha@example.com"),
        ("instagram", "https://example.com/instagram"),
        ("telefone_publico", "123"),
        ("email_publico", "sem-email"),
        ("causa_ids", [True]),
        ("nome", None),
        ("homologada", False),
        ("homologada_em", "2026-11-29T00:00:00Z"),
        ("tipo", "PROJETO_SOCIAL"),
        ("id", 123),
    ],
)
def test_edicao_recusa_campos_invalidos_ou_controlados_pelo_servidor(
    client, contas, campo, valor
):
    resposta = client.patch(
        f"{URL}/me", headers=auth(contas["organizacao"]), json={campo: valor}
    )
    assert resposta.status_code == 422, resposta.text


def test_edicao_exige_titular_e_nao_altera_outra_organizacao(client, db, contas):
    projeto = contas["projeto"]
    assert client.patch(f"{URL}/me", json={"descricao": "Alteração"}).status_code == 401
    assert (
        client.patch(
            f"{URL}/me",
            headers=auth(contas["voluntario"]),
            json={"descricao": "Alteração"},
        ).status_code
        == 403
    )
    assert (
        client.patch(
            f"{URL}/me",
            headers=auth(projeto),
            json={"descricao": "Descrição do projeto"},
        ).status_code
        == 200
    )
    db.refresh(contas["organizacao"])
    assert contas["organizacao"].descricao is None
    assert projeto.tipo.value == "PROJETO_SOCIAL"


def test_causas_vem_do_catalogo_e_recusa_duplicadas_ou_inativas(client, db, contas):
    conta = contas["organizacao"]
    causa = db.scalar(select(Causa).where(Causa.codigo == "educacao"))
    resposta = client.patch(
        f"{URL}/me", headers=auth(conta), json={"causa_ids": [causa.id]}
    )
    assert resposta.status_code == 200, resposta.text
    assert resposta.json()["area_atuacao"] == causa.nome
    assert resposta.json()["causa_ids"] == [causa.id]
    db.commit()
    inativa = Causa(
        nome="Causa desativada", nome_normalizado="causa desativada", ativo=False
    )
    db.add(inativa)
    db.commit()
    for ids in ([causa.id, causa.id], [999999999], [inativa.id]):
        assert (
            client.patch(
                f"{URL}/me", headers=auth(conta), json={"causa_ids": ids}
            ).status_code
            == 422
        )


def test_cadastro_registra_aprovacao_automatica_sem_inventar_revisao_humana(client):
    resposta = client.post(URL, json=CADASTRO_ONG)
    assert resposta.status_code == 201, resposta.text
    conta = resposta.json()
    assert conta["homologada"] is True
    assert conta["homologada_em"].endswith("Z")
    assert conta["origem_homologacao"] == "AUTOMATICA"
    publico = client.get(f"{URL}/{conta['id']}").json()
    assert publico["homologada_em"] == conta["homologada_em"]
    assert publico["origem_homologacao"] == "AUTOMATICA"


def test_novo_cadastro_nao_adota_arquivo_de_uma_conta_removida(
    client, db, tmp_path, monkeypatch
):
    monkeypatch.setenv("UPLOAD_DIR", str(tmp_path))
    nome = "a" * 32 + ".webp"
    caminho = tmp_path / nome
    Image.new("RGB", (400, 400), "teal").save(caminho, format="WEBP")
    db.add(
        ArquivoMidia(
            arquivo=nome,
            titular_id=None,
            uso="LOGO",
            nome="Logo anterior",
            formato="image/webp",
            tamanho_bytes=caminho.stat().st_size,
            largura=400,
            altura=400,
        )
    )
    db.commit()
    resposta = client.post(
        URL, json={**CADASTRO_ONG, "logo_url": f"/api/v1/midia/{nome}"}
    )
    assert resposta.status_code == 422, resposta.text
    assert (
        db.scalar(select(Organizacao).where(Organizacao.email == CADASTRO_ONG["email"]))
        is None
    )


def test_midias_tem_titular_uso_visibilidade_e_limpeza_corretos(
    client, db, contas, tmp_path, monkeypatch
):
    monkeypatch.setenv("UPLOAD_DIR", str(tmp_path))
    conta = contas["organizacao"]
    conteudo = io.BytesIO()
    Image.new("RGB", (1600, 600), "teal").save(conteudo, format="PNG")
    urls = {}
    for uso in ("logo", "capa", "galeria"):
        upload = client.post(
            f"{URL}/me/midia/{uso}",
            headers={**auth(conta), "Content-Type": "image/png"},
            content=conteudo.getvalue(),
        )
        assert upload.status_code == 201, upload.text
        urls[uso] = upload.json()["url"]
        assert client.get(urls[uso]).status_code == 404
    assert (
        client.patch(
            f"{URL}/me",
            headers=auth(contas["projeto"]),
            json={"logo_url": urls["logo"]},
        ).status_code
        == 422
    )
    assert (
        client.patch(
            f"{URL}/me", headers=auth(conta), json={"logo_url": urls["capa"]}
        ).status_code
        == 422
    )
    resposta = client.patch(
        f"{URL}/me",
        headers=auth(conta),
        json={
            "logo_url": urls["logo"],
            "capa_url": urls["capa"],
            "galeria": [urls["galeria"]],
        },
    )
    assert resposta.status_code == 200, resposta.text
    for url in urls.values():
        assert client.get(url).status_code == 200
        antigo = time.time() - 2 * 24 * 60 * 60
        os.utime(tmp_path / url.rsplit("/", 1)[1], (antigo, antigo))
    assert limpar_imagens_orfas(db) == 0
    assert (
        client.patch(
            f"{URL}/me",
            headers=auth(conta),
            json={"logo_url": None, "capa_url": None, "galeria": []},
        ).status_code
        == 200
    )
    for url in urls.values():
        assert client.get(url).status_code == 404
    assert limpar_imagens_orfas(db) == 3
