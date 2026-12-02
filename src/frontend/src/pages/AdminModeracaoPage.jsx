import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { ACOES_MODERACAO, ACOES_VAGA, ACOES_VOLUNTARIO, MOTIVOS_DENUNCIA, SITUACOES, analisarRecurso, aplicarDecisao, consultarDenuncias, consultarVoluntarioDenunciado, dataModeracao, decidirVoluntario, erroModeracao, listarDenuncias, listarRecursos, listarVoluntariosDenunciados } from '../services/moderacaoService'
import s from './Moderacao.module.css'

function Paginacao({ pagina, total, onChange }) {
  return total > 20 && <nav className={s.pagination} aria-label="Paginação"><button className={s.secondary} disabled={pagina <= 1} onClick={() => onChange(pagina-1)}>Anterior</button><span>Página {pagina} de {Math.ceil(total/20)}</span><button className={s.secondary} disabled={pagina*20 >= total} onClick={() => onChange(pagina+1)}>Próxima</button></nav>
}
// O alvo da decisão é uma vaga (e sua organização) ou a conta de um voluntário.
const ALVOS = {
  vaga: { acoes: ACOES_VAGA, aplicar: aplicarDecisao, titular: 'A organização',
    efeito: 'A suspensão e a remoção ocultam o anúncio. Medidas sobre a conta ocultam todas as vagas e levam a organização à tela de suspensão.' },
  voluntario: { acoes: ACOES_VOLUNTARIO, aplicar: decidirVoluntario, titular: 'O voluntário',
    efeito: 'A suspensão leva a pessoa à tela de suspensão sempre que entrar na conta, até que a medida seja revogada.' },
}
function FormularioDecisao({ alvo, id, onSave }) {
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const pendente = useRef(false)
  const { acoes, aplicar, titular, efeito } = ALVOS[alvo]
  async function enviar(event) {
    event.preventDefault()
    if (pendente.current) return
    pendente.current = true; setEnviando(true); setErro('')
    const form = event.currentTarget
    try { await aplicar(id, Object.fromEntries(new FormData(form))); form.reset(); onSave('Decisão registrada e aplicada.') }
    catch (error) { setErro(erroModeracao(error)) }
    finally { pendente.current = false; setEnviando(false) }
  }
  return <form className={s.form} aria-label="Decidir denúncias" onSubmit={enviar}><fieldset disabled={enviando}>
    <h3>Registrar decisão</h3><p className={s.muted}>{efeito} {titular} pode recorrer. O histórico é preservado.</p>
    <label>Medida<select name="acao" required defaultValue=""><option value="" disabled>Selecione a medida</option>{acoes.map(acao => <option value={acao} key={acao}>{ACOES_MODERACAO[acao]}</option>)}</select></label>
    <label>Justificativa da decisão<textarea required name="justificativa" minLength={10} maxLength={2000} rows={4} /></label>
    <p className={s.muted}>{titular} recebe esta justificativa. Preserve a identidade de quem denunciou.</p>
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
  const voluntario = recurso.voluntario_id != null
  return <article className={s.card} aria-label={'Recurso ' + recurso.id}>
    <h3>Recurso #{recurso.id} · decisão #{recurso.decisao_id}</h3><p>{ACOES_MODERACAO[recurso.acao]} · {voluntario ? `conta de voluntário #${recurso.voluntario_id}` : `organização #${recurso.organizacao_id}`}</p>
    {voluntario ? <Link to={'?voluntario=' + recurso.voluntario_id}>Consultar denúncias da conta #{recurso.voluntario_id}</Link> : <Link to={'?vaga=' + recurso.vaga_id}>Consultar denúncias da vaga #{recurso.vaga_id}</Link>}
    <p><strong>Justificativa da medida:</strong> {recurso.motivo_medida}</p><p><strong>{voluntario ? 'Recurso do voluntário' : 'Recurso da organização'}:</strong> {recurso.justificativa}</p>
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
  const voluntarioId = vagaId ? null : params.get('voluntario')
  const [pagina, setPagina] = useState(1)
  const [paginaVoluntarios, setPaginaVoluntarios] = useState(1)
  const [paginaDetalhe, setPaginaDetalhe] = useState(1)
  const [paginaRecursos, setPaginaRecursos] = useState(1)
  const [pendentes, setPendentes] = useState(true)
  const [soRecursosPendentes, setSoRecursosPendentes] = useState(true)
  const [revisao, setRevisao] = useState(0)
  const [resultado, setResultado] = useState({ chave: null })
  const [mensagem, setMensagem] = useState('')
  const chave = JSON.stringify([pagina, paginaVoluntarios, paginaDetalhe, paginaRecursos, pendentes, soRecursosPendentes, vagaId, voluntarioId, revisao])
  const carregando = resultado.chave !== chave
  const { lista, contas, detalhe, recursos, erro } = resultado
  useEffect(() => {
    const controller = new AbortController()
    const detalhePaginado = { pagina: paginaDetalhe, por_pagina: 20 }
    Promise.all([
      listarDenuncias({ pagina, por_pagina: 20, pendentes }, controller.signal),
      listarVoluntariosDenunciados({ pagina: paginaVoluntarios, por_pagina: 20, pendentes }, controller.signal),
      listarRecursos({ pagina: paginaRecursos, por_pagina: 20, pendentes: soRecursosPendentes }, controller.signal),
      vagaId ? consultarDenuncias(vagaId, detalhePaginado, controller.signal)
        : voluntarioId ? consultarVoluntarioDenunciado(voluntarioId, detalhePaginado, controller.signal) : Promise.resolve(null),
    ]).then(([lista, contas, recursos, detalhe]) => { if (!controller.signal.aborted) setResultado({ chave, lista, contas, recursos, detalhe, erro: '' }) })
      .catch(error => { if (!controller.signal.aborted) setResultado({ chave, erro: erroModeracao(error) }) })
    return () => controller.abort()
  }, [pagina, paginaVoluntarios, paginaDetalhe, paginaRecursos, pendentes, soRecursosPendentes, vagaId, voluntarioId, revisao, chave])
  function atualizar(texto) { setMensagem(texto); setRevisao(n => n+1) }
  function selecionar(alvo, id) { setPaginaDetalhe(1); setParams({ [alvo]: id }); setMensagem('') }
  function alterarFiltro(valor) { setPendentes(valor); setPagina(1); setPaginaVoluntarios(1) }
  const alvo = detalhe?.vaga ? 'vaga' : 'voluntario'
  return <div className={s.page}><header className={s.header}><Link to="/">VolunJá</Link><nav aria-label="Navegação administrativa"><Link to="/admin">Cadastros</Link><Link to="/vagas">Ver vagas</Link><button className={s.secondary} onClick={logout}>Sair</button></nav></header>
    <main className={s.main}><h1>Denúncias e recursos</h1><p>Analise os relatos sobre vagas e contas de voluntários, registre uma medida e acompanhe os recursos.</p>
      <p className={s.feedback} role="status">{mensagem}</p>
      {carregando ? <p role="status">Carregando denúncias e recursos…</p> : erro ? <><p role="alert" className={s.error}>{erro}</p><button className={s.secondary} onClick={() => setRevisao(n => n+1)}>Tentar novamente</button></> : <>
        <label className={s.toggle}><input type="checkbox" checked={pendentes} onChange={e => alterarFiltro(e.target.checked)} />Somente denúncias pendentes</label>
        <section className={s.section} aria-labelledby="titulo-denuncias"><h2 id="titulo-denuncias">Vagas denunciadas</h2>
          <p>{lista?.total ?? 0} vagas com denúncias neste filtro</p>
          <ul className={s.cards}>{lista?.itens.map(vaga => <li className={s.card} key={vaga.vaga_id}><h3>{vaga.titulo}</h3><p>{vaga.organizacao_nome} · {vaga.status}</p><p>{vaga.total_denuncias} denúncias · {vaga.pendentes} pendentes</p><p className={s.muted}>Última denúncia: {dataModeracao(vaga.ultima_denuncia)}</p><button className={s.secondary} onClick={() => selecionar('vaga', vaga.vaga_id)}>Analisar vaga #{vaga.vaga_id}</button></li>)}</ul>
          {lista?.total === 0 && <p>Nenhuma vaga com denúncias neste filtro.</p>}<Paginacao pagina={pagina} total={lista?.total ?? 0} onChange={setPagina} />
        </section>
        <section className={s.section} aria-labelledby="titulo-contas"><h2 id="titulo-contas">Contas de voluntários denunciadas</h2>
          <p>{contas?.total ?? 0} contas com denúncias neste filtro</p>
          <ul className={s.cards}>{contas?.itens.map(conta => <li className={s.card} key={conta.voluntario_id}><h3>{conta.nome}</h3><p>{conta.ativo ? 'Conta ativa' : 'Conta suspensa ou inativa'}</p><p>{conta.total_denuncias} denúncias · {conta.pendentes} pendentes</p><p className={s.muted}>Última denúncia: {dataModeracao(conta.ultima_denuncia)}</p><button className={s.secondary} onClick={() => selecionar('voluntario', conta.voluntario_id)}>Analisar conta #{conta.voluntario_id}</button></li>)}</ul>
          {contas?.total === 0 && <p>Nenhuma conta com denúncias neste filtro.</p>}<Paginacao pagina={paginaVoluntarios} total={contas?.total ?? 0} onChange={setPaginaVoluntarios} />
        </section>
        {detalhe && <section className={s.card} aria-label="Detalhes da moderação"><h2>{detalhe.vaga?.titulo ?? detalhe.voluntario.nome}</h2><p>{alvo === 'voluntario' && 'Conta de voluntário · '}{detalhe.total} denúncias recebidas</p>
          {detalhe.denuncias.map(d => <article className={s.history} key={d.id}><h3>{MOTIVOS_DENUNCIA[d.motivo]}</h3><p>{d.descricao}</p><p className={s.muted}>{d.denunciante_id ? 'Conta #' + d.denunciante_id : 'Conta excluída'} · {dataModeracao(d.criado_em)} · {SITUACOES[d.situacao]}</p></article>)}
          <Paginacao pagina={paginaDetalhe} total={detalhe.total} onChange={setPaginaDetalhe} />
          <h3>Histórico de decisões</h3>{!detalhe.decisoes.length && <p>Nenhuma decisão registrada.</p>}{detalhe.decisoes.map(d => <div className={s.history} key={d.id}><p><strong>{ACOES_MODERACAO[d.acao]}</strong> · {dataModeracao(d.criado_em)}{d.revogada_em && ' · Revogada'}</p><p className={s.muted}>Administrador: {d.administrador_id ? '#' + d.administrador_id : 'Conta excluída'}</p><p>{d.justificativa}</p>{d.motivo_revogacao && <p>Revogação: {d.motivo_revogacao} · administrador #{d.revogada_por}</p>}</div>)}
          <FormularioDecisao key={alvo + (vagaId ?? voluntarioId)} alvo={alvo} id={vagaId ?? voluntarioId} onSave={atualizar} />
        </section>}
        <section className={s.section} aria-labelledby="titulo-recursos"><h2 id="titulo-recursos">Recursos de organizações e voluntários</h2><label className={s.toggle}><input type="checkbox" checked={soRecursosPendentes} onChange={e => { setSoRecursosPendentes(e.target.checked); setPaginaRecursos(1) }} />Somente recursos pendentes</label>
          <p>{recursos?.total ?? 0} recursos neste filtro</p>{recursos?.itens.map(r => <AnaliseRecurso key={r.id} recurso={r} onSave={atualizar} />)}{recursos?.total === 0 && <p>Nenhum recurso neste filtro.</p>}<Paginacao pagina={paginaRecursos} total={recursos?.total ?? 0} onChange={setPaginaRecursos} />
        </section>
      </>}
    </main></div>
}
