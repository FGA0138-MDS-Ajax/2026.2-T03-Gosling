from typing import Annotated
from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.dependencies import require_perfil
from app.usuarios.enums import Perfil
from app.usuarios.repository import UsuarioRepository
from app.usuarios.schemas import (
    AtualizarOrganizacaoRequest,
    CadastroOrganizacaoRequest,
    CadastroProjetoSocialRequest,
    EdicaoOrganizacaoRequest,
    OrganizacaoPublica,
    PerfilPublicoOrganizacao,
    UsuarioPublico,
)
from app.usuarios.service import OrganizacaoService

router = APIRouter(tags=["Contas"])


def get_organizacao_service(
    session: Annotated[Session, Depends(get_db)],
) -> OrganizacaoService:
    return OrganizacaoService(UsuarioRepository(session))


@router.post(
    "/organizacoes",
    response_model=OrganizacaoPublica,
    status_code=201,
)
def cadastrar_organizacao(
    payload: CadastroOrganizacaoRequest,
    service: Annotated[OrganizacaoService, Depends(get_organizacao_service)],
) -> OrganizacaoPublica:
    return service.cadastrar(payload)


@router.post("/projetos-sociais", response_model=OrganizacaoPublica, status_code=201)
def cadastrar_projeto_social(
    payload: CadastroProjetoSocialRequest,
    response: Response,
    service: Annotated[OrganizacaoService, Depends(get_organizacao_service)],
) -> OrganizacaoPublica:
    response.headers["Cache-Control"] = "no-store"
    return service.cadastrar(payload)


@router.get("/organizacoes/me", response_model=OrganizacaoPublica)
def organizacao_me(
    response: Response,
    usuario: Annotated[UsuarioPublico, Depends(require_perfil(Perfil.ORGANIZACAO))],
    service: Annotated[OrganizacaoService, Depends(get_organizacao_service)],
) -> OrganizacaoPublica:
    response.headers["Cache-Control"] = "no-store"
    return service.consultar(usuario.id)


@router.put("/organizacoes/me", response_model=OrganizacaoPublica)
def atualizar_organizacao_me(
    payload: AtualizarOrganizacaoRequest,
    response: Response,
    usuario: Annotated[UsuarioPublico, Depends(require_perfil(Perfil.ORGANIZACAO))],
    service: Annotated[OrganizacaoService, Depends(get_organizacao_service)],
) -> OrganizacaoPublica:
    response.headers["Cache-Control"] = "no-store"
    return service.atualizar(usuario.id, payload)


@router.patch("/organizacoes/me", response_model=OrganizacaoPublica)
def editar_organizacao_me(
    payload: EdicaoOrganizacaoRequest,
    response: Response,
    usuario: Annotated[UsuarioPublico, Depends(require_perfil(Perfil.ORGANIZACAO))],
    service: Annotated[OrganizacaoService, Depends(get_organizacao_service)],
) -> OrganizacaoPublica:
    response.headers["Cache-Control"] = "no-store"
    return service.atualizar(usuario.id, payload)


@router.get("/organizacoes/{organizacao_id}", response_model=PerfilPublicoOrganizacao)
def consultar_organizacao_publica(
    organizacao_id: int,
    response: Response,
    service: Annotated[OrganizacaoService, Depends(get_organizacao_service)],
) -> PerfilPublicoOrganizacao:
    response.headers["Cache-Control"] = "public, no-cache"
    return service.consultar_publico(organizacao_id)


@router.get("/admin/me", response_model=UsuarioPublico)
def administrador_me(
    usuario: Annotated[UsuarioPublico, Depends(require_perfil(Perfil.ADMINISTRADOR))],
) -> UsuarioPublico:
    return usuario
