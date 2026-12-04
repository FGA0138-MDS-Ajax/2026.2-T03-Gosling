import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import DenunciaDialog from '../components/DenunciaDialog'
import { Footer, Header } from '../components/ui/Layout'
import { useAuth } from '../hooks/useAuth'
import { alterarCandidatura, baixarDocumento, listarCandidatos, validarParticipacao } from '../services/candidaturasService'
import { denunciarCandidato, erroModeracao } from '../services/moderacaoService'
import { salvarArquivo, TIPOS_ACEITOS } from '../utils/candidatura'
import { formatarIndicador } from '../utils/indicadores'
import { initials } from '../utils/initials'
import { resumoEncontro } from '../utils/ocorrencias'
import s from './Moderacao.module.css'

const situacoes = { PENDENTE: 'Pendente', ACEITA: 'Aceita', RECUSADA: 'Recusada', CANCELADA: 'Cancelada' }

// RF19 e RF21: perfil e documentos na triagem; e-mail e telefone chegam só após o aceite.
function Perfil({ pessoa }) {
  const itens = [
    ['Cidade', [pessoa.cidade, pessoa.estado].filter(Boolean).join(' / ')],
    ['Interesses', pessoa.interesses?.join(', ')],
    ['Sobre', pessoa.biografia],
    ['E-mail', pessoa.email, 'mailto:'],
    ['Telefone', pessoa.telefone, 'tel:+55'],
  ].filter(([, valor]) => valor)
  return <>
    <div className={s.perfil}>
      {pessoa.foto_url
        ? <img className={s.avatar} src={pessoa.foto_url} alt="" />
        : <span className={s.avatar} aria-hidden="true">{initials(pessoa.nome)}</span>}
      <h2>{pessoa.nome}</h2>
    </div>
    {itens.length > 0 && <dl className={s.detalhes}>{itens.map(([rotulo, valor, link]) => <div key={rotulo}><dt>{rotulo}</dt><dd>{link ? <a href={link + valor}>{valor}</a> : valor}</dd></div>)}</dl>}
  </>
}

