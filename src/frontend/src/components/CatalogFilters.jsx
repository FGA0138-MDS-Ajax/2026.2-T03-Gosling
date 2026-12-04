import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MODALIDADES, PERIODOS } from '../utils/vagaLabels'
import s from '../pages/Explore.module.css'


export default function CatalogFilters({ catalogo, ids, filtros, contagens, onFilter, onLocation, limpar, usuario, open }) {
  const [localizando, setLocalizando] = useState(false)
  const [aviso, setAviso] = useState('')
  const temCoordenadas = filtros.latitude !== '' && filtros.longitude !== ''
  function localizar() {
    if (!navigator.geolocation) { setAviso('Informe sua cidade ou bairro para buscar pelo local.'); return }
    setLocalizando(true)
    setAviso('')
    navigator.geolocation.getCurrentPosition(position => {
      setLocalizando(false)
      onLocation(Number(position.coords.latitude.toFixed(3)), Number(position.coords.longitude.toFixed(3)))
      setAviso('Localização atualizada. Você pode filtrar por distância.')
    }, () => {
      setLocalizando(false)
      setAviso('Não foi possível obter sua localização. Informe uma cidade ou bairro.')
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 })
  }
  return <aside id="filtros-catalogo" className={[s.filters, open ? s.filtersOpen : ''].join(' ')} aria-label="Filtros">
    <div className={s.filtersHead}><h2><img src="/design/busca-filters.svg" alt="" />Filtros</h2><button type="button" onClick={limpar}>Limpar</button></div>
    <fieldset><legend>Causa</legend>
      {catalogo.carregando && <p role="status">Carregando causas…</p>}
      {catalogo.erro && <div><p role="alert">{catalogo.erro}</p><button className={s.retry} type="button" onClick={catalogo.recarregar}>Tentar carregar causas novamente</button></div>}
      <div className={s.causeOptions}>{catalogo.itens.map(causa => <button key={causa.id} type="button"
        aria-label={causa.nome + (!causa.ativo ? ' (anterior)' : '')}
        aria-pressed={ids.includes(String(causa.id))} onClick={() => onFilter('causa_id', String(causa.id))}>
        <span className={s.check} aria-hidden="true">{ids.includes(String(causa.id)) && <img src="/design/busca-checkbox.svg" alt="" />}</span>
        <span>{causa.nome}{!causa.ativo && ' (anterior)'}</span>
        <small aria-hidden="true">{contagens?.causas ? (contagens.causas[causa.id] ?? 0) : '—'}</small>
      </button>)}</div>
    </fieldset>
    <fieldset><legend>Modalidade</legend><div className={s.segmented}>
      {Object.entries(MODALIDADES).map(([value, label]) => <button key={value} type="button" aria-pressed={filtros.modalidade === value} onClick={() => onFilter('modalidade', value)}>{label}</button>)}
    </div></fieldset>
    <fieldset><legend>Período</legend><div className={s.options}>
      {Object.entries(PERIODOS).map(([value, label]) => <button key={value} type="button" aria-pressed={filtros.periodo === value} onClick={() => onFilter('periodo', value)}>{label}</button>)}
    </div></fieldset>
    <fieldset><legend>Carga horária por encontro</legend><div className={s.twoFields}>
      <label>De (horas)<input type="number" min="0.01" max="99999.99" step="0.01" value={filtros.carga_min} onChange={e => onFilter('carga_min', e.target.value)} /></label>
      <label>Até (horas)<input type="number" min="0.01" max="99999.99" step="0.01" value={filtros.carga_max} onChange={e => onFilter('carga_max', e.target.value)} /></label>
    </div></fieldset>
    <fieldset><legend>Local</legend>
      <label className={s.locationInput}><img src="/design/busca-location.svg" alt="" /><span className={s.srOnly}>Cidade ou bairro</span>
        <input value={filtros.local} maxLength={150} placeholder="Cidade, bairro ou região" onChange={e => onFilter('local', e.target.value)} /></label>
      <button className={s.locationButton} type="button" disabled={localizando} onClick={localizar}>{localizando ? 'Obtendo localização…' : 'Usar minha localização'}</button>
      {aviso && <p className={s.hint} role="status">{aviso}</p>}
      <div className={s.options} aria-label="Raio de distância">{[[5, 'Até 5 km'], [15, 'Até 15 km'], ['', 'Sem limite de distância']].map(([value, label]) =>
        <button key={value} type="button" disabled={value !== '' && !temCoordenadas} aria-pressed={String(filtros.raio_km) === String(value)} onClick={() => onFilter('raio_km', String(value))}>{label}</button>)}</div>
      {!temCoordenadas && <p className={s.hint}>Use sua localização para filtrar por distância.</p>}
    </fieldset>
    <fieldset><legend>Datas dos encontros</legend><div className={s.twoFields}>
      <label>A partir de<input type="date" value={filtros.data_inicio} onChange={e => onFilter('data_inicio', e.target.value)} /></label>
      <label>Até a data<input type="date" value={filtros.data_fim} onChange={e => onFilter('data_fim', e.target.value)} /></label>
    </div><label className={s.toggle}><input type="checkbox" checked={filtros.fim_de_semana} onChange={e => onFilter('fim_de_semana', e.target.checked)} />Fim de semana</label></fieldset>
    <fieldset><legend>Minha disponibilidade</legend>
      <label className={s.toggle}><input type="checkbox" checked={filtros.agenda_livre} disabled={usuario?.perfil !== 'VOLUNTARIO'} onChange={e => onFilter('agenda_livre', e.target.checked)} />Só vagas que cabem na minha agenda</label>
      <p className={s.hint}>Sem sobreposição com candidaturas pendentes ou aceitas.</p>
      <label className={s.toggle}><input type="checkbox" checked={filtros.usar_preferencias} disabled={usuario?.perfil !== 'VOLUNTARIO'} onChange={e => onFilter('usar_preferencias', e.target.checked)} />Usar meus dias e turnos preferidos</label>
      <p className={s.hint}>{usuario?.perfil === 'VOLUNTARIO' ? 'Seus horários preferidos são definidos no perfil e não reservam compromissos.' : <Link to="/login" state={{ from: '/vagas' }}>Entre como voluntário para usar esses filtros.</Link>}</p>
    </fieldset>
  </aside>
}
