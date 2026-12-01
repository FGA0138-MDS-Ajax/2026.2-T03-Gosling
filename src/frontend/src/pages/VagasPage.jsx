import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import PublicacaoVagaDialog from '../components/PublicacaoVagaDialog'
import CatalogFilters from '../components/CatalogFilters'
import VagaCard from '../components/VagaCard'
import { BottomNav, Footer, Header } from '../components/ui/Layout'
import { useAuth } from '../hooks/useAuth'
import { useVagas } from '../hooks/useVagas'
import { causaPorNome, useCausas } from '../hooks/useCausas'
import { MODALIDADES, PERIODOS as PERIODOS_BUSCA } from '../utils/vagaLabels'
import { initials } from '../utils/initials'
import explorar from './Explore.module.css'
import styles from './Vagas.module.css'

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', weekday: 'long', day: 'numeric', month: 'long',
})
const camposAvancados = ['q', 'local', 'carga_min', 'carga_max', 'data_inicio',
  'data_fim', 'latitude', 'longitude', 'raio_km']
const rotulos = { q: 'Busca', local: 'Local', carga_min: 'A partir de',
  carga_max: 'Até', data_inicio: 'Desde', data_fim: 'Até a data', raio_km: 'Raio',
  fim_de_semana: 'Fim de semana', agenda_livre: 'Sem conflito com a agenda',
  usar_preferencias: 'Meus dias e turnos' }

