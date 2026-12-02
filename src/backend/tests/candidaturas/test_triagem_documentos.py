from io import BytesIO

from reportlab.pdfgen.canvas import Canvas

from tests.candidaturas.test_criar_candidatura import (
    autenticar,
    criar_vaga,
    endpoint_candidatura,
)


def pdf_ficticio():
    saida = BytesIO()
    documento = Canvas(saida)
    documento.drawString(50, 700, "Documento fictício de candidatura")
    documento.save()
    return saida.getvalue()


def test_triagem_mostra_perfil_documentos_e_contato_so_apos_aceite(
    client, contas, db, tmp_path, monkeypatch
):
    monkeypatch.setenv("UPLOAD_DIR", str(tmp_path))
    pessoa = contas["voluntario"]
    pessoa.cidade, pessoa.estado, pessoa.telefone = "Gama", "DF", "61999990000"
    pessoa.biografia = "Gosto de ensinar matemática."
    db.commit()
    ong = autenticar(client, "ong@example.com")
    voluntario = autenticar(client, "voluntario@example.com")
    vaga_id = criar_vaga(client, ong, documentos_exigidos=[{"nome": "Identidade"}])
    arquivo = pdf_ficticio()
    inscricao = client.post(
        endpoint_candidatura(vaga_id),
        headers=voluntario,
        data={"documentos_exigidos": ["0"]},
        files=[("arquivos", ("rg.pdf", arquivo, "application/pdf"))],
    )
    assert inscricao.status_code == 201, inscricao.text
    candidatura_id = inscricao.json()["id"]

    item = client.get(f"/api/v1/vagas/{vaga_id}/candidaturas", headers=ong).json()[
        "itens"
    ][0]
    perfil = item["voluntario"]
    assert (perfil["cidade"], perfil["estado"]) == ("Gama", "DF")
    assert perfil["biografia"] == "Gosto de ensinar matemática."
    assert "email" not in perfil and "telefone" not in perfil
    documento = item["documentos"][0]
    assert documento["nome"] == "Identidade"

    url = f"/api/v1/candidaturas/{candidatura_id}/documentos/{documento['id']}"
    baixado = client.get(url, headers=ong)
    assert baixado.status_code == 200
    assert baixado.content == arquivo
    assert baixado.headers["content-type"] == "application/pdf"
    assert baixado.headers["cache-control"] == "no-store"
    assert "Identidade.pdf" in baixado.headers["content-disposition"]
    assert client.get(url, headers=voluntario).status_code == 200
    # Outra organização e a administração não participam da candidatura (LGPD).
    for email in ("projeto@example.com", "admin@example.com"):
        assert client.get(url, headers=autenticar(client, email)).status_code == 404
    assert client.get(url).status_code == 401

    aceite = client.put(
        f"/api/v1/candidaturas/{candidatura_id}/situacao",
        headers=ong,
        json={"situacao": "ACEITA"},
    )
    assert aceite.status_code == 200, aceite.text
    contato = aceite.json()["voluntario"]
    assert (contato["email"], contato["telefone"]) == (
        "voluntario@example.com",
        "61999990000",
    )
