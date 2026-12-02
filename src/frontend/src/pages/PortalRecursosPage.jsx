import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ACOES_MODERACAO, SITUACOES, acessarRecursos, dataModeracao, enviarRecurso, erroModeracao, minhasDecisoes } from '../services/moderacaoService'
import s from './Moderacao.module.css'

// Também usada na tela de conta suspensa, que envia o recurso pela sessão comum.
export function Decisao({ decisao, enviar: enviarPedido, onSave, onExpired }) {
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const pendente = useRef(false)
  async function enviar(event) {
    event.preventDefault()
    if (pendente.current) return
    pendente.current = true; setEnviando(true); setErro('')
    try { await enviarPedido(decisao.id, Object.fromEntries(new FormData(event.currentTarget))); onSave() }
    catch (error) { if (error.response?.status === 401 && onExpired) onExpired(); else setErro(erroModeracao(error)) }
    finally { pendente.current = false; setEnviando(false) }
  }
  return <article className={s.card} aria-label={'Decisão ' + decisao.id}>
    <h2>Decisão #{decisao.id} · {ACOES_MODERACAO[decisao.acao]}</h2><p>{decisao.vaga_id && `Vaga #${decisao.vaga_id} · `}{dataModeracao(decisao.criado_em)}</p>
    <p><strong>Justificativa da administração:</strong> {decisao.justificativa}</p>
    {decisao.revogada_em && <p className={s.feedback}>Medida revogada em {dataModeracao(decisao.revogada_em)}. {decisao.motivo_revogacao}</p>}
    {decisao.recurso ? <div className={s.history}><h3>Seu recurso · {SITUACOES[decisao.recurso.situacao]}</h3><p>{decisao.recurso.justificativa}</p>{decisao.recurso.resposta && <p><strong>Resposta:</strong> {decisao.recurso.resposta}</p>}</div>
      : !decisao.revogada_em && <form className={s.form} aria-label={'Recorrer da decisão ' + decisao.id} onSubmit={enviar}><fieldset disabled={enviando}>
        <label>Justificativa do recurso<textarea required name="justificativa" minLength={10} maxLength={2000} rows={4} /></label>
        <p className={s.muted}>Explique por que a medida deve ser revista. Você pode enviar um recurso por decisão. A medida continua em vigor durante a análise.</p>
        {erro && <p role="alert" className={s.error}>{erro}</p>}<button className={s.primary}>{enviando ? 'Enviando…' : 'Enviar recurso'}</button>
      </fieldset></form>}
  </article>
}
export default function PortalRecursosPage() {
  const [token, setToken] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const pendente = useRef(false)
  const [erro, setErro] = useState('')
  const [resultado, setResultado] = useState({ chave: null, lista: null })
  const [pagina, setPagina] = useState(1)
  const [revisao, setRevisao] = useState(0)
  const [mensagem, setMensagem] = useState('')
  const chave = JSON.stringify([token, pagina, revisao])
  const carregando = token && resultado.chave !== chave
  const lista = resultado.chave === chave ? resultado.lista : null
  function expirar() { setToken(null); setResultado({ chave: null, lista: null }); setErro('Seu acesso aos recursos expirou. Entre novamente neste portal.') }
  async function entrar(event) {
    event.preventDefault()
    if (pendente.current) return
    pendente.current = true; setEnviando(true); setErro('')
    try { const acesso = await acessarRecursos(Object.fromEntries(new FormData(event.currentTarget))); setPagina(1); setResultado({ chave: null, lista: null }); setToken(acesso.access_token) }
    catch (error) { setErro(erroModeracao(error)) }
    finally { pendente.current = false; setEnviando(false) }
  }
  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    minhasDecisoes(token, { pagina, por_pagina: 20 }, controller.signal)
      .then(lista => { if (!controller.signal.aborted) setResultado({ chave, lista }) })
      .catch(error => {
        if (controller.signal.aborted) return
        setResultado({ chave, lista: null })
        if (error.response?.status === 401) { setToken(null); setErro('Seu acesso aos recursos expirou. Entre novamente neste portal.') }
        else setErro(erroModeracao(error))
      })
    return () => controller.abort()
  }, [token, pagina, revisao, chave])
  function atualizar() { setMensagem('Recurso enviado. Aguarde a análise da administração.'); setErro(''); setRevisao(n => n+1) }
  return <div className={s.page}><header className={s.header}><Link to="/">VolunJá</Link><nav aria-label="Navegação"><Link to="/login">Entrar na conta</Link><Link to="/vagas">Explorar vagas</Link></nav></header>
    <main className={s.main}><h1>Recursos de moderação</h1><p>Consulte as medidas aplicadas à sua organização ou aos seus anúncios e solicite uma revisão.</p>
      <p>Este portal permanece disponível para contas bloqueadas pela moderação. O acesso permite apenas consultar decisões e recorrer.</p>
      <p role="status" className={s.feedback}>{mensagem}</p>{erro && <p role="alert" className={s.error}>{erro}</p>}
      {!token ? <form className={s.form} aria-label="Acessar recursos" onSubmit={entrar}><fieldset disabled={enviando}><label>E-mail da organização<input type="email" name="email" autoComplete="username" required maxLength={254} /></label><label>Senha<input type="password" name="senha" autoComplete="current-password" required maxLength={1024} /></label><button className={s.primary}>{enviando ? 'Entrando…' : 'Acessar recursos'}</button></fieldset></form>
        : <><div className={s.line}><button className={s.secondary} onClick={() => { setErro(''); setRevisao(n => n+1) }} disabled={carregando}>Atualizar decisões</button><button className={s.secondary} onClick={() => { setToken(null); setResultado({ chave: null, lista: null }); setMensagem('') }}>Sair do portal</button></div>
          {carregando ? <p role="status">Carregando suas decisões…</p> : lista && <><p>{lista.total} decisões para sua organização</p>{lista.itens.length === 0 && <p>Nenhuma medida de moderação registrada nesta página.</p>}{lista.itens.map(d => <Decisao key={d.id} decisao={d} enviar={(id, dados) => enviarRecurso(token, id, dados)} onSave={atualizar} onExpired={expirar} />)}
            {lista.total > 20 && <nav className={s.pagination} aria-label="Paginação das decisões"><button className={s.secondary} disabled={pagina === 1} onClick={() => setPagina(pagina-1)}>Anterior</button><span>Página {pagina} de {Math.ceil(lista.total/20)}</span><button className={s.secondary} disabled={pagina*20 >= lista.total} onClick={() => setPagina(pagina+1)}>Próxima</button></nav>}
          </>}
        </>}
    </main></div>
}