export default function VagasPage() {
  const { usuario, loading, restoreError } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const idRascunho = params.get('rascunho')
  const rascunho = /^[1-9][0-9]*$/.test(idRascunho ?? '') ? idRascunho : null
  const catalogo = useCausas()
  const causaLegada = (params.get('causa') || '').trim().slice(0, 100)
  const legado = causaPorNome(catalogo.itens, causaLegada)
  const ids = [...new Set(params.getAll('causa_ids').length
    ? params.getAll('causa_ids')
    : [params.get('causa_id') || String(legado?.id || '')].filter(Boolean))]
  const numeroPagina = Number(params.get('pagina'))
  const pagina = Number.isInteger(numeroPagina) && numeroPagina > 0 ? Math.min(10000, numeroPagina) : 1
  const filtros = {
    causa: ids.length ? '' : causaLegada,
    causaId: ids.length === 1 ? ids[0] : '',
    ...(ids.length > 1 ? { causa_ids: ids } : {}),
    modalidade: MODALIDADES[params.get('modalidade')] ? params.get('modalidade') : '',
    periodo: PERIODOS_BUSCA[params.get('periodo')] ? params.get('periodo') : '',
    ...Object.fromEntries(camposAvancados.map(campo => [campo, params.get(campo) || ''])),
    fim_de_semana: params.get('fim_de_semana') === 'true',
    agenda_livre: params.get('agenda_livre') === 'true',
    usar_preferencias: params.get('usar_preferencias') === 'true',
    ordem: ['recentes', 'proximas', 'data'].includes(params.get('ordem')) ? params.get('ordem') : 'recentes',
  }
  const filtrando = Object.entries(filtros).some(([key, value]) =>
    !['ordem', 'latitude', 'longitude'].includes(key) && Boolean(value))
  const { itens: vagas, total, por_pagina: porPagina, contagens, carregando,
    erro: erroCarregamento, recarregar } = useVagas(pagina, { ...filtros, acumular: true })
  const [formularioAberto, setFormularioAberto] = useState(false)
  const [mensagem, setMensagem] = useState('')
  const [filtrosAbertos, setFiltrosAbertos] = useState(false)
  const [hoje] = useState(() => dateFormatter.format(new Date()))
  const botaoPublicar = useRef(null)
  const sessaoValidada = !loading && !restoreError
  const podePublicar = sessaoValidada && usuario?.perfil === 'ORGANIZACAO' && usuario?.tipo === 'ONG'

  function setPagina(valor) {
    const nova = typeof valor === 'function' ? valor(pagina) : valor
    const proximos = new URLSearchParams(params)
    if (nova <= 1) proximos.delete('pagina')
    else proximos.set('pagina', String(nova))
    setParams(proximos)
  }
  function filtrar(nome, valor) {
    const proximos = new URLSearchParams(params)
    proximos.delete('pagina')
    if (nome === 'causa_id') {
      const novosIds = !valor ? [] : ids.includes(valor) ? ids.filter(id => id !== valor) : [...ids, valor]
      for (const campo of ['causa', 'causa_id', 'causa_ids']) proximos.delete(campo)
      if (novosIds.length === 1) proximos.set('causa_id', novosIds[0])
      else novosIds.forEach(id => proximos.append('causa_ids', id))
    } else if (!valor || (['modalidade', 'periodo'].includes(nome) && proximos.get(nome) === valor)) {
      proximos.delete(nome)
    } else proximos.set(nome, String(valor))
    setParams(proximos, { replace: true })
  }
  function localizar(latitude, longitude) {
    const proximos = new URLSearchParams(params)
    proximos.set('latitude', String(latitude)); proximos.set('longitude', String(longitude))
    proximos.delete('pagina')
    setParams(proximos, { replace: true })
  }
  function limparFiltros() { setParams(new URLSearchParams(), { replace: true }) }
  function fecharFormulario() {
    setFormularioAberto(false)
    if (rascunho || location.state?.abrirPublicacao) {
      const busca = new URLSearchParams(params); busca.delete('rascunho')
      navigate({ pathname: location.pathname, search: busca.toString() }, { replace: true, state: null })
    }
    botaoPublicar.current?.focus()
  }
  function abrirRascunho(id) {
    const busca = new URLSearchParams(params); busca.set('rascunho', String(id))
    setFormularioAberto(false)
    navigate({ pathname: location.pathname, search: busca.toString() }, { replace: true, state: null })
  }
  function vagaPublicada() {
    setPagina(1); recarregar(); setMensagem('Vaga publicada. As datas e os horários foram salvos.')
  }
  const ambiente = catalogo.itens.find(causa => causa.codigo === 'meio-ambiente')
  const destaque = !filtrando && vagas.find(vaga => vaga.fotos?.length)
  const chips = [
    ...ids.map(id => ({ key: 'causa-' + id, label: catalogo.itens.find(c => String(c.id) === id)?.nome || 'Causa selecionada', remove: () => filtrar('causa_id', id) })),
    ...(filtros.causa ? [{ key: 'causa', label: filtros.causa, remove: () => filtrar('causa_id', '') }] : []),
    ...['modalidade', 'periodo'].filter(key => filtros[key]).map(key => ({
      key, label: (key === 'modalidade' ? MODALIDADES : PERIODOS_BUSCA)[filtros[key]],
      remove: () => filtrar(key, ''),
    })),
    ...Object.keys(rotulos).filter(key => filtros[key]).map(key => ({
      key, label: typeof filtros[key] === 'boolean' ? rotulos[key] : rotulos[key] + ': ' + filtros[key],
      remove: () => filtrar(key, ''),
    })),
  ]

  return <div className={explorar.page}>
    <a className={styles.skipLink} href="#conteudo-vagas">Ir para as vagas</a>
    <Header />
    <main id="conteudo-vagas">
      <section className={explorar.intro} aria-labelledby="titulo-vagas">
        <div className={explorar.introInner}>
          <div><p className={explorar.mobileDate}>{hoje}</p>
            <h1 id="titulo-vagas" aria-label="Explorar vagas"><span className={explorar.desktopOnly}>Explorar vagas</span><span className={explorar.mobileOnly}>Explorar</span></h1>
            <p className={explorar.desktopOnly}>{carregando ? 'Carregando as vagas abertas…' : total + (total === 1 ? ' vaga aberta' : ' vagas abertas') + ' para você conhecer'}</p>
          </div>
          <Link className={explorar.mobileAvatar} aria-label={usuario ? 'Minha conta' : 'Entrar na minha conta'} to={usuario ? (usuario.perfil === 'VOLUNTARIO' ? '/voluntario/perfil' : '/organizacao') : '/login'}>{usuario ? initials(usuario.nome) : 'Entrar'}</Link>
          {podePublicar && <button ref={botaoPublicar} className={explorar.publish} type="button" onClick={() => setFormularioAberto(true)}>Publicar vaga</button>}
        </div>
        <form className={explorar.searchBar} role="search" aria-label="Buscar no catálogo" onSubmit={event => { event.preventDefault(); filtrar('q', new FormData(event.currentTarget).get('q').trim()) }}>
          <label><img className={explorar.desktopOnly} src="/design/busca-search.svg" alt="" /><img className={explorar.mobileOnly} src="/design/busca-mobile-search.svg" alt="" />
            <span className={explorar.srOnly}>Buscar por atividade, causa ou organização</span>
            <input key={filtros.q} type="search" name="q" maxLength={200} defaultValue={filtros.q} placeholder="Buscar por atividade, causa ou organização" />
          </label>
          <button className={explorar.searchButton} type="submit">Buscar</button>
          <button className={explorar.mobileFilters} type="button" aria-label="Abrir filtros" aria-expanded={filtrosAbertos} aria-controls="filtros-catalogo" onClick={() => setFiltrosAbertos(!filtrosAbertos)}><img src="/design/busca-mobile-filters.svg" alt="" /></button>
        </form>
        <div className={explorar.quickFilters} aria-label="Filtros rápidos">
          <button type="button" disabled={usuario?.perfil !== 'VOLUNTARIO'} aria-pressed={filtros.usar_preferencias} onClick={() => filtrar('usar_preferencias', !filtros.usar_preferencias)}>Para você</button>
          <button type="button" aria-pressed={filtros.fim_de_semana} onClick={() => filtrar('fim_de_semana', !filtros.fim_de_semana)}>Fim de semana</button>
          {ambiente && <button type="button" aria-pressed={ids.includes(String(ambiente.id))} onClick={() => filtrar('causa_id', String(ambiente.id))}>Meio ambiente</button>}
          <button type="button" aria-pressed={filtros.modalidade === 'REMOTO'} onClick={() => filtrar('modalidade', 'REMOTO')}>Remoto</button>
        </div>
        {loading && <p className={explorar.session} role="status">Validando sessão…</p>}
        {restoreError && <p className={explorar.session} role="status"><Link to="/login" state={{ from: '/vagas' }}>Valide sua sessão</Link> para publicar ou se candidatar.</p>}
      </section>
      <p className={explorar.feedback} role="status">{mensagem}</p>
      <div className={explorar.layout}>
        <CatalogFilters catalogo={catalogo} ids={ids} filtros={filtros} contagens={contagens} onFilter={filtrar} onLocation={localizar} limpar={limparFiltros} usuario={usuario} open={filtrosAbertos} />
        <section className={explorar.results} aria-labelledby="vagas-publicadas">
          <div className={explorar.resultsTop}>
            {chips.length > 0 && <ul className={explorar.active} aria-label="Filtros ativos">{chips.map(chip => <li key={chip.key}><button type="button" onClick={chip.remove}>{chip.label}<span aria-hidden="true">×</span><span className={explorar.srOnly}>remover filtro</span></button></li>)}</ul>}
            <label className={explorar.sort}><img src="/design/busca-sort.svg" alt="" /><span className={explorar.srOnly}>Ordenar vagas</span><select value={filtros.ordem} onChange={e => filtrar('ordem', e.target.value)}>
              <option value="recentes">Mais recentes</option><option value="data">Próximos encontros</option>
              <option value="proximas" disabled={!filtros.latitude || !filtros.longitude}>Mais próximas</option>
            </select></label>
          </div>
          <div className={explorar.sectionHeading}><h2 id="vagas-publicadas">{filtrando ? 'Resultado da busca' : 'Vagas publicadas'}</h2><span>{total} {total === 1 ? 'oportunidade' : 'oportunidades'}</span></div>
          {carregando ? <p className={explorar.state} role="status">Carregando vagas…</p>
            : erroCarregamento ? <div className={explorar.state}><p role="alert">{erroCarregamento}</p><button className={explorar.retry} type="button" onClick={recarregar}>Tentar novamente</button></div>
              : vagas.length === 0 ? <div className={explorar.state}><p>{filtrando ? 'Nenhuma vaga aberta com esses filtros.' : 'Ainda não há vagas publicadas.'}</p>{filtrando && <button className={explorar.retry} type="button" onClick={limparFiltros}>Limpar filtros</button>}</div>
                : <>{destaque && <section className={explorar.mobileFeature} aria-label="Em destaque"><h2>Em destaque</h2><VagaCard vaga={destaque} destaque /></section>}
                  <ul className={explorar.grid}>{vagas.map(vaga => <li key={vaga.id}><VagaCard vaga={vaga} compacto /></li>)}</ul></>}
          {!carregando && !erroCarregamento && total > porPagina && <nav className={explorar.pagination} aria-label="Páginas de vagas">
            <button type="button" disabled={pagina === 1} onClick={() => setPagina(pagina - 1)}>Anterior</button>
            <span>Página {pagina} de {Math.ceil(total / porPagina)}</span>
            <button type="button" disabled={pagina * porPagina >= total} onClick={() => setPagina(pagina + 1)}>Próxima</button>
          </nav>}
          {!carregando && !erroCarregamento && vagas.length < total && <div className={explorar.loadMore}><button type="button" onClick={() => setPagina(pagina + 1)}>Carregar mais vagas</button></div>}
        </section>
      </div>
    </main>
    <Footer />
    {usuario?.perfil === 'VOLUNTARIO' && <BottomNav />}
    {podePublicar && (rascunho || formularioAberto || location.state?.abrirPublicacao) && <PublicacaoVagaDialog key={rascunho ?? 'novo'} catalogo={catalogo} id={rascunho} onClose={fecharFormulario} onPublicada={vagaPublicada} onSalvo={abrirRascunho} />}
  </div>
}