function Candidato({ candidato, encontros, agora, onChange, cheia }) {
  const [pendente, setPendente] = useState(false)
  const enviando = useRef(false)
  const [erro, setErro] = useState('')
  const [encontroId, setEncontroId] = useState('')
  const [denunciando, setDenunciando] = useState(false)
  const pessoa = candidato.voluntario
  const validados = new Set(candidato.participacoes.map(p => p.ocorrencia_id))
  // Horas só são validadas depois do encontro; os futuros não entram na lista.
  const aValidar = encontros.filter(o => new Date(o.fim).getTime() <= agora && !validados.has(o.id))
  const proximo = encontros.find(o => new Date(o.fim).getTime() > agora)
  const encontro = aValidar.find(o => String(o.id) === encontroId)
  const maximo = encontro ? Math.floor((new Date(encontro.fim)-new Date(encontro.inicio))/36000)/100 : undefined
  async function executar(situacao, dados) {
    if (enviando.current) return
    enviando.current = true; setPendente(true); setErro('')
    try {
      if (dados) { await validarParticipacao(candidato.id, dados); onChange('Participação validada. As horas foram registradas no histórico do voluntário.') }
      else { await alterarCandidatura(candidato.id, situacao); onChange('Situação da candidatura atualizada.') }
    } catch (error) { setErro(erroModeracao(error)) }
    finally { enviando.current = false; setPendente(false) }
  }
  function validar(event) {
    event.preventDefault()
    const form = Object.fromEntries(new FormData(event.currentTarget))
    executar(null, { ocorrencia_id: Number(form.ocorrencia_id), horas: form.horas, observacao: form.observacao || null })
  }
  async function baixar(documento) {
    setErro('')
    try {
      const arquivo = await baixarDocumento(candidato.id, documento.id)
      salvarArquivo(arquivo, `${documento.nome}.${(TIPOS_ACEITOS[arquivo.type] ?? 'pdf').toLowerCase()}`)
    } catch { setErro('Não foi possível baixar o documento. Tente novamente.') }
  }
  return <article className={s.card} aria-label={'Candidato ' + pessoa.nome}>
    <Perfil pessoa={pessoa} />
    <p>Candidatura #{candidato.id} · {situacoes[candidato.situacao]}</p>
    {candidato.situacao === 'PENDENTE' && <p className={s.muted}>O e-mail e o telefone da pessoa são liberados depois do aceite.</p>}
    <section aria-label="Documentos enviados"><h3>Documentos</h3>
      {candidato.documentos.length
        ? <ul className={s.documentos}>{candidato.documentos.map(d => <li key={d.id}><button type="button" className={s.secondary} onClick={() => baixar(d)}>Baixar {d.nome}</button></li>)}</ul>
        : <p className={s.muted}>Esta candidatura não tem documentos anexados.</p>}
    </section>
    {erro && <p role="alert" className={s.error}>{erro}</p>}
    {['PENDENTE', 'ACEITA'].includes(candidato.situacao) && !candidato.participacoes.length && <div className={s.line}>{candidato.situacao === 'PENDENTE' && <button className={s.primary} disabled={pendente || cheia} onClick={() => executar('ACEITA')}>{cheia ? 'Capacidade preenchida' : 'Aceitar candidatura'}</button>}<button className={s.secondary} disabled={pendente} onClick={() => executar('RECUSADA')}>Recusar candidatura</button></div>}
    {candidato.participacoes.length > 0 && <section aria-label="Horas já validadas"><h3>Participação validada</h3>{candidato.participacoes.map(p => <p key={p.id}>{resumoEncontro(encontros.find(o => o.id === p.ocorrencia_id))} · {formatarIndicador(p.horas)} h</p>)}</section>}
    {candidato.situacao === 'ACEITA' && (aValidar.length
      ? <form className={s.form} onSubmit={validar} aria-label={'Validar participação de ' + pessoa.nome}><fieldset disabled={pendente}><h3>Validar participação</h3><p className={s.muted}>Registre somente as horas realizadas. A validação fica vinculada a este encontro e à sua conta.</p><label>Encontro<select name="ocorrencia_id" required value={encontroId} onChange={e => setEncontroId(e.target.value)}><option value="" disabled>Selecione um encontro encerrado</option>{aValidar.map(o => <option value={o.id} key={o.id}>{resumoEncontro(o)}</option>)}</select></label><label>Horas realizadas<input name="horas" type="number" min="0.01" step="0.01" max={maximo} required /></label><label>Observação (opcional)<textarea name="observacao" maxLength={500} rows={2} /></label><button className={s.primary} disabled={!encontroId || pendente}>{pendente ? 'Salvando…' : 'Validar horas realizadas'}</button></fieldset></form>
      : <p className={s.muted}>{proximo
        ? `A validação das horas fica disponível quando o encontro terminar. Próximo encontro: ${resumoEncontro(proximo)}.`
        : 'As horas de todos os encontros encerrados já foram validadas.'}</p>)}
    <div className={s.rodape}><button type="button" className={s.secondary} onClick={() => setDenunciando(true)}>Denunciar candidato</button></div>
    {denunciando && <DenunciaDialog titulo="Denunciar candidato" enviarDenuncia={dados => denunciarCandidato(candidato.id, dados)} onClose={() => setDenunciando(false)} />}
  </article>
}
export default function TriagemPage() {
  const { usuario } = useAuth()
  const { id } = useParams()
  const [pagina, setPagina] = useState(1)
  const [revisao, setRevisao] = useState(0)
  const [resultado, setResultado] = useState(null)
  const [mensagem, setMensagem] = useState('')
  const chave = `${usuario.id}:${id}:${pagina}:${revisao}`
  useEffect(() => {
    const controller = new AbortController()
    listarCandidatos(id, pagina, controller.signal)
      // O horário da consulta define quais encontros já terminaram.
      .then(dados => { if (!controller.signal.aborted) setResultado({ chave, dados, agora: Date.now() }) })
      .catch(error => { if (!controller.signal.aborted) setResultado({ chave, erro: erroModeracao(error) }) })
    return () => controller.abort()
  }, [id, pagina, chave])
  const carregando = resultado?.chave !== chave
  const dados = !carregando && resultado?.dados
  function atualizar(texto) { setMensagem(texto); setRevisao(n => n+1) }
  return <div className={s.page}><Header /><main className={s.main}><Link to="/organizacao/vagas">Minhas vagas</Link><h1>Candidatos da vaga #{id}</h1><p>Analise as candidaturas e registre a participação depois de cada encontro.</p><p className={s.feedback} role="status">{mensagem}</p>
    {carregando ? <p role="status">Carregando candidatos…</p> : resultado.erro ? <><p role="alert">{resultado.erro}</p><button className={s.secondary} onClick={() => setRevisao(n => n+1)}>Tentar novamente</button></> : <>
      <p>{dados.vagas_ocupadas}/{dados.capacidade_total} vagas preenchidas · {dados.total} candidaturas</p>{!dados.itens.length && <p>Nenhuma candidatura nesta vaga.</p>}{dados.itens.map(c => <Candidato key={c.id} candidato={c} encontros={dados.encontros} agora={resultado.agora} cheia={dados.vagas_ocupadas >= dados.capacidade_total} onChange={atualizar} />)}
      {dados.total > 20 && <nav className={s.pagination} aria-label="Paginação dos candidatos"><button className={s.secondary} disabled={pagina === 1} onClick={() => setPagina(pagina-1)}>Anterior</button><span>Página {pagina} de {Math.ceil(dados.total/20)}</span><button className={s.secondary} disabled={pagina*20 >= dados.total} onClick={() => setPagina(pagina+1)}>Próxima</button></nav>}
    </>}
  </main><Footer /></div>
}
