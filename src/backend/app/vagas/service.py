import math
from datetime import UTC, datetime

from fastapi import HTTPException
from fastapi.exceptions import RequestValidationError
from pydantic import ValidationError

from app.causas.repository import CausaRepository
from app.causas.service import CatalogoService, erro_causa, normalizar
from app.core.midia import bloqueio_midia
from app.localizacao.models import aplicar_localizacao
from app.localizacao.schemas import Localizacao
from app.midias.vagas import dados_modelos, preparar_midias, sincronizar_vinculos
from app.usuarios.enums import TipoOrganizacao
from app.usuarios.models import Organizacao
from app.vagas.enums import Modalidade, StatusVaga
from app.vagas.models import OcorrenciaVaga, Vaga
from app.vagas.rascunhos import (
    AtualizarRascunhoRequest,
    DadosRascunho,
    PublicarRascunhoRequest,
    RascunhoResponse,
    erro_versao,
)
from app.vagas.repository import VagaRepository
from app.vagas.schemas import (
    AtualizarVagaRequest,
    CadastroVagaRequest,
    ListaVagasResponse,
    PaginatedResponseVagas,
    VagaInstitucional,
    VagaPublica,
    VagaResumoResponse,
)


class VagaNaoEncontradaException(Exception):
    pass


class AcessoNegadoVagaException(Exception):
    pass


class AlteracaoHorarioNaoPermitidaException(Exception):
    pass


def exigir_encontros_futuros(ocorrencias, mantidos=()):
    """Encontros novos começam no futuro; os já salvos na vaga podem ter passado."""
    agora = datetime.now(UTC)
    erros = [
        {
            "loc": ("body", "ocorrencias", indice, "inicio"),
            "msg": "O encontro precisa começar depois do horário atual.",
            "type": "value_error",
        }
        for indice, (inicio, fim) in enumerate(ocorrencias)
        if (inicio, fim) not in mantidos and inicio <= agora
    ]
    if erros:
        raise RequestValidationError(erros)


