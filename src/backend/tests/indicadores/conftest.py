from datetime import datetime
from decimal import Decimal
from uuid import uuid4

import pytest
from sqlalchemy import select

from app.candidaturas.enums import StatusCandidatura
from app.candidaturas.models import Candidatura
from app.core.security import create_access_token
from app.usuarios.catalogos import Causa
from app.usuarios.models import Voluntario
from app.vagas.enums import Modalidade, Periodo
from app.vagas.models import OcorrenciaVaga, Vaga


def headers(conta):
    return {
        "Authorization": "Bearer " + create_access_token(conta.id, conta.perfil.value)
    }


@pytest.fixture
def criar_vaga(db, contas):
    causa = db.scalar(select(Causa).where(Causa.codigo == "educacao"))

    def criar(
        inicio="2028-01-03T09:00:00-03:00", fim="2028-01-03T11:00:00-03:00", **campos
    ):
        vaga = Vaga(
            organizacao_id=contas["organizacao"].id,
            causa_id=causa.id,
            titulo="Atividade na comunidade",
            descricao="Atividade comunitária de leitura.",
            atividades="Organizar os livros e apoiar a comunidade.",
            local="Brasília, DF",
            modalidade=Modalidade.PRESENCIAL,
            periodo=Periodo.MANHA,
            carga_horaria=Decimal("2.00"),
            numero_vagas=5,
            ocorrencias=[
                OcorrenciaVaga(
                    inicio=datetime.fromisoformat(inicio),
                    fim=datetime.fromisoformat(fim),
                )
            ],
        )
        for nome, valor in campos.items():
            setattr(vaga, nome, valor)
        db.add(vaga)
        db.commit()
        return vaga

    return criar


@pytest.fixture
def candidatar(db, contas, senha_hash):
    def criar(vaga, situacao="PENDENTE", pessoa=None):
        if pessoa is True:
            pessoa = Voluntario(
                nome="Outra pessoa",
                email=f"pessoa-{uuid4().hex}@example.com",
                senha_hash=senha_hash,
            )
            db.add(pessoa)
            db.flush()
        pessoa = pessoa or contas["voluntario"]
        candidatura = Candidatura(
            vaga_id=vaga.id, voluntario_id=pessoa.id, status=StatusCandidatura(situacao)
        )
        db.add(candidatura)
        db.commit()
        return candidatura

    return criar
