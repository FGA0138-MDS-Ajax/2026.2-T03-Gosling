from fastapi import HTTPException
from jwt.exceptions import InvalidTokenError

from app.auth.schemas import AlterarSenhaRequest, LoginResponse, SessaoResponse
from app.core.config import ACCESS_TOKEN_EXPIRE_MINUTES
from app.core.errors import AcessoNegadoError, NaoAutenticadoError
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)
from app.usuarios.schemas import UsuarioCredenciais, UsuarioPublico
from app.usuarios.enums import Perfil
from app.usuarios.service import UsuarioService

DUMMY_HASH = hash_password("senha-ficticia-para-verificacao")
INVALID_CREDENTIALS = "E-mail ou senha inválidos."


class AuthService:
    def __init__(self, usuarios: UsuarioService):
        self.usuarios = usuarios

    def login(
        self, email: str, senha: str, perfil_exigido: Perfil | None = None
    ) -> LoginResponse:
        usuario = self.usuarios.buscar_por_email(email)
        senha_hash = usuario.senha_hash if usuario is not None else DUMMY_HASH
        senha_valida = verify_password(senha, senha_hash)
        if usuario is None or not senha_valida or not usuario.ativo:
            raise NaoAutenticadoError(INVALID_CREDENTIALS)
        if perfil_exigido is not None and usuario.perfil != perfil_exigido:
            raise AcessoNegadoError()

        return criar_sessao(
            UsuarioPublico.model_validate(usuario.model_dump()),
            versao_sessao=usuario.versao_sessao,
        )

    def obter_sessao(self, token: str) -> SessaoResponse:
        usuario, expires_at = self._obter_credenciais(token)
        return SessaoResponse(
            usuario=UsuarioPublico.model_validate(usuario.model_dump()),
            expires_at=expires_at,
        )

    def alterar_senha(self, token: str, dados: AlterarSenhaRequest) -> None:
        usuario, _ = self._obter_credenciais(token)
        senha_atual = dados.senha_atual.get_secret_value()
        if not verify_password(senha_atual, usuario.senha_hash):
            raise HTTPException(
                422, "Senha atual incorreta.", headers={"Cache-Control": "no-store"}
            )
        nova_senha = dados.nova_senha.get_secret_value()
        if not self.usuarios.atualizar_senha(usuario, nova_senha):
            raise NaoAutenticadoError()

    def _obter_credenciais(self, token: str) -> tuple[UsuarioCredenciais, int]:
        try:
            payload = decode_access_token(token)
            if payload.get("escopo") is not None:
                raise NaoAutenticadoError()
            usuario_id = int(payload["sub"])
            if usuario_id <= 0:
                raise ValueError("ID inválido")
        except (InvalidTokenError, ValueError, TypeError) as error:
            raise NaoAutenticadoError() from error
        usuario = self.usuarios.buscar_por_id(usuario_id)
        if (
            usuario is None
            or not usuario.ativo
            or usuario.perfil.value != payload["perfil"]
            or usuario.versao_sessao != payload.get("versao_sessao", 0)
        ):
            raise NaoAutenticadoError()
        return usuario, payload["exp"]


def criar_sessao(usuario: UsuarioPublico, *, versao_sessao: int = 0) -> LoginResponse:
    token = create_access_token(
        usuario.id, usuario.perfil.value, versao_sessao=versao_sessao
    )
    payload = decode_access_token(token)
    return LoginResponse(
        access_token=token,
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        expires_at=payload["exp"],
        usuario=usuario,
    )
