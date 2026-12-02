import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import VagaCard from '../components/VagaCard'
import SavedVagasImport from '../components/SavedVagasImport'
import { ImpactoVoluntario, PeriodoPainel, ProximosEncontros, ResumoCandidaturas } from '../components/IndicadoresPainel'
import { BottomNav, Footer, Header } from '../components/ui/Layout'
import { useAuth } from '../hooks/useAuth'
import { useIndicadores } from '../hooks/useIndicadores'
import { getProfile } from '../services/authService'
import { consultarRecomendacoes } from '../services/indicadoresService'
import { diaEmBrasilia } from '../utils/calendario'
import { formatarIndicador } from '../utils/indicadores'
import { initials } from '../utils/initials'
import { resumoEncontro } from '../utils/ocorrencias'
import { PROFILE_NAMES } from '../utils/profileRoutes'
import { weeklyAvailability } from '../utils/volunteerProfile'
import { PainelVagas } from './OrganizationVagasPage'
import s from './Area.module.css'

const hoje = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: 'numeric', month: 'long' })
const capitalizar = texto => texto.charAt(0).toUpperCase() + texto.slice(1)

function useConta(usuario) {
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    getProfile(usuario.perfil)
      .then(data => { if (active) setProfile(data) })
      .catch(() => { if (active) setError('Não foi possível carregar sua conta. Tente novamente.') })
    return () => { active = false }
  }, [usuario.id, usuario.perfil])
  return { profile: profile?.id === usuario.id ? profile : null, error }
}
function useRecomendacoes(usuarioId) {
  const [tentativa, setTentativa] = useState(0)
  const [resposta, setResposta] = useState(null)
  const chave = `${usuarioId}:${tentativa}`
  useEffect(() => {
    const controller = new AbortController()
    consultarRecomendacoes(controller.signal)
      .then(data => { if (!controller.signal.aborted) setResposta({ chave, itens: data.itens }) })
      .catch(() => { if (!controller.signal.aborted) setResposta({ chave, erro: 'Não foi possível carregar as recomendações.' }) })
    return () => controller.abort()
  }, [chave])
  return { itens: resposta?.chave === chave ? resposta.itens ?? [] : [], carregando: resposta?.chave !== chave,
    erro: resposta?.chave === chave ? resposta.erro : '', recarregar: () => setTentativa(n => n+1) }
}
function Saudacao({ usuario, children }) {
  const [data] = useState(() => capitalizar(hoje.format(new Date())))
  return <div className={s.top}><div><h1 className={s.eyebrow}>Área de {PROFILE_NAMES[usuario.perfil]}</h1><p className={s.greeting}>Olá, {usuario.nome}.</p><p className={s.date}>{data}</p></div><div className={s.topActions}>{children}</div></div>
}
function EstadoIndicadores({ indicadores }) {
  return indicadores.carregando ? <p role="status">Carregando indicadores…</p> : indicadores.erro ? <div className={s.state}><p role="alert">{indicadores.erro}</p><button className={s.secondary} onClick={indicadores.recarregar}>Tentar carregar indicadores</button></div> : null
}
function PerfilResumido({ usuario, profile, error, logout }) {
  const validated = profile?.id === usuario.id
  const completo = validated ? profile.percentual_preenchimento : null
  const turnos = validated ? weeklyAvailability(profile).length : 0
  return <section className={s.card} aria-labelledby="seu-perfil" aria-busy={!validated && !error}>
    <div className={s.profileHead}><span className={s.avatar}>{validated && profile.foto_url ? <img src={profile.foto_url} alt="" /> : initials(usuario.nome)}</span><div><h2 id="seu-perfil">Complete seu perfil</h2><p>{usuario.nome}</p></div></div>
    {error ? <p role="alert" className={s.error}>{error}</p> : !validated ? <p role="status" className={s.muted}>Carregando sua conta…</p> : <>
      <p className={s.muted}>Localização: {[profile.cidade, profile.estado].filter(Boolean).join(' / ') || 'Não informada'}</p>
      <div className={s.progress}><div><span>{completo == null ? 'Preenchimento indisponível' : `${completo}% completo`}</span><span>{completo === 100 ? 'Tudo certo' : 'Dados salvos no perfil'}</span></div><div className={s.bar} role="progressbar" aria-label="Preenchimento do perfil" aria-valuenow={completo ?? undefined} aria-valuemin="0" aria-valuemax="100"><i style={{ width: `${completo ?? 0}%` }} /></div></div>
      <div className={s.badges}><span>{profile.causas?.length ?? 0} interesses</span><span>{turnos} {turnos === 1 ? 'turno' : 'turnos'} disponíveis</span></div>
    </>}
    <div className={s.cardActions}><Link className={s.primary} to="/voluntario/perfil">Editar meu perfil</Link><button type="button" className={s.ghost} onClick={() => logout()}>Sair</button></div>
  </section>
}
function AreaVoluntario({ usuario, logout }) {
  const { profile, error } = useConta(usuario)
  const [periodo, setPeriodo] = useState('tudo')
  const indicadores = useIndicadores({ perfil: 'VOLUNTARIO', periodo })
  const recomendacoes = useRecomendacoes(usuario.id)
  const [agora] = useState(() => Date.now())
  const proxima = indicadores.dados?.proxima_atividade
  const recomendadas = recomendacoes.itens.some(item => item.criterios.length)
  return <>
    <Saudacao usuario={usuario}><Link className={s.secondary} to="/vagas">Explorar vagas</Link></Saudacao>
    <EstadoIndicadores indicadores={indicadores} />
    <div className={s.bento}>
      <section className={s.next} aria-labelledby="proxima-atividade">
        {proxima?.foto && <img src={proxima.foto} alt="" />}
        <span className={s.glass}>{proxima?.status === 'ACEITA' ? 'Candidatura aceita' : proxima ? 'Candidatura pendente' : 'Próxima atividade'}</span>
        <div className={s.nextBody}><h2 id="proxima-atividade">{proxima?.titulo ?? 'Sua próxima atividade aparece aqui'}</h2>
          <p>{proxima ? `${resumoEncontro(proxima)} · ${proxima.local}` : indicadores.carregando ? 'Consultando seus compromissos…' : indicadores.erro ? 'Não foi possível consultar seus compromissos.' : 'Quando você se candidatar, seus próximos encontros aparecem neste espaço.'}</p>
          <div className={s.nextActions}>{proxima ? <Link className={s.white} to={'/vagas/' + proxima.vaga_id}>Ver detalhes</Link> : <Link className={s.white} to="/vagas">Encontrar uma vaga</Link>}<Link className={s.glassButton} to="/voluntario/agenda" state={proxima ? { data: diaEmBrasilia(proxima.inicio) } : undefined}>Abrir agenda</Link></div>
        </div>
      </section>
      <ProximosEncontros dados={indicadores.dados} />
    </div>
    <PeriodoPainel value={periodo} onChange={setPeriodo} />
    <div className={s.metricsRow}><ResumoCandidaturas dados={indicadores.dados} /><ImpactoVoluntario dados={indicadores.dados} /><PerfilResumido usuario={usuario} profile={profile} error={error} logout={logout} /></div>
    <SavedVagasImport />
    <section className={s.section} aria-labelledby="sugestoes"><div className={s.sectionHead}><div><h2 id="sugestoes">{recomendadas ? 'Recomendadas para você' : 'Vagas abertas agora'}</h2><p>{recomendadas ? 'As etiquetas indicam os interesses e horários do perfil que combinam com a vaga.' : 'Marque seus interesses e horários no perfil para receber recomendações.'}</p></div><Link className={s.link} to="/vagas">Ver todas</Link></div>
      {recomendacoes.carregando ? <p className={s.state} role="status">Carregando vagas…</p> : recomendacoes.erro ? <div className={s.state}><p role="alert">{recomendacoes.erro}</p><button type="button" className={s.secondary} onClick={recomendacoes.recarregar}>Tentar novamente</button></div> : recomendacoes.itens.length === 0 ? <p className={s.state}>Nenhuma vaga aberta no momento. Volte em breve.</p> : <div className={s.grid}>{recomendacoes.itens.map(({ vaga, criterios }) => <div key={vaga.id}>{criterios.length > 0 && <p className={s.criteria}>{criterios.map(c => c === 'CAUSA' ? 'Causa do seu interesse' : 'Seus dias e turnos').join(' · ')}</p>}<VagaCard vaga={vaga} agora={agora} /></div>)}</div>}
    </section>
  </>
}
function AreaOrganizacao({ usuario, logout }) {
  const { profile, error } = useConta(usuario)
  const [periodo, setPeriodo] = useState('tudo')
  const indicadores = useIndicadores({ perfil: 'ORGANIZACAO', periodo })
  const dados = indicadores.dados
  const ong = usuario.tipo === 'ONG'
  const estados = dados?.candidaturas_por_situacao
  return <>
    <Saudacao usuario={usuario}><Link className={s.secondary} to="/vagas">Explorar vagas</Link>{ong && <Link className={s.primary} to="/vagas" state={{ abrirPublicacao: true }}>Publicar vaga</Link>}</Saudacao>
    <div className={s.sectionHead}><div><h2>Painel da organização</h2><p>Tipo de organização: {usuario.tipo === 'ONG' ? 'ONG' : 'Projeto social'}</p></div><PeriodoPainel value={periodo} onChange={setPeriodo} /></div>
    <EstadoIndicadores indicadores={indicadores} />
    <dl className={s.metricsFour} aria-label="Indicadores institucionais">{[[dados ? dados.vagas_por_situacao.ABERTA ?? 0 : null, 'Vagas abertas'], [estados ? estados.PENDENTE ?? 0 : null, 'Candidaturas pendentes'], [dados?.voluntarios_aceitos, 'Voluntários aceitos'], [dados?.horas_validadas, 'Horas validadas']].map(([valor, label]) => <div className={s.card} key={label}><dt>{label}</dt><dd>{formatarIndicador(valor)}{label === 'Horas validadas' && ' h'}</dd></div>)}</dl>
    {dados?.pendentes_ha_mais_de_tres_dias > 0 && <div className={s.note}><span>{dados.pendentes_ha_mais_de_tres_dias} candidaturas aguardam resposta há mais de 3 dias.</span><Link to="/organizacao/vagas">Revisar candidaturas</Link></div>}
    <PainelVagas podePublicar={ong} embedded />
    <div className={s.bento}><section className={s.card} aria-labelledby="sua-organizacao"><h2 id="sua-organizacao">Sua organização</h2>
      {error && <p role="alert">{error}</p>}{!profile && !error && <p role="status">Carregando sua conta…</p>}
      {profile?.criado_em && <p className={s.muted}>No VolunJá desde {new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(new Date(profile.criado_em))}.</p>}
      <p className={s.muted}>Horas de candidaturas aceitas: {formatarIndicador(dados?.horas_aceitas)} h. A participação realizada é contabilizada após validação de cada encontro.</p>
      <div className={s.cardActions}><Link className={s.secondary} to="/organizacao/vagas">Minhas vagas</Link><Link className={s.secondary} to="/organizacao/perfil">Editar perfil institucional</Link><Link className={s.secondary} to="/organizacao/notificacoes">Notificações</Link><Link className={s.secondary} to="/recorrer">Recursos de moderação</Link><button className={s.ghost} onClick={() => logout()}>Sair</button></div>
    </section><ProximosEncontros dados={dados} institucional /></div>
  </>
}
export default function ProfilePage() {
  const { usuario, logout } = useAuth()
  return <div className={s.page}><Header /><main className={s.main}>{usuario.perfil === 'VOLUNTARIO' ? <AreaVoluntario usuario={usuario} logout={logout} /> : <AreaOrganizacao usuario={usuario} logout={logout} />}</main><Footer />{usuario.perfil === 'VOLUNTARIO' && <BottomNav />}</div>
}
