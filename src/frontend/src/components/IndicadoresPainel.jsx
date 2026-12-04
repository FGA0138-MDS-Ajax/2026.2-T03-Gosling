import { Link } from 'react-router-dom'
import { diaEmBrasilia } from '../utils/calendario'
import { formatarIndicador } from '../utils/indicadores'
import { resumoEncontro } from '../utils/ocorrencias'
import s from '../pages/Area.module.css'

export function PeriodoPainel({ value, onChange }) {
  return <div className={s.periodo} role="group" aria-label="Período dos indicadores">{[['7dias', '7 dias'], ['30dias', '30 dias'], ['ano', 'Ano'], ['tudo', 'Todo o período']].map(([valor, rotulo]) => <button type="button" key={valor} aria-pressed={value === valor} onClick={() => onChange(valor)}>{rotulo}</button>)}</div>
}
export function ResumoCandidaturas({ dados }) {
  const estados = dados?.candidaturas_por_situacao
  return <section className={s.card} aria-labelledby="resumo-candidaturas"><div className={s.sectionHead}><h2 id="resumo-candidaturas">Candidaturas</h2><Link className={s.link} to="/voluntario/candidaturas">Ver todas</Link></div>
    <dl className={s.resumoEstados}>{[['PENDENTE', 'Pendentes'], ['ACEITA', 'Aceitas'], ['encerradas', 'Encerradas']].map(([id, label]) => <div key={id} data-situacao={id}><dt>{label}</dt><dd>{estados ? id === 'encerradas' ? (estados.RECUSADA ?? 0) + (estados.CANCELADA ?? 0) : estados[id] ?? 0 : 'Indisponível'}</dd></div>)}</dl>
  </section>
}
export function ImpactoVoluntario({ dados }) {
  const meses = Object.entries(dados?.horas_por_mes ?? {}).slice(-6)
  const maximo = Math.max(1, ...meses.map(([, h]) => Number(h)))
  return <section className={s.card} aria-labelledby="titulo-impacto"><div className={s.sectionHead}><h2 id="titulo-impacto">Seu impacto</h2><Link className={s.link} to="/voluntario/horas">Histórico</Link></div>
    <p className={s.bigNumber}>{formatarIndicador(dados?.horas_validadas)} h</p><p className={s.muted}>de participação validada pela organização</p>
    <p className={s.muted}>{formatarIndicador(dados?.atividades_validadas)} {dados?.atividades_validadas === 1 ? 'atividade' : 'atividades'} · {formatarIndicador(dados?.organizacoes_com_participacao)} {dados?.organizacoes_com_participacao === 1 ? 'organização' : 'organizações'}</p>
    {meses.length > 0 && <dl className={s.barrasMes} aria-label="Horas validadas por mês">{meses.map(([mes, horas]) => <div key={mes}><span aria-hidden="true" style={{ height: `${Number(horas) / maximo * 64}px` }} /><dt>{mes.split('-').reverse().join('/')}</dt><dd>{formatarIndicador(horas)} h</dd></div>)}</dl>}
  </section>
}
export function ProximosEncontros({ dados, institucional = false }) {
  return <section className={s.card} aria-labelledby="proximos-encontros"><div className={s.sectionHead}><h2 id="proximos-encontros">Próximos encontros</h2><Link className={s.link} to={institucional ? '/organizacao/vagas' : '/voluntario/agenda'}>{institucional ? 'Ver vagas' : 'Agenda'}</Link></div>
    {!dados ? <p className={s.muted}>Agenda indisponível.</p> : dados.proximos_encontros?.length ? <ul className={s.listaEncontros}>{dados.proximos_encontros.map(item => <li key={item.id}><Link to={institucional ? `/organizacao/vagas/${item.vaga_id}/candidaturas` : '/voluntario/agenda'} state={institucional ? undefined : { data: diaEmBrasilia(item.inicio) }}><strong>{item.titulo}</strong></Link><span>{resumoEncontro(item)}</span><small>{institucional ? `${item.aceitos} aceitos · ${item.pendentes} pendentes` : item.aceitos ? 'Candidatura aceita' : 'Aguardando resposta'}</small></li>)}</ul> : <p className={s.muted}>Nenhum encontro pendente ou aceito por enquanto.</p>}
  </section>
}
