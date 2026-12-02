from typing import Annotated, Self

from pydantic import BaseModel, ConfigDict, EmailStr, Field, SecretStr, model_validator

from app.usuarios.schemas import UsuarioPublico
from app.usuarios.validacoes import SenhaCadastro

SenhaDeAcesso = Annotated[SecretStr, Field(min_length=1, max_length=1024)]


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: EmailStr
    senha: SenhaDeAcesso


class AlterarSenhaRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    senha_atual: SenhaDeAcesso
    nova_senha: SenhaCadastro
    confirmacao_senha: SenhaDeAcesso

    @model_validator(mode="after")
    def validar_senhas(self) -> Self:
        if self.nova_senha == self.senha_atual:
            raise ValueError("A nova senha deve ser diferente da atual.")
        if self.nova_senha != self.confirmacao_senha:
            raise ValueError("As novas senhas não coincidem.")
        return self


class SessaoResponse(BaseModel):
    usuario: UsuarioPublico
    expires_at: int


class LoginResponse(SessaoResponse):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
