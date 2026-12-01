from datetime import datetime

from pydantic import BaseModel, ConfigDict


class NotificacaoPublica(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    tipo: str
    titulo: str
    mensagem: str
    link: str | None
    lida: bool
    lida_em: datetime | None
    criado_em: datetime


class ListaNotificacoes(BaseModel):
    itens: list[NotificacaoPublica]
    total: int
    total_nao_lidas: int
    # Há avisos mais antigos; a próxima página usa antes_de=<id do último item>.
    tem_mais: bool
    por_pagina: int


class LeituraEmLote(BaseModel):
    marcadas: int
