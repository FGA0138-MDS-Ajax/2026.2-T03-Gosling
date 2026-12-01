import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { ACOES_MODERACAO, MOTIVOS_DENUNCIA, SITUACOES, analisarRecurso, aplicarDecisao, consultarDenuncias, dataModeracao, erroModeracao, listarDenuncias, listarRecursos } from '../services/moderacaoService'
import s from './Moderacao.module.css'

function Paginacao({ pagina, total, onChange }) {
  return total > 20 && <nav className={s.pagination} aria-label="Paginação"><button className={s.secondary} disabled={pagina <= 1} onClick={() => onChange(pagina-1)}>Anterior</button><span>Página {pagina} de {Math.ceil(total/20)}</span><button className={s.secondary} disabled={pagina*20 >= total} onClick={() => onChange(pagina+1)}>Próxima</button></nav>
}
function FormularioDecisao({ vagaId, onSave }) {
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const pendente = useRef(false)
  async function enviar(event) {
    event.preventDefault()
    if (pendente.current) return
    pendente.current = true; setEnviando(true); setErro('')
    const form = event.currentTarget
    try { await aplicarDecisao(vagaId, Object.fromEntries(new FormData(form))); form.reset(); onSave('Decisão registrada e aplicada.') }
    catch (error) { setErro(erroModeracao(error)) }
    finally { pendente.current = false; setEnviando(false) }
  }
  return <form className={s.form} aria-label="Decidir denúncias" onSubmit={enviar}><fieldset disabled={enviando}>
    <h3>Registrar decisão</h3><p className={s.muted}>A suspensão e a remoção ocultam o anúncio. Medidas sobre a conta ocultam todas as vagas e impedem o acesso comum. A organização pode recorrer. O histórico é preservado.</p>
    <label>Medida<select name="acao" required defaultValue=""><option value="" disabled>Selecione a medida</option>{Object.entries(ACOES_MODERACAO).map(([id, texto]) => <option value={id} key={id}>{texto}</option>)}</select></label>
    <label>Justificativa da decisão<textarea required name="justificativa" minLength={10} maxLength={2000} rows={4} /></label>
    <p className={s.muted}>A organização recebe esta justificativa. Preserve a identidade de quem denunciou.</p>
    {erro && <p role="alert" className={s.error}>{erro}</p>}<button className={s.primary}>{enviando ? 'Aplicando…' : 'Aplicar decisão'}</button>
  </fieldset></form>
}
function AnaliseRecurso({ recurso, onSave }) {
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const pendente = useRef(false)
  async function analisar(event) {
    event.preventDefault()
    if (pendente.current) return
    pendente.current = true; setEnviando(true); setErro('')
    try { await analisarRecurso(recurso.id, Object.fromEntries(new FormData(event.currentTarget))); onSave('Análise do recurso registrada.') }
    catch (error) { setErro(erroModeracao(error)) }
    finally { pendente.current = false; setEnviando(false) }
  }
  return <article className={s.card} aria-label={'Recurso ' + recurso.id}>
    <h3>Recurso #{recurso.id} · decisão #{recurso.decisao_id}</h3><p>{ACOES_MODERACAO[recurso.acao]} · organização #{recurso.organizacao_id}</p>
    <Link to={'?vaga=' + recurso.vaga_id}>Consultar denúncias da vaga #{recurso.vaga_id}</Link>
    <p><strong>Justificativa da medida:</strong> {recurso.motivo_medida}</p><p><strong>Recurso da organização:</strong> {recurso.justificativa}</p>
    <p>{dataModeracao(recurso.criado_em)} · {SITUACOES[recurso.situacao]}</p>
    {recurso.situacao === 'PENDENTE' ? <form className={s.form} onSubmit={analisar} aria-label={'Analisar recurso ' + recurso.id}><fieldset disabled={enviando}>
      <label>Resultado<select name="resultado" required defaultValue=""><option value="" disabled>Selecione o resultado</option><option value="DEFERIDO">Aceitar recurso e revogar esta medida</option><option value="INDEFERIDO">Recusar recurso e manter esta medida</option></select></label>
      <label>Justificativa da análise<textarea name="justificativa" minLength={10} maxLength={2000} required rows={3} /></label>
      {erro && <p role="alert" className={s.error}>{erro}</p>}<button className={s.primary}>{enviando ? 'Salvando…' : 'Concluir análise'}</button>
    </fieldset></form> : <p>Resposta: {recurso.resposta}</p>}
  </article>
}
export default function AdminModeracaoPage() {
  const { logout } = useAuth()
  const [params, setParams] = useSearchParams()
  const vagaId = params.get('vaga')
  const [pagina, setPagina] = useState(1)
  const [paginaDetalhe, setPaginaDetalhe] = useState(1)
  const [paginaRecursos, setPaginaRecursos] = useState(1)
  const [pendentes, setPendentes] = useState(true)
  const [soRecursosPendentes, setSoRecursosPendentes] = useState(true)
  const [revisao, setRevisao] = useState(0)
  const [resultado, setResultado] = useState({ chave: null })
  const [mensagem, setMensagem] = useState('')
  const chave = JSON.stringify([pagina, paginaDetalhe, paginaRecursos, pendentes, soRecursosPendentes, vagaId, revisao])
  const carregando = resultado.chave !== chave
  const { lista, detalhe, recursos, erro } = resultado
  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      listarDenuncias({ pagina, por_pagina: 20, pendentes }, controller.signal),
      listarRecursos({ pagina: paginaRecursos, por_pagina: 20, pendentes: soRecursosPendentes }, controller.signal),
      vagaId ? consultarDenuncias(vagaId, { pagina: paginaDetalhe, por_pagina: 20 }, controller.signal) : Promise.resolve(null),
    ]).then(([lista, recursos, detalhe]) => { if (!controller.signal.aborted) setResultado({ chave, lista, recursos, detalhe, erro: '' }) })
      .catch(error => { if (!controller.signal.aborted) setResultado({ chave, erro: erroModeracao(error) }) })
    return () => controller.abort()
  }, [pagina, paginaDetalhe, paginaRecursos, pendentes, soRecursosPendentes, vagaId, revisao, chave])
  function atualizar(texto) { setMensagem(texto); setRevisao(n => n+1) }
  function selecionar(id) { setPaginaDetalhe(1); setParams({ vaga: id }); setMensagem('') }
  return <div className={s.page}><header className={s.header}><Link to="/">VolunJá</Link><nav aria-label="Navegação administrativa"><Link to="/admin">Cadastros</Link><Link to="/vagas">Ver vagas</Link><button className={s.secondary} onClick={logout}>Sair</button></nav></header>
    <main className={s.main}><h1>Denúncias e recursos</h1><p>Analise os relatos, registre uma medida e acompanhe os recursos das organizações.</p>
      <p className={s.feedback} role="status">{mensagem}</p>
      {carregando ? <p role="status">Carregando denúncias e recursos…</p> : erro ? <><p role="alert" className={s.error}>{erro}</p><button className={s.secondary} onClick={() => setRevisao(n => n+1)}>Tentar novamente</button></> : <>
        <section className={s.section} aria-labelledby="titulo-denuncias"><h2 id="titulo-denuncias">Vagas denunciadas</h2><label className={s.toggle}><input type="checkbox" checked={pendentes} onChange={e => { setPendentes(e.target.checked); setPagina(1) }} />Somente denúncias pendentes</label>
          <p>{lista?.total ?? 0} vagas com denúncias neste filtro</p>
          <ul className={s.cards}>{lista?.itens.map(vaga => <li className={s.card} key={vaga.vaga_id}><h3>{vaga.titulo}</h3><p>{vaga.organizacao_nome} · {vaga.status}</p><p>{vaga.total_denuncias} denúncias · {vaga.pendentes} pendentes</p><p className={s.muted}>Última denúncia: {dataModeracao(vaga.ultima_denuncia)}</p><button className={s.secondary} onClick={() => selecionar(vaga.vaga_id)}>Analisar vaga #{vaga.vaga_id}</button></li>)}</ul>
          {lista?.total === 0 && <p>Nenhuma vaga com denúncias neste filtro.</p>}<Paginacao pagina={pagina} total={lista?.total ?? 0} onChange={setPagina} />
        </section>
        {detalhe && <section className={s.card} aria-label="Detalhes da moderação"><h2>{detalhe.vaga.titulo}</h2><p>{detalhe.total} denúncias recebidas</p>
          {detalhe.denuncias.map(d => <article className={s.history} key={d.id}><h3>{MOTIVOS_DENUNCIA[d.motivo]}</h3><p>{d.descricao}</p><p className={s.muted}>{d.denunciante_id ? 'Conta #' + d.denunciante_id : 'Conta excluída'} · {dataModeracao(d.criado_em)} · {SITUACOES[d.situacao]}</p></article>)}
          <Paginacao pagina={paginaDetalhe} total={detalhe.total} onChange={setPaginaDetalhe} />
          <h3>Histórico de decisões</h3>{!detalhe.decisoes.length && <p>Nenhuma decisão registrada.</p>}{detalhe.decisoes.map(d => <div className={s.history} key={d.id}><p><strong>{ACOES_MODERACAO[d.acao]}</strong> · {dataModeracao(d.criado_em)}{d.revogada_em && ' · Revogada'}</p><p className={s.muted}>Administrador: {d.administrador_id ? '#' + d.administrador_id : 'Conta excluída'}</p><p>{d.justificativa}</p>{d.motivo_revogacao && <p>Revogação: {d.motivo_revogacao} · administrador #{d.revogada_por}</p>}</div>)}
          <FormularioDecisao key={vagaId} vagaId={vagaId} onSave={atualizar} />
        </section>}
        <section className={s.section} aria-labelledby="titulo-recursos"><h2 id="titulo-recursos">Recursos das organizações</h2><label className={s.toggle}><input type="checkbox" checked={soRecursosPendentes} onChange={e => { setSoRecursosPendentes(e.target.checked); setPaginaRecursos(1) }} />Somente recursos pendentes</label>
          <p>{recursos?.total ?? 0} recursos neste filtro</p>{recursos?.itens.map(r => <AnaliseRecurso key={r.id} recurso={r} onSave={atualizar} />)}{recursos?.total === 0 && <p>Nenhum recurso neste filtro.</p>}<Paginacao pagina={paginaRecursos} total={recursos?.total ?? 0} onChange={setPaginaRecursos} />
        </section>
      </>}
    </main></div>
}
