import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BottomNav, Footer, Header } from '../components/ui/Layout'
import { useIndicadores } from '../hooks/useIndicadores'
import { useAuth } from '../hooks/useAuth'
import { baixarComprovante, cancelarCandidatura, listarMinhasCandidaturas } from '../services/candidaturasService'
import { erroModeracao } from '../services/moderacaoService'
import { formatarIndicador } from '../utils/indicadores'
import { resumoEncontro } from '../utils/ocorrencias'
import s from './Moderacao.module.css'

const estados = { PENDENTE: 'Pendente', ACEITA: 'Aceita', RECUSADA: 'Recusada', CANCELADA: 'Cancelada' }
const data = value => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }).format(new Date(value))

export default function CandidaturasPage({ historico = false }) {
  const { usuario } = useAuth()
  const [pagina, setPagina] = useState(1)
  const [revisao, setRevisao] = useState(0)
  const [resultado, setResultado] = useState(null)
  const [pendente, setPendente] = useState(null)
  const enviando = useRef(false)
  const [erroAcao, setErroAcao] = useState('')
  const [mensagem, setMensagem] = useState('')
  const indicadores = useIndicadores({ perfil: 'VOLUNTARIO' })
  const chave = `${usuario.id}:${historico}:${pagina}:${revisao}`
  useEffect(() => {
    const controller = new AbortController()
    listarMinhasCandidaturas({ pagina, somenteValidadas: historico, signal: controller.signal })
      .then(dados => { if (!controller.signal.aborted) setResultado({ chave, dados }) })
      .catch(error => { if (!controller.signal.aborted) setResultado({ chave, erro: erroModeracao(error) }) })
    return () => controller.abort()
  }, [chave, pagina, historico])
  const carregando = resultado?.chave !== chave
  const dados = !carregando && resultado?.dados
  async function executar(id, cancelar) {
    if (enviando.current) return
    enviando.current = true; setPendente(id); setErroAcao(''); setMensagem('')
    try {
      if (cancelar) {
        await cancelarCandidatura(id); setMensagem('Candidatura cancelada. O compromisso foi retirado da sua agenda.'); setRevisao(n => n+1); indicadores.recarregar()
      } else {
        const arquivo = await baixarComprovante(id)
        const url = URL.createObjectURL(arquivo)
        const link = document.createElement('a'); link.href = url; link.download = `comprovante-candidatura-${id}.pdf`; link.click(); URL.revokeObjectURL(url)
      }
    } catch (error) { setErroAcao(erroModeracao(error)) }
    finally { enviando.current = false; setPendente(null) }
  }
  return <div className={s.page}><Header /><main className={s.main}><Link to="/voluntario">Minha área</Link><h1>{historico ? 'Histórico e horas' : 'Minhas candidaturas'}</h1>
    {historico && <section className={s.card} aria-label="Horas de participação"><p>{indicadores.carregando ? 'Carregando horas…' : `${formatarIndicador(indicadores.dados?.horas_validadas)} h de participação validada.`}</p><p className={s.muted}>As horas são registradas pela organização após cada encontro. Comprovantes de candidatura confirmam a inscrição.</p>{indicadores.erro && <p role="alert">{indicadores.erro}</p>}</section>}
    <p role="status" className={s.feedback}>{mensagem}</p>{erroAcao && <p role="alert" className={s.error}>{erroAcao}</p>}
    {carregando ? <p role="status">Carregando candidaturas…</p> : resultado.erro ? <><p role="alert">{resultado.erro}</p><button className={s.secondary} onClick={() => setRevisao(n => n+1)}>Tentar novamente</button></> : <>
      <p>{dados.total} {historico ? 'candidaturas com participação validada' : 'candidaturas registradas'}</p>
      {dados.itens.length === 0 && <p>{historico ? 'Você ainda não tem participações validadas.' : 'Você ainda não se candidatou a uma vaga.'}</p>}
      {dados.itens.map(item => <article className={s.card} key={item.id} aria-label={'Candidatura ' + item.id}><h2><Link to={'/vagas/' + item.vaga.id}>{item.vaga.titulo}</Link></h2><p>{item.vaga.organizacao.nome} · {estados[item.situacao]}</p><p className={s.muted}>Inscrição em {data(item.criado_em)}</p>
        {item.participacoes.length > 0 && <section aria-label="Participações validadas"><h3>Participações validadas</h3>{item.participacoes.map(p => <p key={p.id}>{item.vaga.ocorrencias.find(o => o.id === p.ocorrencia_id) ? resumoEncontro(item.vaga.ocorrencias.find(o => o.id === p.ocorrencia_id)) : 'Encontro registrado'} · <strong>{formatarIndicador(p.horas)} h</strong> · validado em {data(p.validada_em)}</p>)}</section>}
        {item.contato_organizacao && <section aria-label="Contato liberado"><h3>Contato da organização</h3><p>{item.contato_organizacao.nome}</p><p><a href={'mailto:' + item.contato_organizacao.email}>{item.contato_organizacao.email}</a></p>{item.contato_organizacao.telefone && <a href={'tel:+55' + item.contato_organizacao.telefone}>Ligar para a organização</a>}</section>}
        <div className={s.line}><button className={s.secondary} disabled={pendente !== null} onClick={() => executar(item.id, false)}>{pendente === item.id ? 'Aguarde…' : 'Comprovante da candidatura'}</button>{['PENDENTE', 'ACEITA'].includes(item.situacao) && <button className={s.secondary} disabled={pendente !== null} onClick={() => executar(item.id, true)}>Cancelar candidatura</button>}</div>
      </article>)}
      {dados.total > 20 && <nav className={s.pagination} aria-label="Paginação das candidaturas"><button className={s.secondary} disabled={pagina === 1} onClick={() => setPagina(pagina-1)}>Anterior</button><span>Página {pagina} de {Math.ceil(dados.total / 20)}</span><button className={s.secondary} disabled={pagina*20 >= dados.total} onClick={() => setPagina(pagina+1)}>Próxima</button></nav>}
    </>}
  </main><Footer /><BottomNav /></div>
}
