import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import EncontrosEditor from './EncontrosEditor'
import LocationFields from './LocationFields'
import VagaMediaFields from './VagaMediaFields'
import { consultarRascunho, publicarRascunho, salvarRascunho } from '../services/rascunhosService'
import {
  atualizarVaga,
  detalharVagaGestao,
  enviarFotoVaga,
  enviarModeloTermo,
  publicarVaga,
} from '../services/vagasService'
import { documentoDaVaga, linkModeloValido } from '../utils/documentosVaga'
import { localizacaoInicial, validarLocalizacao } from '../utils/localizacao'
import { fotosDoRascunho, MAX_FOTOS_VAGA } from '../utils/midia'
import { encontroDaOcorrencia, prepararOcorrencias } from '../utils/ocorrencias'
import {
  encontrosDoRascunho,
  encontrosParaRascunho,
  horarioSalvamento,
  lerFormularioVaga,
} from '../utils/rascunhoVaga'
import { errosPublicacao, validarPublicacao } from '../utils/vagaForm'
import { MODALIDADES } from '../utils/vagaLabels'
import explorar from '../pages/Explore.module.css'
import styles from '../pages/Vagas.module.css'

const PERIODOS = {
  MANHA: 'Manhã',
  TARDE: 'Tarde',
  NOITE: 'Noite',
  MADRUGADA: 'Madrugada',
}

export default function PublicacaoVagaDialog({
  catalogo,
  id,
  vagaId,
  onClose,
  onPublicada,
  onEditada,
  onSalvo,
}) {
  const dialogo = useRef(null)
  const [acao, setAcao] = useState(null)
  const [tentativa, setTentativa] = useState(0)
  const [consulta, setConsulta] = useState(null)
  const carregando = Boolean((id || vagaId) && consulta?.tentativa !== tentativa)
  const erro = !carregando && consulta?.erro
  const recurso = vagaId ? 'vaga' : 'rascunho'
  const titulo = vagaId ? 'Editar vaga' : id ? 'Editar rascunho' : 'Publicar vaga'
  const fechar = () => dialogo.current.close()
  const recarregar = () => setTentativa(valor => valor + 1)

  useEffect(() => {
    if (!dialogo.current.open) dialogo.current.showModal()
  }, [])

  useEffect(() => {
    if (!id && !vagaId) return
    const controller = new AbortController()
    const consultar = vagaId ? detalharVagaGestao : consultarRascunho

    consultar(vagaId ?? id, controller.signal)
      .then(dados => {
        if (!controller.signal.aborted) setConsulta({ tentativa, dados })
      })
      .catch(failure => {
        if (controller.signal.aborted) return
        const erro =
          failure.response?.status === 404
            ? vagaId ? 'Vaga não encontrada.' : 'Rascunho não encontrado.'
            : vagaId ? 'Não foi possível carregar a vaga.' : 'Não foi possível carregar o rascunho.'
        setConsulta({ tentativa, erro })
      })

    return () => controller.abort()
  }, [id, vagaId, tentativa])

  return (
    <dialog
      ref={dialogo}
      className={styles.dialog}
      aria-labelledby="titulo-publicacao"
      aria-describedby={vagaId ? undefined : 'aviso-publicacao'}
      onClose={onClose}
      onCancel={event => {
        if (acao) event.preventDefault()
      }}
    >
      <div className={styles.dialogHeader}>
        <h2 id="titulo-publicacao">{titulo}</h2>
        <button type="button" disabled={Boolean(acao)} onClick={fechar}>
          Fechar
        </button>
      </div>
      {!vagaId && (
        <p id="aviso-publicacao" className={styles.demoNotice}>
          Salve para continuar depois ou preencha todos os dados para publicar.
        </p>
      )}

      {carregando && <p role="status">Carregando {recurso}…</p>}
      {erro && (
        <div>
          <p className={styles.error} role="alert">
            {erro}
          </p>
          <button type="button" onClick={recarregar}>
            Tentar carregar novamente
          </button>
        </div>
      )}
      {!carregando && !erro && (
        <FormularioVaga
          catalogo={catalogo}
          inicial={vagaId ? null : consulta?.dados ?? null}
          publicada={vagaId ? consulta.dados : null}
          acao={acao}
          setAcao={setAcao}
          onClose={fechar}
          onPublicada={onPublicada}
          onEditada={onEditada}
          onSalvo={onSalvo}
          onRecarregar={recarregar}
        />
      )}
    </dialog>
  )
}

