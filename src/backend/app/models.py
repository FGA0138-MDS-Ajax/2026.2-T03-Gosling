"""Registro dos modelos persistidos, compartilhando os metadados do Base."""

from app.candidaturas.models import Candidatura as Candidatura
from app.core.database import Base
from app.favoritos.models import VagaSalva as VagaSalva
from app.midias.models import ArquivoMidia as ArquivoMidia
from app.midias.models import MidiaVaga as MidiaVaga
from app.notificacoes.models import Notificacao as Notificacao
from app.moderacao.models import Denuncia as Denuncia
from app.moderacao.models import DecisaoModeracao as DecisaoModeracao
from app.moderacao.models import RecursoModeracao as RecursoModeracao
from app.indicadores.models import ParticipacaoValidada as ParticipacaoValidada

metadata = Base.metadata
