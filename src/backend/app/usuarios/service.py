from datetime import UTC, datetime

from app.usuarios.repository import UsuarioRepository
from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from app.core.security import hash_password
from app.localizacao.models import aplicar_localizacao
from app.causas.repository import CausaRepository
from app.causas.schemas import CausaCatalogo
from app.causas.service import CatalogoService
from app.midias.models import UsoMidia
from app.usuarios.enums import Perfil, TipoOrganizacao
from app.usuarios.models import Organizacao
from app.usuarios.schemas import (
    AtualizarOrganizacaoRequest,
    CadastroOrganizacaoRequest,
    CadastroProjetoSocialRequest,
    EdicaoOrganizacaoRequest,
    OrganizacaoPublica,
    PerfilPublicoOrganizacao,
    UsuarioCredenciais,
)


class UsuarioService:
    def __init__(self, repository: UsuarioRepository):
        self.repository = repository

    def buscar_por_email(self, email: str) -> UsuarioCredenciais | None:
        usuario = self.repository.buscar_por_email(email.strip().lower())
        return (
            UsuarioCredenciais.model_validate(usuario) if usuario is not None else None
        )

    def buscar_por_id(self, usuario_id: int) -> UsuarioCredenciais | None:
        usuario = self.repository.buscar_por_id(usuario_id)
        return (
            UsuarioCredenciais.model_validate(usuario) if usuario is not None else None
        )

    def atualizar_senha(self, usuario: UsuarioCredenciais, nova_senha: str) -> bool:
        return self.repository.atualizar_senha(
            usuario.id, usuario.versao_sessao, hash_password(nova_senha)
        )


