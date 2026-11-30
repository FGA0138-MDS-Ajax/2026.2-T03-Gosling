from datetime import datetime, timedelta
from io import BytesIO
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest
from fastapi.testclient import TestClient
from reportlab.pdfgen.canvas import Canvas
from sqlalchemy import event, select

from app.candidaturas.enums import STATUS_ATIVOS, StatusCandidatura
from app.candidaturas.models import Candidatura, DocumentoCandidatura
from app.core.security import create_access_token
from tests.candidaturas.test_criar_candidatura import criar_vaga, endpoint_candidatura

BASE = datetime.now(ZoneInfo("America/Sao_Paulo")).replace(
    hour=22, minute=0, second=0, microsecond=0
) + timedelta(days=30)
DOCUMENTOS = [{"nome": "Identidade"}, {"nome": "Termo"}]


def encontro(inicio, fim):
    return {
        "inicio": (BASE + timedelta(hours=inicio)).isoformat(),
        "fim": (BASE + timedelta(hours=fim)).isoformat(),
    }


@pytest.fixture
def headers(contas, jwt_secret):
    return {
        nome: {
            "Authorization": (
                f"Bearer {create_access_token(conta.id, conta.perfil.value)}"
            )
        }
        for nome, conta in contas.items()
    }


@pytest.fixture
def pdf():
    saida = BytesIO()
    documento = Canvas(saida)
    documento.drawString(50, 700, "Documento fictício de candidatura")
    documento.save()
    return saida.getvalue()


@pytest.fixture
def pasta(tmp_path, monkeypatch):
    monkeypatch.setenv("UPLOAD_DIR", str(tmp_path))
    return tmp_path / "candidaturas"


def enviar(client, vaga_id, headers, pdf):
    return client.post(
        endpoint_candidatura(vaga_id),
        headers=headers,
        data={"documentos_exigidos": ["0", "1"]},
        files=[
            ("arquivos", ("identidade.pdf", pdf, "application/pdf")),
            ("arquivos", ("termo.pdf", pdf, "application/pdf")),
        ],
    )


@pytest.mark.parametrize("status_existente", list(StatusCandidatura))
@pytest.mark.parametrize(
    "inicio,fim,sobrepoe",
    [
        (-1, 1, True),
        (3, 5, True),
        (0, 4, True),
        (1, 3, True),
        (-1, 5, True),
        (-1, 0, False),
        (4, 5, False),
        (24, 26, False),
    ],
    ids=[
        "parcial-antes",
        "parcial-depois",
        "igual",
        "contida-meia-noite",
        "contem",
        "consecutiva-antes",
        "consecutiva-depois",
        "outro-dia",
    ],
)
def test_sobreposicoes_e_status_nao_deixam_efeitos_parciais(
    client, db, contas, headers, pasta, pdf, status_existente, inicio, fim, sobrepoe
):
    existente = criar_vaga(client, headers["organizacao"], ocorrencias=[encontro(0, 4)])
    db.add(
        Candidatura(
            vaga_id=existente,
            voluntario_id=contas["voluntario"].id,
            status=status_existente,
        )
    )
    db.commit()
    nova = criar_vaga(
        client,
        headers["organizacao"],
        ocorrencias=[encontro(inicio, fim)],
        documentos_exigidos=DOCUMENTOS,
    )

    resposta = enviar(client, nova, headers["voluntario"], pdf)
    bloqueada = sobrepoe and status_existente in STATUS_ATIVOS
    assert resposta.status_code == (409 if bloqueada else 201), resposta.text
    candidaturas = db.scalars(select(Candidatura)).all()
    documentos = db.scalars(select(DocumentoCandidatura)).all()
    if bloqueada:
        detalhe = resposta.json()["detail"]
        assert detalhe["codigo"] == "CONFLITO_HORARIO"
        assert detalhe["mensagem"]
        assert len(detalhe["conflitos"]) == 1
        conflito = detalhe["conflitos"][0]
        assert conflito["vaga_id"] == existente
        assert conflito["titulo_vaga"] == "Vaga para candidatura"
        for campo in ("inicio", "fim"):
            assert datetime.fromisoformat(conflito[campo]) == (
                datetime.fromisoformat(encontro(0, 4)[campo])
            )
        assert "comprovante" not in resposta.json()
        assert len(candidaturas) == 1
        assert documentos == []
        assert not pasta.exists()
    else:
        assert len(candidaturas) == 2
        assert len(documentos) == 2
        assert resposta.json()["comprovante"]["codigo"]
        assert {item.name for item in pasta.iterdir()} == {
            documento.arquivo for documento in documentos
        }
        assert all((pasta / doc.arquivo).read_bytes() == pdf for doc in documentos)


