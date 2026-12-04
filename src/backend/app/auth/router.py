from typing import Annotated

from fastapi import APIRouter, Depends, Response

from app.auth.schemas import (
    AlterarSenhaRequest,
    LoginRequest,
    LoginResponse,
    SessaoResponse,
)
from app.auth.service import AuthService
from app.dependencies import get_auth_service, get_sessao_titular, get_token

router = APIRouter(prefix="/auth", tags=["Autenticação"])


@router.post("/login", response_model=LoginResponse)
def login(
    payload: LoginRequest,
    response: Response,
    auth: Annotated[AuthService, Depends(get_auth_service)],
) -> LoginResponse:
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"
    return auth.login(str(payload.email), payload.senha.get_secret_value())


@router.put("/senha", status_code=204)
def alterar_senha(
    dados: AlterarSenhaRequest,
    token: Annotated[str, Depends(get_token)],
    auth: Annotated[AuthService, Depends(get_auth_service)],
) -> Response:
    auth.alterar_senha(token, dados)
    return Response(status_code=204, headers={"Cache-Control": "no-store"})


@router.get("/me", response_model=SessaoResponse)
def me(
    response: Response,
    sessao: Annotated[SessaoResponse, Depends(get_sessao_titular)],
) -> SessaoResponse:
    response.headers["Cache-Control"] = "no-store"
    return sessao
