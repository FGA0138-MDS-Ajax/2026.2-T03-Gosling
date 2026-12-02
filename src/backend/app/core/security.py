from datetime import UTC, datetime, timedelta
from typing import Any

import jwt
from pwdlib import PasswordHash
from pwdlib.exceptions import UnknownHashError

from app.core.config import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    JWT_ALGORITHM,
    get_jwt_secret,
)

password_hash = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    try:
        return password_hash.verify(password, hashed_password)
    except UnknownHashError:
        return False


def create_access_token(
    user_id: int,
    perfil: str,
    *,
    escopo: str | None = None,
    versao_sessao: int = 0,
) -> str:
    now = datetime.now(UTC)
    payload = {
        "sub": str(user_id),
        "perfil": perfil,
        "versao_sessao": versao_sessao,
        "iat": now,
        "exp": now + timedelta(minutes=15 if escopo else ACCESS_TOKEN_EXPIRE_MINUTES),
    }
    if escopo:
        payload["escopo"] = escopo
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any]:
    return jwt.decode(
        token,
        get_jwt_secret(),
        algorithms=[JWT_ALGORITHM],
        options={"require": ["sub", "perfil", "iat", "exp"]},
    )