class VagaService:
    def __init__(self, repository: VagaRepository):
        self.repository = repository

    def validar_publicador(self, usuario_id: int):
        organizacao = self.repository.buscar_organizacao(usuario_id)
        if (
            organizacao is None
            or not organizacao.ativo
            or organizacao.tipo != TipoOrganizacao.ONG
            or not organizacao.homologada
        ):
            raise HTTPException(
                status_code=403,
                detail="Somente uma ONG com acesso liberado pode publicar vagas.",
            )
        return organizacao

    def publicar(self, usuario_id: int, dados: CadastroVagaRequest) -> VagaPublica:
        organizacao = self.validar_publicador(usuario_id)
        vaga = Vaga(organizacao=organizacao)

        with bloqueio_midia:
            try:
                return self._confirmar_publicacao(vaga, organizacao, dados)
            except Exception:
                self.repository.desfazer()
                raise

    def _confirmar_publicacao(
        self, vaga: Vaga, organizacao: Organizacao, dados: CadastroVagaRequest
    ) -> VagaPublica:
        exigir_encontros_futuros(
            [(item.inicio, item.fim) for item in dados.ocorrencias]
        )
        db = self.repository.session
        midias, arquivos = preparar_midias(
            db,
            organizacao.id,
            dados.model_dump(
                mode="json",
                include={
                    "fotos",
                    "documentos_exigidos",
                    "enquadramento_fotos",
                },
            ),
            vaga.rascunho,
        )
        catalogo = CatalogoService(CausaRepository(self.repository.session))
        vaga.causa = catalogo.publicavel(dados.causa_id, dados.causa)
        campos = dados.model_dump(
            exclude={
                "causa",
                "causa_id",
                "ocorrencias",
                "localizacao",
                "origem_localizacao",
                "documentos_exigidos",
            }
        )
        for campo, valor in campos.items():
            setattr(vaga, campo, valor)
        vaga.documentos_exigidos = dados_modelos(db, midias["documentos_exigidos"])

        self._localizar_atividade(vaga, organizacao, dados)
        vaga.ocorrencias = [
            OcorrenciaVaga(inicio=item.inicio, fim=item.fim)
            for item in dados.ocorrencias
        ]
        vaga.status = StatusVaga.ABERTA
        vaga.rascunho = None
        self.repository.adicionar(vaga)
        sincronizar_vinculos(db, vaga, arquivos)
        resposta = VagaPublica.model_validate(vaga)
        self.repository.confirmar()
        return resposta

    @staticmethod
    def _localizar_atividade(
        vaga: Vaga, organizacao: Organizacao, dados: CadastroVagaRequest
    ) -> None:
        if dados.modalidade == Modalidade.REMOTO:
            vaga.origem_localizacao = "REMOTA"
        elif dados.origem_localizacao == "ORGANIZACAO":
            if organizacao.localizacao is None:
                raise HTTPException(
                    422,
                    detail=[
                        {
                            "loc": ["body", "origem_localizacao"],
                            "msg": "Cadastre o endereço da organização para usá-lo.",
                            "type": "value_error",
                        }
                    ],
                )
            aplicar_localizacao(
                vaga, Localizacao.model_validate(organizacao.localizacao)
            )
            vaga.origem_localizacao = "ORGANIZACAO"
        elif dados.localizacao is not None:
            aplicar_localizacao(vaga, dados.localizacao)
            vaga.origem_localizacao = "PROPRIA"
        else:
            vaga.origem_localizacao = "LEGADO"

    def _resposta_rascunho(self, vaga: Vaga) -> RascunhoResponse:
        dados = dict(vaga.rascunho or {})
        dados["documentos_exigidos"] = dados_modelos(
            self.repository.session, dados.get("documentos_exigidos", [])
        )
        return RascunhoResponse(
            id=vaga.id,
            versao=vaga.versao,
            criado_em=vaga.criado_em,
            atualizado_em=vaga.atualizado_em,
            dados=dados,
        )

    def validar_autor_rascunho(self, usuario_id: int) -> Organizacao:
        organizacao = self.repository.buscar_organizacao(usuario_id)
        if (
            not organizacao
            or not organizacao.ativo
            or organizacao.tipo != TipoOrganizacao.ONG
        ):
            raise HTTPException(403, "Somente uma ONG pode criar um rascunho.")
        return organizacao

    def criar_rascunho(self, usuario_id: int, dados: DadosRascunho) -> RascunhoResponse:
        organizacao = self.validar_autor_rascunho(usuario_id)
        with bloqueio_midia:
            try:
                db = self.repository.session
                campos, arquivos = preparar_midias(
                    db, usuario_id, dados.model_dump(mode="json", exclude_unset=True)
                )
                vaga = Vaga(
                    organizacao=organizacao,
                    status=StatusVaga.RASCUNHO,
                    rascunho=campos,
                )
                self.repository.adicionar(vaga)
                sincronizar_vinculos(db, vaga, arquivos)
                resposta = self._resposta_rascunho(vaga)
                self.repository.confirmar()
                return resposta
            except Exception:
                self.repository.desfazer()
                raise

    def consultar_rascunho(self, usuario_id: int, vaga_id: int) -> RascunhoResponse:
        vaga = self.repository.buscar_vaga_do_titular(vaga_id, usuario_id)
        if vaga is None or vaga.status != StatusVaga.RASCUNHO:
            raise HTTPException(404, "Rascunho não encontrado.")
        return self._resposta_rascunho(vaga)

    def _rascunho_para_editar(self, usuario_id: int, vaga_id: int, versao: int) -> Vaga:
        vaga = self.repository.buscar_vaga_do_titular(vaga_id, usuario_id)
        if vaga is None:
            raise HTTPException(404, "Rascunho não encontrado.")
        if vaga.status != StatusVaga.RASCUNHO or vaga.versao != versao:
            raise erro_versao()
        return vaga

    def atualizar_rascunho(
        self, usuario_id: int, vaga_id: int, pedido: AtualizarRascunhoRequest
    ) -> RascunhoResponse:
        with bloqueio_midia:
            try:
                vaga = self._rascunho_para_editar(usuario_id, vaga_id, pedido.versao)
                novos = pedido.dados.model_dump(mode="json", exclude_unset=True)
                dados = {**(vaga.rascunho or {}), **novos}
                db = self.repository.session
                dados, arquivos = preparar_midias(db, usuario_id, dados, vaga.rascunho)
                if not self.repository.reservar_edicao_rascunho(vaga, pedido.versao):
                    raise erro_versao()

                vaga.rascunho = dados
                self.repository.adicionar(vaga)
                sincronizar_vinculos(db, vaga, arquivos)
                resposta = self._resposta_rascunho(vaga)
                self.repository.confirmar()
                return resposta
            except Exception:
                self.repository.desfazer()
                raise

    def publicar_rascunho(
        self, usuario_id: int, vaga_id: int, pedido: PublicarRascunhoRequest
    ) -> VagaPublica:
        with bloqueio_midia:
            try:
                versao = pedido.versao
                vaga = self._rascunho_para_editar(usuario_id, vaga_id, versao)
                organizacao = self.validar_publicador(usuario_id)
                campos = dict(vaga.rascunho or {})
                if pedido.dados is not None:
                    campos.update(pedido.dados.model_dump(exclude_unset=True))
                dados = DadosRascunho.model_validate(campos).para_publicacao()
                if not self.repository.reservar_edicao_rascunho(vaga, versao):
                    raise erro_versao()
                return self._confirmar_publicacao(vaga, organizacao, dados)
            except Exception:
                self.repository.desfazer()
                raise

    def listar(self, pagina: int, por_pagina: int, **filtros) -> ListaVagasResponse:
        catalogo = CatalogoService(CausaRepository(self.repository.session))
        if filtros.get("causa_id") is not None:
            if filtros["causa_id"] not in catalogo.por_id:
                erro_causa("causa_id", "Causa não encontrada.", origem="query")
        elif filtros.get("causa"):
            causa = catalogo.por_nome.get(normalizar(filtros["causa"]))
            if causa is not None:
                filtros["causa_id"] = causa.id
                filtros["causa"] = None
        vagas, total = self.repository.listar_publicas(pagina, por_pagina, **filtros)
        return ListaVagasResponse(
            itens=[VagaPublica.model_validate(vaga) for vaga in vagas],
            total=total,
            pagina=pagina,
            por_pagina=por_pagina,
        )

    def detalhar(self, vaga_id: int) -> VagaPublica:
        vaga = self.repository.buscar_publica(vaga_id)
        if vaga is None:
            raise HTTPException(404, "Vaga não encontrada ou indisponível.")
        return VagaPublica.model_validate(vaga)

    def listar_vagas_da_organizacao(
        self,
        organizacao_id: int,
        pagina: int,
        tamanho_pagina: int,
        estado: StatusVaga | None = None,
    ) -> PaginatedResponseVagas:
        """Listagem paginada das vagas da organização (Issue #36)."""
        vagas, total_itens = self.repository.listar_vagas_por_organizacao(
            organizacao_id=organizacao_id,
            pagina=pagina,
            tamanho_pagina=tamanho_pagina,
            estado=estado,
        )

        itens = []
        for vaga in vagas:
            rascunho = vaga.get("rascunho") or {}
            localizacao = rascunho.get("localizacao") or {}
            itens.append(
                VagaResumoResponse(
                    id=str(vaga["id"]),
                    titulo=vaga["titulo"] or rascunho.get("titulo"),
                    estado_vaga=vaga["estado_vaga"],
                    local=vaga.get("local") or rascunho.get("local"),
                    descricao=vaga.get("descricao"),
                    cidade=vaga.get("cidade") or localizacao.get("cidade"),
                    estado_uf=vaga.get("estado_uf") or localizacao.get("estado"),
                    data_criacao=vaga["data_criacao"],
                    atualizado_em=vaga.get("atualizado_em"),
                    total_candidaturas=int(vaga["total_candidaturas"]),
                    capacidade_total=vaga.get("capacidade_total"),
                    vagas_ocupadas=vaga.get("vagas_ocupadas"),
                    vagas_restantes=vaga.get("vagas_restantes"),
                    proximo_encontro=vaga.get("proximo_encontro"),
                    foto_capa=vaga.get("foto_capa"),
                )
            )

        return PaginatedResponseVagas(
            itens=itens,
            pagina=pagina,
            tamanho_pagina=tamanho_pagina,
            total_itens=total_itens,
            total_paginas=math.ceil(total_itens / tamanho_pagina),
        )

    def obter_vaga_da_organizacao(
        self, vaga_id: str, organizacao_id: str, *, bloquear: bool = False
    ) -> Vaga:
        if not vaga_id.isascii() or not vaga_id.isdecimal() or len(vaga_id) > 10:
            raise VagaNaoEncontradaException("Vaga não encontrada.")
        vaga = self.repository.buscar_por_id(int(vaga_id), bloquear=bloquear)
        if vaga is None:
            raise VagaNaoEncontradaException("Vaga não encontrada.")
        if str(vaga.organizacao_id) != organizacao_id:
            raise AcessoNegadoVagaException(
                "Você não tem permissão para acessar a vaga."
            )
        if vaga.status == StatusVaga.RASCUNHO:
            raise HTTPException(409, "Use o editor de rascunhos para essa alteração.")
        return vaga

    @staticmethod
    def vaga_institucional(vaga: Vaga, horarios_bloqueados: bool) -> VagaInstitucional:
        publica = VagaPublica.model_validate(vaga)
        return VagaInstitucional(
            **publica.model_dump(), horarios_bloqueados=horarios_bloqueados
        )

    def detalhar_para_edicao(
        self, vaga_id: str, organizacao_id: str
    ) -> VagaInstitucional:
        vaga = self.obter_vaga_da_organizacao(vaga_id, organizacao_id)
        return self.vaga_institucional(
            vaga,
            self.repository.tem_candidaturas_ativas(vaga.id)
            or self.repository.tem_participacoes_validadas(vaga.id),
        )

    def atualizar_vaga(
        self, vaga_id: str, organizacao_id: str, dados: AtualizarVagaRequest
    ) -> VagaInstitucional:
        with bloqueio_midia:
            try:
                # A criação de candidaturas também trava a vaga antes dos encontros.
                vaga = self.obter_vaga_da_organizacao(
                    vaga_id, organizacao_id, bloquear=True
                )
                if vaga.removida_moderacao:
                    raise HTTPException(
                        409,
                        "Anúncio removido pela moderação. "
                        "Consulte o portal de recursos.",
                    )
                self.repository.carregar_ocorrencias_para_edicao(vaga)
                ativa = self.repository.tem_candidaturas_ativas(vaga.id, bloquear=True)
                ativa = ativa or self.repository.tem_participacoes_validadas(vaga.id)
                campos = dados.model_dump(exclude_unset=True)
                encerrar = campos.pop("estado_vaga", None)
                if encerrar and vaga.status == StatusVaga.SUSPENSA:
                    raise HTTPException(
                        409, "Uma vaga suspensa não pode ser encerrada."
                    )
                for legado, coluna in (("cidade", "cidade"), ("estado_uf", "estado")):
                    if legado in campos:
                        setattr(vaga, coluna, campos.pop(legado))
                if campos:
                    self.editar_campos(vaga, campos, ativa)
                if encerrar:
                    vaga.status = StatusVaga.ENCERRADA
                self.repository.adicionar(vaga)
                resposta = self.vaga_institucional(vaga, ativa)
                self.repository.confirmar()
                return resposta
            except Exception:
                self.repository.desfazer()
                raise

    def editar_campos(self, vaga: Vaga, campos: dict, ativa: bool) -> None:
        galeria = {"fotos", "enquadramento_fotos"}
        campos_midias = galeria | {"documentos_exigidos"}
        endereco = {"localizacao", "origem_localizacao"}
        publica = VagaPublica.model_validate(vaga)
        atuais = publica.model_dump(
            include=set(CadastroVagaRequest.model_fields) - campos_midias - endereco,
            exclude={"causa": True, "ocorrencias": {"__all__": {"id"}}},
        )
        if "causa" not in campos:
            atuais["causa_id"] = vaga.causa_id
        anteriores = publica.model_dump(
            mode="json",
            include=campos_midias,
            exclude={"documentos_exigidos": {"__all__": {"modelo"}}},
        )
        propostos = {**atuais, **campos}
        if galeria & campos.keys():
            fotos = propostos.setdefault("fotos", anteriores["fotos"])
            propostos.setdefault(
                "enquadramento_fotos",
                {
                    url: posicao
                    for url, posicao in anteriores["enquadramento_fotos"].items()
                    if url in fotos
                },
            )
        try:
            validado = CadastroVagaRequest.model_validate(propostos)
        except ValidationError as exc:
            raise RequestValidationError(
                [{**erro, "loc": ("body", *erro["loc"])} for erro in exc.errors()]
            ) from exc

        if (
            "numero_vagas" in campos
            and validado.numero_vagas
            < self.repository.contar_aceitas(vaga.id, bloquear=True)
        ):
            raise HTTPException(
                409,
                "A capacidade não pode ser menor que o número de candidaturas aceitas.",
            )

        if "ocorrencias" in campos:
            existentes = {(item.inicio, item.fim): item for item in vaga.ocorrencias}
            novos = [(item.inicio, item.fim) for item in validado.ocorrencias]
            if ativa and novos != list(existentes):
                raise AlteracaoHorarioNaoPermitidaException(
                    "Os horários não podem mudar enquanto houver "
                    "candidaturas pendentes, aceitas ou participação validada."
                )
            exigir_encontros_futuros(novos, existentes.keys())
            vaga.ocorrencias = [
                existentes.get((inicio, fim)) or OcorrenciaVaga(inicio=inicio, fim=fim)
                for inicio, fim in novos
            ]

        db = self.repository.session
        if ("causa_id" in campos and validado.causa_id != vaga.causa_id) or (
            "causa" in campos and validado.causa != vaga.causa.nome
        ):
            catalogo = CatalogoService(CausaRepository(db))
            vaga.causa = catalogo.publicavel(validado.causa_id, validado.causa)

        if endereco & campos.keys() or (
            validado.modalidade != vaga.modalidade
            and Modalidade.REMOTO in (validado.modalidade, vaga.modalidade)
        ):
            aplicar_localizacao(vaga, None)
            self._localizar_atividade(vaga, vaga.organizacao, validado)

        if alteradas := campos_midias & propostos.keys():
            novas = validado.model_dump(mode="json", include=alteradas)
            midias, arquivos = preparar_midias(
                db, vaga.organizacao_id, {**anteriores, **novas}, anteriores
            )
            vaga.fotos = midias["fotos"]
            vaga.enquadramento_fotos = midias["enquadramento_fotos"]
            vaga.documentos_exigidos = dados_modelos(db, midias["documentos_exigidos"])
            sincronizar_vinculos(db, vaga, arquivos)

        especiais = campos_midias | endereco | {"causa", "causa_id", "ocorrencias"}
        escalares = campos.keys() - especiais
        for campo, valor in validado.model_dump(include=escalares).items():
            setattr(vaga, campo, valor)