@pytest.mark.parametrize("indice_existente", [0, 1])
@pytest.mark.parametrize("indice_novo", [0, 1])
def test_compara_todas_as_ocorrencias(
    client, db, contas, headers, pasta, pdf, indice_existente, indice_novo
):
    horarios = [encontro(0, 4), encontro(24, 28)]
    existente = criar_vaga(client, headers["organizacao"], ocorrencias=horarios)
    db.add(Candidatura(vaga_id=existente, voluntario_id=contas["voluntario"].id))
    db.commit()
    deslocamento = 24 * indice_existente
    conflitante = encontro(deslocamento + 1, deslocamento + 2)
    novos = (
        [conflitante, encontro(48, 50)]
        if indice_novo == 0
        else [encontro(-24, -22), conflitante]
    )
    nova = criar_vaga(
        client,
        headers["organizacao"],
        ocorrencias=novos,
        documentos_exigidos=DOCUMENTOS,
    )

    resposta = enviar(client, nova, headers["voluntario"], pdf)

    assert resposta.status_code == 409, resposta.text
    conflitos = resposta.json()["detail"]["conflitos"]
    assert len(conflitos) == 1
    assert conflitos[0]["vaga_id"] == existente
    assert datetime.fromisoformat(conflitos[0]["inicio"]) == (
        datetime.fromisoformat(horarios[indice_existente]["inicio"])
    )
    assert len(db.scalars(select(Candidatura)).all()) == 1
    assert db.scalars(select(DocumentoCandidatura)).all() == []
    assert not pasta.exists()


@pytest.mark.parametrize("falha", ["segundo-arquivo", "antes-commit"])
def test_falha_real_no_fluxo_reverte_banco_arquivos_e_permite_nova_tentativa(
    client, db, headers, pasta, pdf, monkeypatch, falha
):
    anterior = criar_vaga(
        client,
        headers["organizacao"],
        ocorrencias=[encontro(0, 4)],
        documentos_exigidos=DOCUMENTOS,
    )
    salva = enviar(client, anterior, headers["voluntario"], pdf)
    assert salva.status_code == 201, salva.text
    arquivos_anteriores = {item.name: item.read_bytes() for item in pasta.iterdir()}
    nova = criar_vaga(
        client,
        headers["organizacao"],
        ocorrencias=[encontro(24, 28)],
        documentos_exigidos=DOCUMENTOS,
    )
    tentativa = {}

    def registrar_tentativa():
        candidatura = db.scalar(select(Candidatura).where(Candidatura.vaga_id == nova))
        assert candidatura is not None
        tentativa["id"] = candidatura.id
        novos = set(pasta.iterdir()) - {pasta / nome for nome in arquivos_anteriores}
        assert novos
        assert all(caminho.read_bytes() == pdf for caminho in novos)

    def falhar_antes_commit(sessao):
        sessao.flush()
        registrar_tentativa()
        assert len(sessao.scalars(select(DocumentoCandidatura)).all()) == 4
        raise RuntimeError("Falha injetada após o flush e antes do commit")

    abrir = Path.open

    def falhar_segundo_arquivo(caminho, mode="r", *args, **kwargs):
        if caminho.parent == pasta and mode == "xb":
            novos = set(pasta.iterdir()) - {
                pasta / nome for nome in arquivos_anteriores
            }
            if novos:
                registrar_tentativa()
                raise OSError("Falha injetada na gravação do segundo documento")
        return abrir(caminho, mode, *args, **kwargs)

    with monkeypatch.context() as alteracoes:
        if falha == "antes-commit":
            event.listen(db, "before_commit", falhar_antes_commit)
        else:
            alteracoes.setattr(Path, "open", falhar_segundo_arquivo)
        try:
            with TestClient(client.app, raise_server_exceptions=False) as api:
                resposta = enviar(api, nova, headers["voluntario"], pdf)
        finally:
            if falha == "antes-commit":
                event.remove(db, "before_commit", falhar_antes_commit)

    assert resposta.status_code == 500, resposta.text
    assert "comprovante" not in resposta.text
    assert tentativa.get("id") is not None
    assert [item.id for item in db.scalars(select(Candidatura)).all()] == [
        salva.json()["id"]
    ]
    assert len(db.scalars(select(DocumentoCandidatura)).all()) == 2
    assert {
        item.name: item.read_bytes() for item in pasta.iterdir()
    } == arquivos_anteriores
    assert (
        client.get(
            f"/api/v1/candidaturas/{tentativa['id']}/comprovante",
            headers=headers["voluntario"],
        ).status_code
        == 404
    )
    assert (
        client.get(
            f"/api/v1/candidaturas/{salva.json()['id']}/comprovante",
            headers=headers["voluntario"],
        ).status_code
        == 200
    )

    repetida = enviar(client, nova, headers["voluntario"], pdf)
    assert repetida.status_code == 201, repetida.text
    assert len(db.scalars(select(Candidatura)).all()) == 2
    documentos = db.scalars(select(DocumentoCandidatura)).all()
    assert len(documentos) == 4
    assert {item.name for item in pasta.iterdir()} == {
        doc.arquivo for doc in documentos
    }
