from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies import require_perfil
from app.indicadores.schemas import (
    IndicadoresPrivados,
    IndicadoresPublicos,
    ListaRecomendacoes,
    PeriodoIndicadores,
)
from app.indicadores.service import IndicadoresService
from app.usuarios.enums import Perfil
from app.usuarios.schemas import UsuarioPublico

router = APIRouter(tags=["Indicadores"])
Banco = Annotated[Session, Depends(get_db)]
Voluntario = Annotated[UsuarioPublico, Depends(require_perfil(Perfil.VOLUNTARIO))]
Organizacao = Annotated[UsuarioPublico, Depends(require_perfil(Perfil.ORGANIZACAO))]
Periodo = Annotated[PeriodoIndicadores, Query()]


@router.get("/indicadores/publicos", response_model=IndicadoresPublicos)
def publicos(db: Banco, periodo: Periodo):
    return IndicadoresService(db).publicos(periodo)


@router.get("/voluntarios/me/indicadores", response_model=IndicadoresPrivados)
def meus_indicadores(db: Banco, usuario: Voluntario, periodo: Periodo):
    return IndicadoresService(db).privados(usuario.id, usuario.perfil.value, periodo)


@router.get("/organizacoes/me/indicadores", response_model=IndicadoresPrivados)
def indicadores_institucionais(db: Banco, usuario: Organizacao, periodo: Periodo):
    return IndicadoresService(db).privados(usuario.id, usuario.perfil.value, periodo)


@router.get("/voluntarios/me/recomendacoes", response_model=ListaRecomendacoes)
def recomendacoes(
    db: Banco, usuario: Voluntario, limite: Annotated[int, Query(ge=1, le=20)] = 3
):
    return IndicadoresService(db).recomendar(usuario.id, limite)


@router.get(
    "/organizacoes/{organizacao_id}/indicadores", response_model=IndicadoresPublicos
)
def institucionais_publicos(organizacao_id: int, db: Banco, periodo: Periodo):
    return IndicadoresService(db).publicos(periodo, organizacao_id)