function FormularioVaga({
  catalogo,
  inicial,
  publicada,
  acao,
  setAcao,
  onClose,
  onPublicada,
  onEditada,
  onSalvo,
  onRecarregar,
}) {
  const dadosIniciais = publicada ?? inicial?.dados ?? {}
  const causaInicial = publicada?.causa.id ?? dadosIniciais.causa_id
  const horariosBloqueados = Boolean(publicada?.horarios_bloqueados)
  const [rascunho, setRascunho] = useState(inicial)
  const [erro, setErro] = useState('')
  const [errosCampos, setErrosCampos] = useState({})
  const [erroEncontros, setErroEncontros] = useState('')
  const [encontros, setEncontros] = useState(() =>
    publicada ? publicada.ocorrencias.map(encontroDaOcorrencia) : encontrosDoRascunho(dadosIniciais),
  )
  const [encontrosAlterados, setEncontrosAlterados] = useState(false)
  const [conflito, setConflito] = useState(false)
  const formulario = useRef(null)
  const envioPendente = useRef(false)
  const [fotosIniciais] = useState(() => fotosDoRascunho(dadosIniciais))
  const [fotos, setFotos] = useState(fotosIniciais)
  const [documentosIniciais] = useState(() =>
    (dadosIniciais.documentos_exigidos ?? []).map(documentoDaVaga),
  )
  const [documentos, setDocumentos] = useState(documentosIniciais)
  const enviarFotos = !publicada || fotos !== fotosIniciais
  const enviarDocumentos = !publicada || documentos !== documentosIniciais
  const [erroMidia, setErroMidia] = useState('')
  const arquivosEnviados = useRef(new WeakMap())
  const [modalidadePublicacao, setModalidadePublicacao] = useState(
    dadosIniciais.modalidade ?? 'PRESENCIAL',
  )
  const [origemEndereco, setOrigemEndereco] = useState(
    dadosIniciais.origem_localizacao === 'ORGANIZACAO' ? 'ORGANIZACAO' : 'PROPRIA',
  )
  const [enderecoVaga, setEnderecoVaga] = useState(() =>
    localizacaoInicial(dadosIniciais.localizacao),
  )
  const [enderecoAlterado, setEnderecoAlterado] = useState(false)
  const [causaId, setCausaId] = useState(String(causaInicial ?? ''))
  const salvando = acao === 'salvar'
  const enviando = Boolean(acao)

  useEffect(() => {
    if (enviando) return
    const campo = Object.keys(errosCampos)[0]
    if (campo) formulario.current?.elements.namedItem(campo)?.focus()
  }, [errosCampos, enviando])

  function alterarEncontros(novos) {
    setEncontros(novos)
    setEncontrosAlterados(true)
    setErroEncontros('')
    if (novos.every(item => item.dataInicio && item.horaInicio && item.dataFim && item.horaFim)) {
      try {
        prepararOcorrencias(novos, publicada?.ocorrencias)
      } catch (failure) {
        setErroEncontros(failure.message)
      }
    }
  }

  function limparErros() {
    setErro('')
    setErrosCampos({})
    setErroEncontros('')
    setErroMidia('')
  }

  function checarFotos() {
    if (enviarFotos && fotos.length > MAX_FOTOS_VAGA) {
      setErroMidia(`Reduza a galeria para até ${MAX_FOTOS_VAGA} fotos.`)
      return false
    }
    return true
  }

  async function incluirMidia(dados) {
    const payload = { ...dados }
    if (enviarFotos) {
      payload.fotos = []
      payload.enquadramento_fotos = {}
      for (const foto of fotos) {
        let url = foto.url ?? arquivosEnviados.current.get(foto.arquivo)
        if (!url) {
          url = await enviarFotoVaga(foto.arquivo)
          arquivosEnviados.current.set(foto.arquivo, url)
        }
        payload.fotos.push(url)
        payload.enquadramento_fotos[url] = foto.enquadramento
      }
    }
    if (enviarDocumentos) {
      payload.documentos_exigidos = []
      for (const documento of documentos) {
        let link = documento.modelo_url.trim() || null
        const arquivo = documento.arquivoModelo
        if (arquivo) {
          link = arquivosEnviados.current.get(arquivo)
          if (!link) {
            const enviado = await enviarModeloTermo(arquivo)
            link = enviado.url
            arquivosEnviados.current.set(arquivo, link)
          }
        }
        payload.documentos_exigidos.push({
          id: documento.id,
          tipo: documento.tipo,
          nome: documento.nome.trim(),
          orientacao: documento.orientacao.trim(),
          obrigatorio: documento.obrigatorio,
          modelo_url: link,
        })
      }
    }
    return payload
  }

  function informarFalha(failure, fallback) {
    const resposta = failure.response
    const detalhe = resposta?.data?.detail
    if (resposta?.status === 409 && rascunho) setConflito(true)

    if (Array.isArray(detalhe)) {
      const erros = detalhe.map(item => ({
        ...item,
        loc: item.loc?.[1] === 'dados' ? ['body', ...item.loc.slice(2)] : item.loc,
      }))
      const invalidos = errosPublicacao(erros)
      setErrosCampos(invalidos.campos)
      setErroEncontros(invalidos.encontros)
      setErro(invalidos.mensagem)
    } else {
      setErro(typeof detalhe === 'string' ? detalhe : fallback)
    }
  }

  function dadosDoFormulario() {
    const dados = {
      ...lerFormularioVaga(formulario.current, origemEndereco, enderecoVaga),
      causa_id: causaId ? Number(causaId) : null,
    }
    if (!publicada) return dados
    if (enderecoAlterado && dados.modalidade !== 'REMOTO') {
      dados.localizacao ??= null
      dados.origem_localizacao ??= null
    } else {
      delete dados.localizacao
      delete dados.origem_localizacao
    }
    return dados
  }

  function dadosDoRascunho(dados) {
    return {
      ...dados,
      localizacao: dados.localizacao ?? null,
      origem_localizacao: dados.origem_localizacao ?? null,
      ocorrencias: encontrosParaRascunho(encontros),
    }
  }

  async function salvar() {
    if (envioPendente.current || conflito) return
    limparErros()
    if (!checarFotos()) return

    const dados = dadosDoRascunho(dadosDoFormulario())
    envioPendente.current = true
    setAcao('salvar')
    try {
      const payload = await incluirMidia(dados)
      const salvo = await salvarRascunho(rascunho, payload)
      setRascunho(salvo)
      setFotos(fotosDoRascunho(salvo.dados))
      setDocumentos((salvo.dados.documentos_exigidos ?? []).map(documentoDaVaga))
      if (!rascunho) onSalvo(salvo.id)
    } catch (failure) {
      informarFalha(failure, 'Não foi possível salvar o rascunho. Tente novamente.')
    } finally {
      envioPendente.current = false
      setAcao(null)
    }
  }

  async function enviar(event) {
    event.preventDefault()
    if (envioPendente.current || conflito) return
    limparErros()

    const dados = dadosDoFormulario()
    const invalidos = validarPublicacao(dados)
    if (
      modalidadePublicacao !== 'REMOTO' && origemEndereco === 'PROPRIA'
      && (!publicada || enderecoAlterado)
    ) {
      Object.assign(invalidos, validarLocalizacao(enderecoVaga))
    }
    if (
      dados.causa_id !== publicada?.causa.id
      && !catalogo.itens.some(causa => causa.id === dados.causa_id && causa.ativo)
    ) {
      invalidos.causa_id = 'Selecione uma causa disponível.'
    }
    setErrosCampos(invalidos)

    const fotosValidas = checarFotos()
    const documentosInvalidos = enviarDocumentos && documentos.some(
      doc =>
        doc.nome.trim().length < 2 ||
        (doc.modelo_url.trim() && !linkModeloValido(doc.modelo_url.trim())),
    )
    if (fotosValidas && documentosInvalidos) {
      setErroMidia('Informe o nome de cada documento e um link HTTPS válido, quando houver modelo.')
    }

    const enviarOcorrencias = !publicada || (encontrosAlterados && !horariosBloqueados)
    let ocorrencias
    if (enviarOcorrencias) {
      try {
        ocorrencias = prepararOcorrencias(encontros, publicada?.ocorrencias)
      } catch (failure) {
        setErroEncontros(failure.message)
      }
    }
    if (Object.keys(invalidos).length) setErro('Confira os campos indicados e tente novamente.')
    if (
      Object.keys(invalidos).length || (enviarOcorrencias && !ocorrencias)
      || !fotosValidas || documentosInvalidos
    )
      return

    envioPendente.current = true
    setAcao(publicada ? 'editar' : 'publicar')
    try {
      const payload = await incluirMidia(dados)
      if (publicada) {
        await atualizarVaga(publicada.id, { ...payload, ...(ocorrencias && { ocorrencias }) })
        onEditada()
        onClose()
        return
      }
      if (rascunho) {
        await publicarRascunho(rascunho, dadosDoRascunho(payload))
      } else {
        await publicarVaga({ ...payload, ocorrencias })
      }
      onPublicada()
      onClose()
    } catch (failure) {
      informarFalha(failure, publicada
        ? 'Não foi possível salvar a vaga. Tente novamente.'
        : 'Não foi possível publicar a vaga. Tente novamente.')
    } finally {
      envioPendente.current = false
      setAcao(null)
    }
  }

  function atributosCampo(campo) {
    return {
      'aria-invalid': Boolean(errosCampos[campo]),
      'aria-describedby': errosCampos[campo] ? `vaga-${campo}-erro` : undefined,
    }
  }

  function erroCampo(campo) {
    return (
      errosCampos[campo] && (
        <span className={styles.fieldError} id={`vaga-${campo}-erro`}>
          {errosCampos[campo]}
        </span>
      )
    )
  }

  return (
    <form
      ref={formulario}
      noValidate
      aria-label={publicada ? 'Editar vaga' : 'Publicar vaga'}
      onSubmit={enviar}
      aria-busy={enviando}
    >
      {rascunho?.atualizado_em && (
        <p role="status" className={styles.demoNotice}>
          Rascunho salvo em{' '}
          <time dateTime={rascunho.atualizado_em}>
            {horarioSalvamento.format(new Date(rascunho.atualizado_em))}
          </time>
          .
        </p>
      )}
      <fieldset className={styles.publicationFields} disabled={enviando}>
        <div className={styles.formGrid}>
          <div className={`${styles.formField} ${styles.fullWidth}`}>
            <label htmlFor="vaga-titulo">Título da vaga</label>
            <input
              id="vaga-titulo"
              name="titulo"
              defaultValue={dadosIniciais.titulo ?? ''}
              minLength={3}
              maxLength={150}
              required
              {...atributosCampo('titulo')}
            />
            {erroCampo('titulo')}
          </div>
          <div className={`${styles.formField} ${styles.fullWidth}`}>
            <label htmlFor="vaga-descricao">Descrição</label>
            <textarea
              id="vaga-descricao"
              name="descricao"
              defaultValue={dadosIniciais.descricao ?? ''}
              minLength={10}
              maxLength={5000}
              rows={3}
              required
              {...atributosCampo('descricao')}
            />
            {erroCampo('descricao')}
          </div>
          <div className={`${styles.formField} ${styles.fullWidth}`}>
            <label htmlFor="vaga-atividades">Atividades do voluntário</label>
            <textarea
              id="vaga-atividades"
              name="atividades"
              defaultValue={dadosIniciais.atividades ?? ''}
              minLength={10}
              maxLength={5000}
              rows={3}
              required
              {...atributosCampo('atividades')}
            />
            {erroCampo('atividades')}
          </div>
          <div className={styles.formField}>
            <label htmlFor="vaga-causa">Causa</label>
            <select
              id="vaga-causa"
              name="causa_id"
              value={causaId}
              onChange={event => setCausaId(event.target.value)}
              required
              disabled={catalogo.carregando || Boolean(catalogo.erro)}
              {...atributosCampo('causa_id')}
            >
              <option value="">Selecione uma causa</option>
              {publicada && !catalogo.itens.some(causa => causa.id === causaInicial) && (
                <option value={causaInicial}>{publicada.causa.nome}</option>
              )}
              {catalogo.itens
                .filter(causa => causa.ativo || causa.id === causaInicial)
                .map(causa => (
                  <option key={causa.id} value={causa.id}>
                    {causa.nome}
                  </option>
                ))}
            </select>
            {erroCampo('causa_id')}
            {catalogo.erro && (
              <div>
                <p role="alert">{catalogo.erro}</p>
                <button className={explorar.retry} type="button" onClick={catalogo.recarregar}>
                  Tentar carregar causas novamente
                </button>
              </div>
            )}
          </div>
          <div className={styles.formField}>
            <label htmlFor="vaga-modalidade">Modalidade</label>
            <select
              id="vaga-modalidade"
              name="modalidade"
              required
              value={modalidadePublicacao}
              onChange={event => setModalidadePublicacao(event.target.value)}
              {...atributosCampo('modalidade')}
            >
              {Object.entries(MODALIDADES).map(([valor, texto]) => (
                <option key={valor} value={valor}>
                  {texto}
                </option>
              ))}
            </select>
            {erroCampo('modalidade')}
          </div>
          <div className={`${styles.formField} ${styles.fullWidth}`}>
            <label htmlFor="vaga-local">Local ou atividade remota</label>
            <input
              id="vaga-local"
              name="local"
              defaultValue={dadosIniciais.local ?? ''}
              minLength={3}
              maxLength={500}
              required
              {...atributosCampo('local')}
            />
            {erroCampo('local')}
          </div>
          <div className={styles.formField}>
            <label htmlFor="vaga-periodo">Período</label>
            <select
              id="vaga-periodo"
              name="periodo"
              defaultValue={dadosIniciais.periodo ?? 'MANHA'}
              required
              {...atributosCampo('periodo')}
            >
              {Object.entries(PERIODOS).map(([valor, texto]) => (
                <option key={valor} value={valor}>
                  {texto}
                </option>
              ))}
            </select>
            {erroCampo('periodo')}
          </div>
          <div className={styles.formField}>
            <label htmlFor="vaga-carga">Carga horária (horas)</label>
            <input
              id="vaga-carga"
              name="carga_horaria"
              defaultValue={dadosIniciais.carga_horaria ?? ''}
              type="number"
              min="0.01"
              max="99999.99"
              step="0.01"
              required
              {...atributosCampo('carga_horaria')}
            />
            {erroCampo('carga_horaria')}
          </div>
          <div className={styles.formField}>
            <label htmlFor="vaga-quantidade">Número de vagas</label>
            <input
              id="vaga-quantidade"
              name="numero_vagas"
              defaultValue={dadosIniciais.numero_vagas ?? ''}
              type="number"
              min="1"
              step="1"
              required
              {...atributosCampo('numero_vagas')}
            />
            {erroCampo('numero_vagas')}
          </div>
        </div>
        {modalidadePublicacao !== 'REMOTO' ? (
          <>
            <div className={styles.formField}>
              <label htmlFor="vaga-origem-endereco">Endereço da atividade</label>
              <select
                id="vaga-origem-endereco"
                name="origem_localizacao"
                value={origemEndereco}
                onChange={event => {
                  setOrigemEndereco(event.target.value)
                  setEnderecoAlterado(true)
                }}
                {...atributosCampo('origem_localizacao')}
              >
                <option value="PROPRIA">Endereço próprio desta vaga</option>
                <option value="ORGANIZACAO">Endereço cadastrado da organização</option>
              </select>
              {erroCampo('origem_localizacao')}
            </div>
            {origemEndereco === 'PROPRIA' ? (
              <LocationFields
                value={enderecoVaga}
                onChange={valor => {
                  setEnderecoVaga(valor)
                  setEnderecoAlterado(true)
                }}
                errors={errosCampos}
                disabled={enviando}
              />
            ) : (
              <p>
                Use o endereço cadastrado da organização quando o encontro ocorrer na sede.{' '}
                <Link to="/organizacao/perfil">Conferir endereço da organização</Link>
              </p>
            )}
          </>
        ) : (
          <p>
            Atividade remota: informe a plataforma ou orientação no campo de local. Endereço
            presencial e coordenadas não são enviados.
          </p>
        )}
        {horariosBloqueados && (
          <p role="status">Os horários estão bloqueados porque há candidaturas pendentes ou aceitas, ou participações já validadas.</p>
        )}
        <EncontrosEditor
          encontros={encontros}
          onChange={alterarEncontros}
          erro={erroEncontros}
          bloqueado={horariosBloqueados}
        />
        <VagaMediaFields
          fotos={fotos}
          setFotos={setFotos}
          documentos={documentos}
          setDocumentos={setDocumentos}
          error={erroMidia}
          onError={setErroMidia}
          disabled={enviando}
        />

        {erro && (
          <p className={styles.error} role="alert">
            {erro}
          </p>
        )}
        {conflito && (
          <p className={styles.demoNotice}>
            Carregar a versão salva descarta as alterações deste formulário.
          </p>
        )}

        <div className={styles.formActions}>
          <button type="button" onClick={onClose}>
            Cancelar
          </button>
          {!publicada && (
            conflito ? (
              <button type="button" onClick={onRecarregar}>
                Carregar versão salva
              </button>
            ) : (
              <button type="button" onClick={salvar}>
                {salvando ? 'Salvando…' : 'Salvar rascunho'}
              </button>
            )
          )}
          <button className={styles.primaryButton} type="submit" disabled={conflito}>
            {publicada
              ? (acao === 'editar' ? 'Salvando…' : 'Salvar alterações')
              : (acao === 'publicar' ? 'Publicando…' : 'Publicar vaga')}
          </button>
        </div>
      </fieldset>
    </form>
  )
}
