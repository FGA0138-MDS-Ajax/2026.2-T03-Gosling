from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.auth.schemas import LoginRequest, SessaoResponse
from app.core.database import get_db
from app.core.errors import AcessoNegadoError, NaoAutenticadoError
from app.dependencies import bearer, get_sessao, get_sessao_titular, require_perfil
from app.moderacao.schemas import (
    AcessoRecurso,
    AnaliseRecursoRequest,
    DecisaoPublica,
    DecisaoRequest,
    DecisaoVoluntarioRequest,
    DenunciaPublica,
    DenunciaRequest,
    DetalheDenuncias,
    DetalheVoluntarioDenunciado,
    ListaDecisoes,
    ListaDenuncias,
    ListaRecursos,
    ListaVoluntariosDenunciados,
    RecursoPublico,
    RecursoRequest,
)
from app.moderacao.service import ModeracaoService
from app.usuarios.enums import Perfil
from app.usuarios.schemas import UsuarioPublico

router = APIRouter(tags=["Denúncias e moderação"])
Banco = Annotated[Session, Depends(get_db)]
Admin = Annotated[UsuarioPublico, Depends(require_perfil(Perfil.ADMINISTRADOR))]
Pagina = Annotated[int, Query(ge=1)]
Tamanho = Annotated[int, Query(ge=1, le=100)]


def titular_recurso(
    db: Banco,
    response: Response,
    credenciais: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> int:
    response.headers["Cache-Control"] = "no-store"
    if not credenciais:
        raise NaoAutenticadoError()
    return ModeracaoService(db).titular_recurso(credenciais.credentials)


TitularRecurso = Annotated[int, Depends(titular_recurso)]
Org = Annotated[UsuarioPublico, Depends(require_perfil(Perfil.ORGANIZACAO))]


def titular_sessao(
    sessao: Annotated[SessaoResponse, Depends(get_sessao_titular)],
) -> int:
    # Sessão comum da própria conta, inclusive suspensa; a administração não recorre.
    if sessao.usuario.perfil == Perfil.ADMINISTRADOR:
        raise AcessoNegadoError()
    return sessao.usuario.id


TitularSessao = Annotated[int, Depends(titular_sessao)]


@router.post(
    "/vagas/{vaga_id}/denuncias", response_model=DenunciaPublica, status_code=201
)
def denunciar(
    vaga_id: int,
    dados: DenunciaRequest,
    db: Banco,
    sessao: Annotated[SessaoResponse, Depends(get_sessao)],
):
    return ModeracaoService(db).denunciar(vaga_id, sessao.usuario.id, dados)


@router.get("/admin/denuncias", response_model=ListaDenuncias)
def listar_denuncias(
    db: Banco,
    admin: Admin,
    pagina: Pagina = 1,
    por_pagina: Tamanho = 20,
    pendentes: bool = False,
):
    return ModeracaoService(db).listar(pagina, por_pagina, pendentes)


@router.get("/admin/denuncias/vagas/{vaga_id}", response_model=DetalheDenuncias)
def detalhe(
    vaga_id: int, db: Banco, admin: Admin, pagina: Pagina = 1, por_pagina: Tamanho = 20
):
    return ModeracaoService(db).detalhe(vaga_id, pagina, por_pagina)


@router.post(
    "/admin/denuncias/vagas/{vaga_id}/decisoes",
    response_model=DecisaoPublica,
    status_code=201,
)
def decidir(vaga_id: int, dados: DecisaoRequest, db: Banco, admin: Admin):
    return ModeracaoService(db).decidir(vaga_id, admin.id, dados)


@router.get("/admin/recursos", response_model=ListaRecursos)
def listar_recursos(
    db: Banco,
    admin: Admin,
    pagina: Pagina = 1,
    por_pagina: Tamanho = 20,
    pendentes: bool = True,
):
    return ModeracaoService(db).listar_recursos(pagina, por_pagina, pendentes)


@router.post("/admin/recursos/{recurso_id}/analise", response_model=RecursoPublico)
def analisar(recurso_id: int, dados: AnaliseRecursoRequest, db: Banco, admin: Admin):
    return ModeracaoService(db).analisar(recurso_id, admin.id, dados)


@router.post("/moderacao/recursos/acesso", response_model=AcessoRecurso)
def acessar(dados: LoginRequest, db: Banco, response: Response):
    response.headers["Cache-Control"] = "no-store"
    return ModeracaoService(db).acesso_recurso(
        str(dados.email), dados.senha.get_secret_value()
    )


@router.get("/moderacao/recursos/decisoes", response_model=ListaDecisoes)
def minhas_decisoes(
    db: Banco, titular: TitularRecurso, pagina: Pagina = 1, por_pagina: Tamanho = 20
):
    return ModeracaoService(db).minhas_decisoes(titular, pagina, por_pagina)


@router.post(
    "/moderacao/recursos/decisoes/{decisao_id}",
    response_model=RecursoPublico,
    status_code=201,
)
def recorrer(
    decisao_id: int, dados: RecursoRequest, db: Banco, titular: TitularRecurso
):
    return ModeracaoService(db).recorrer(titular, decisao_id, dados)


@router.post(
    "/candidaturas/{candidatura_id}/denuncias",
    response_model=DenunciaPublica,
    status_code=201,
)
def denunciar_candidato(
    candidatura_id: int, dados: DenunciaRequest, db: Banco, usuario: Org
):
    return ModeracaoService(db).denunciar_candidato(candidatura_id, usuario.id, dados)


@router.get("/admin/denuncias/voluntarios", response_model=ListaVoluntariosDenunciados)
def listar_voluntarios_denunciados(
    db: Banco,
    admin: Admin,
    pagina: Pagina = 1,
    por_pagina: Tamanho = 20,
    pendentes: bool = False,
):
    return ModeracaoService(db).listar(pagina, por_pagina, pendentes, voluntarios=True)


@router.get(
    "/admin/denuncias/voluntarios/{voluntario_id}",
    response_model=DetalheVoluntarioDenunciado,
)
def detalhe_voluntario(
    voluntario_id: int,
    db: Banco,
    admin: Admin,
    pagina: Pagina = 1,
    por_pagina: Tamanho = 20,
):
    return ModeracaoService(db).detalhe_voluntario(voluntario_id, pagina, por_pagina)


@router.post(
    "/admin/denuncias/voluntarios/{voluntario_id}/decisoes",
    response_model=DecisaoPublica,
    status_code=201,
)
def decidir_voluntario(
    voluntario_id: int, dados: DecisaoVoluntarioRequest, db: Banco, admin: Admin
):
    return ModeracaoService(db).decidir_voluntario(voluntario_id, admin.id, dados)


@router.get("/moderacao/me/decisoes", response_model=ListaDecisoes)
def decisoes_da_conta(
    db: Banco, titular: TitularSessao, pagina: Pagina = 1, por_pagina: Tamanho = 20
):
    return ModeracaoService(db).minhas_decisoes(titular, pagina, por_pagina)


@router.post(
    "/moderacao/me/decisoes/{decisao_id}/recurso",
    response_model=RecursoPublico,
    status_code=201,
)
def recorrer_pela_conta(
    decisao_id: int, dados: RecursoRequest, db: Banco, titular: TitularSessao
):
    return ModeracaoService(db).recorrer(titular, decisao_id, dados)
