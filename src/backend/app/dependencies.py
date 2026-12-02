from collections.abc import Callable
from typing import Annotated

from fastapi import Depends, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.auth.schemas import SessaoResponse
from app.auth.service import AuthService
from app.core.database import get_db
from app.core.errors import AcessoNegadoError, NaoAutenticadoError
from app.usuarios.enums import Perfil
from app.usuarios.repository import UsuarioRepository
from app.usuarios.schemas import UsuarioPublico
from app.usuarios.service import UsuarioService

bearer = HTTPBearer(auto_error=False)


def get_auth_service(session: Annotated[Session, Depends(get_db)]) -> AuthService:
    usuarios = UsuarioService(UsuarioRepository(session))
    return AuthService(usuarios)


def get_token(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> str:
    if credentials is None:
        raise NaoAutenticadoError()
    return credentials.credentials


def get_sessao(
    response: Response,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    auth: Annotated[AuthService, Depends(get_auth_service)],
) -> SessaoResponse:
    response.headers["Cache-Control"] = "no-store"
    return auth.obter_sessao(get_token(credentials))


def get_sessao_titular(
    response: Response,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    auth: Annotated[AuthService, Depends(get_auth_service)],
) -> SessaoResponse:
    """Aceita conta suspensa: só consulta a sessão e as próprias medidas."""
    response.headers["Cache-Control"] = "no-store"
    return auth.obter_sessao(get_token(credentials), permitir_suspensa=True)


def require_perfil(
    perfil: Perfil,
) -> Callable[..., UsuarioPublico]:
    def authorize(
        sessao: Annotated[SessaoResponse, Depends(get_sessao)],
    ) -> UsuarioPublico:
        if sessao.usuario.perfil != perfil:
            raise AcessoNegadoError()
        return sessao.usuario

    return authorize