class OrganizacaoService:
    def __init__(self, repository: UsuarioRepository):
        self.repository = repository

    def cadastrar(
        self, dados: CadastroOrganizacaoRequest | CadastroProjetoSocialRequest
    ) -> OrganizacaoPublica:
        from app.core.midia import bloqueio_midia

        projeto = isinstance(dados, CadastroProjetoSocialRequest)
        self._verificar_duplicidade(
            str(dados.email), dados.cnpj,
            cpf_responsavel=getattr(dados, "cpf_responsavel", None),
        )
        organizacao = Organizacao(
            nome=dados.nome,
            email=str(dados.email),
            senha_hash=hash_password(dados.senha.get_secret_value()),
            perfil=Perfil.ORGANIZACAO,
            tipo=(TipoOrganizacao.PROJETO_SOCIAL if projeto else TipoOrganizacao.ONG),
            ativo=True,
            homologada=True,
            homologada_em=datetime.now(UTC),
            origem_homologacao="AUTOMATICA",
        )
        with bloqueio_midia:
            try:
                self._aplicar_dados(organizacao, dados)
                organizacao.consentimento_termos = dados.consentimento_termos
                return self._salvar(organizacao)
            except Exception:
                self.repository.session.rollback()
                raise

    def consultar(self, usuario_id: int) -> OrganizacaoPublica:
        organizacao = self._obter(usuario_id)
        return self._montar_perfil(organizacao)

    def consultar_publico(self, organizacao_id: int) -> PerfilPublicoOrganizacao:
        organizacao = self._obter(organizacao_id)
        if not organizacao.ativo or not organizacao.homologada:
            raise HTTPException(404, "Organização não encontrada.")
        return self._montar_perfil(organizacao, publico=True)

    def _montar_perfil(self, organizacao, *, publico=False):
        modelo = PerfilPublicoOrganizacao if publico else OrganizacaoPublica
        perfil = modelo.model_validate(organizacao)
        catalogo = CatalogoService(CausaRepository(self.repository.session))
        ids, _ = catalogo.interesses_atuais(
            organizacao.causa_ids, [organizacao.area_atuacao or ""]
        )
        perfil.causa_ids = ids
        perfil.causas = [
            CausaCatalogo.model_validate(catalogo.por_id[id]) for id in ids
        ]
        return perfil

    def atualizar(
        self,
        usuario_id: int,
        dados: AtualizarOrganizacaoRequest | EdicaoOrganizacaoRequest,
    ) -> OrganizacaoPublica:
        from app.core.midia import bloqueio_midia

        organizacao = self._obter(usuario_id)

        campos = dados.model_dump(exclude_unset=True)
        if organizacao.tipo == TipoOrganizacao.ONG and any(
            campo in campos and campos[campo] is None
            for campo in ("cnpj", "razao_social")
        ):
            raise HTTPException(
                status_code=422,
                detail="ONG precisa informar razão social e CNPJ.",
            )

        self._verificar_duplicidade(
            str(campos.get("email", organizacao.email)),
            campos.get("cnpj", organizacao.cnpj),
            usuario_id,
        )
        with bloqueio_midia:
            try:
                self._aplicar_dados(organizacao, dados)
                organizacao.atualizado_em = func.now()
                return self._salvar(organizacao)
            except Exception:
                self.repository.session.rollback()
                raise

    def _aplicar_dados(self, organizacao, dados):
        from app.midias.vagas import validar_arquivo_local

        campos = dados.model_dump(
            exclude_unset=True, exclude={"senha", "consentimento_termos", "localizacao"}
        )
        if "causa_ids" in campos:
            catalogo = CatalogoService(CausaRepository(self.repository.session))
            ids = catalogo.validar_ids(campos["causa_ids"], organizacao.causa_ids or [])
            if ids:
                campos["area_atuacao"] = catalogo.por_id[ids[0]].nome
        elif "area_atuacao" in campos:
            catalogo = CatalogoService(CausaRepository(self.repository.session))
            ids, _ = catalogo.interesses_atuais(None, [campos["area_atuacao"]])
            campos["causa_ids"] = ids

        for campo, uso in (("logo_url", UsoMidia.LOGO), ("capa_url", UsoMidia.CAPA)):
            if campo in campos:
                validar_arquivo_local(
                    self.repository.session, organizacao.id, campos[campo], {uso}
                )
        for url in campos.get("galeria", []):
            validar_arquivo_local(
                self.repository.session, organizacao.id, url, {UsoMidia.GALERIA}
            )
        if "localizacao" in dados.model_fields_set:
            aplicar_localizacao(organizacao, dados.localizacao)
        elif "endereco" in campos and campos["endereco"] != organizacao.endereco:
            # Um cliente antigo mudou o texto sem confirmar o endereço detalhado.
            aplicar_localizacao(organizacao, None)
        for campo, valor in campos.items():
            setattr(organizacao, campo, valor)

    def _obter(self, usuario_id: int) -> Organizacao:
        organizacao = self.repository.buscar_organizacao_por_id(usuario_id)
        if organizacao is None:
            raise HTTPException(
                status_code=404,
                detail="Organização não encontrada.",
            )
        return organizacao

    def _verificar_duplicidade(
        self,
        email: str,
        cnpj: str | None,
        usuario_id: int | None = None,
        cpf_responsavel: str | None = None,
    ) -> None:
        usuario = self.repository.buscar_por_email(email)
        if usuario is not None and usuario.id != usuario_id:
            raise HTTPException(
                status_code=409,
                detail="E-mail já cadastrado.",
            )

        if cnpj is not None:
            organizacao = self.repository.buscar_por_cnpj(cnpj)
            if organizacao is not None and organizacao.id != usuario_id:
                raise HTTPException(
                    status_code=409,
                    detail="CNPJ já cadastrado.",
                )

        if cpf_responsavel is not None:
            projeto = self.repository.buscar_por_cpf_responsavel(cpf_responsavel)
            if projeto is not None and projeto.id != usuario_id:
                raise HTTPException(409, "CPF do responsável já cadastrado.")

    def _salvar(self, organizacao: Organizacao) -> OrganizacaoPublica:
        email = organizacao.email
        cnpj = organizacao.cnpj
        usuario_id = organizacao.id
        cpf = organizacao.cpf_responsavel
        try:
            salvo = self.repository.salvar(organizacao)
        except IntegrityError:
            self._verificar_duplicidade(email, cnpj, usuario_id, cpf)
            raise
        return self._montar_perfil(salvo)
