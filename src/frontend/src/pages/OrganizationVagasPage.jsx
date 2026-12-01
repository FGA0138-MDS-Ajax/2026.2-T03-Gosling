import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import GerenciarVagaDialog from '../components/GerenciarVagaDialog'
import { useAuth } from '../hooks/useAuth'
import { listOrganizationVagas } from '../services/organizationService'
import { horarioSalvamento } from '../utils/rascunhoVaga'
import layout from './Vagas.module.css'
import styles from './OrganizationVagas.module.css'

const STATUS = {
  ABERTA: 'Aberta',
  ENCERRADA: 'Encerrada',
  SUSPENSA: 'Suspensa',
  RASCUNHO: 'Rascunho',
}

const dateFormatter = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })

function VagaResumo({ vaga, gerenciar }) {
  const status = vaga.status ?? vaga.estado_vaga
  const rascunho = status === 'RASCUNHO'
  const titulo = vaga.titulo?.trim() || 'Rascunho sem título'
  const local = vaga.local || [vaga.cidade, vaga.estado_uf].filter(Boolean).join(' / ')
  const data = rascunho ? vaga.atualizado_em : vaga.proximo_encontro
  const instante = data ? new Date(data) : null
  const dataFormatada =
    instante && !Number.isNaN(instante.getTime())
      ? (rascunho ? horarioSalvamento : dateFormatter).format(instante)
      : null

  return (
    <tr role="row" className={styles.vaga} aria-labelledby={`minha-vaga-${vaga.id}`}>
      <th role="rowheader" scope="row" className={styles.titulo}>
        {vaga.foto_capa && <img className={styles.thumb} src={vaga.foto_capa} alt="" />}
        {vaga.descricao && !rascunho ? (
          <details className={styles.detalhes}>
            <summary id={`minha-vaga-${vaga.id}`}>{titulo}</summary>
            <p className={styles.descricao}>{vaga.descricao}</p>
          </details>
        ) : <span id={`minha-vaga-${vaga.id}`}>{titulo}</span>}
        {local && <span className={styles.local}>{local}</span>}
      </th>
      <td role="cell" className={styles.situacao}>
        <span className={styles.status} data-status={status}>
          {STATUS[status] ?? status}
        </span>
      </td>
      <td role="cell" className={styles.data} data-ausente={!dataFormatada}>
        {dataFormatada && (
          <>
            <span className={styles.rotuloMobile}>{rascunho ? 'Salvo em ' : 'Próximo encontro '}</span>
            <time dateTime={data}>{dataFormatada}</time>
          </>
        )}
        {!dataFormatada && 'Indisponível'}
      </td>
      {rascunho ? (
        <td role="cell" className={styles.candidaturas}>
          <Link className={styles.editar} to={`/vagas?rascunho=${vaga.id}`}>
            Editar rascunho
          </Link>
        </td>
      ) : (
        <>
          <td role="cell" className={styles.preenchimento}>
            {vaga.capacidade_total != null && vaga.vagas_ocupadas != null ? <><progress value={vaga.vagas_ocupadas} max={vaga.capacidade_total} aria-label={`Preenchimento de ${titulo}`} /><span>{vaga.vagas_ocupadas}/{vaga.capacidade_total}</span><small>{vaga.vagas_restantes} restantes</small></> : 'Indisponível'}
          </td>
          <td role="cell" className={styles.candidaturas}>
            <span className={styles.contagem} data-disponivel={vaga.total_candidaturas != null}>
              {vaga.total_candidaturas ?? 'Indisponível'}
            </span>
            <span className={styles.rotuloMobile}>
              {vaga.total_candidaturas === 1 ? 'candidatura' : 'candidaturas'}
            </span>
          </td>
          <td role="cell" className={styles.acoes}>
            <Link to={`/organizacao/vagas/${vaga.id}/candidaturas`}>Candidatos</Link>
            <button type="button" onClick={() => gerenciar(vaga, false)} aria-label={`Editar ${titulo}`}>
              Editar
            </button>
            {status === 'ABERTA' && (
              <button type="button" onClick={() => gerenciar(vaga, true)} aria-label={`Encerrar ${titulo}`}>
                Encerrar
              </button>
            )}
          </td>
        </>
      )}
    </tr>
  )
}

export default function OrganizationVagasPage() {
  const { usuario } = useAuth()
  return <PainelVagas key={usuario.id} podePublicar={usuario.tipo === 'ONG'} />
}

export function PainelVagas({ podePublicar, embedded = false }) {
  const Container = embedded ? 'section' : 'main'
  const [estado, setEstado] = useState(null)
  const rascunhos = estado === 'RASCUNHO'
  const [pagina, setPagina] = useState(1)
  const [tentativa, setTentativa] = useState(0)
  const [resultado, setResultado] = useState(null)
  const [selecao, setSelecao] = useState(null)
  const [mensagem, setMensagem] = useState('')
  const carregando =
    resultado?.pagina !== pagina ||
    resultado?.tentativa !== tentativa ||
    resultado?.estado !== estado
  const erro = !carregando && resultado?.erro
  const dados = resultado?.dados

  useEffect(() => {
    const controller = new AbortController()
    listOrganizationVagas({ pagina, estado, signal: controller.signal })
      .then(dados => {
        if (controller.signal.aborted) return
        if (!Array.isArray(dados?.itens)) throw new Error('Resposta de listagem inválida')
        setResultado({ dados, pagina, tentativa, estado })
      })
      .catch(() => {
        if (!controller.signal.aborted) setResultado({ erro: true, pagina, tentativa, estado })
      })
    return () => controller.abort()
  }, [pagina, tentativa, estado])

  function selecionarEstado(proximo) {
    if (estado === proximo) return
    setEstado(proximo)
    setPagina(1)
    setMensagem('')
  }

  function gerenciar(vaga, encerrar) {
    setMensagem('')
    setSelecao({ vaga, encerrar })
  }

  function atualizouVaga() {
    setMensagem(selecao.encerrar ? 'Vaga encerrada.' : 'Alterações salvas.')
    setSelecao(null)
    setTentativa(atual => atual + 1)
  }

  return (
    <div className={embedded ? styles.embedded : styles.pagina}>
      {!embedded && <div className={styles.barra}>
        <header className={styles.cabecalho}>
          <Link className={layout.brand} to="/">
            VolunJá
          </Link>
          <nav aria-label="Navegação da organização">
            <Link to="/organizacao">Minha área</Link>
            <Link to="/organizacao/perfil">Perfil</Link>
          </nav>
        </header>
      </div>}
      <Container className={styles.painel} aria-labelledby="suas-vagas">
        <div className={styles.heading}>
          {embedded ? <h2 id="suas-vagas">Suas vagas</h2> : <h1 id="suas-vagas">Suas vagas</h1>}
          {podePublicar && !embedded && (
            <Link className={styles.publicar} to="/vagas" state={{ abrirPublicacao: true }}>
              Publicar vaga
            </Link>
          )}
        </div>
        <div className={styles.filtros} role="group" aria-label="Estado das vagas">
          <button type="button" aria-pressed={!rascunhos} onClick={() => selecionarEstado(null)}>
            Publicadas
          </button>
          <button
            type="button"
            aria-pressed={rascunhos}
            onClick={() => selecionarEstado('RASCUNHO')}
          >
            Rascunhos
          </button>
        </div>
        {mensagem && <p className={styles.feedback} role="status">{mensagem}</p>}
        {carregando ? (
          <p className={styles.feedback} role="status">
            Carregando suas vagas…
          </p>
        ) : erro ? (
          <div className={styles.feedback}>
            <p className={layout.error} role="alert">
              Não foi possível carregar suas vagas.
            </p>
            <button
              className={layout.secondaryButton}
              type="button"
              onClick={() => setTentativa(atual => atual + 1)}
            >
              Tentar novamente
            </button>
          </div>
        ) : dados.itens.length === 0 ? (
          <p className={styles.feedback}>
            {pagina > 1
              ? 'Nenhuma vaga nesta página.'
              : rascunhos
                ? 'Sua organização ainda não tem rascunhos.'
                : 'Sua organização ainda não tem vagas.'}
          </p>
        ) : (
          <table className={styles.tabela} data-rascunhos={rascunhos} role="table" aria-labelledby="suas-vagas">
            <thead role="rowgroup">
              <tr role="row">
                <th role="columnheader" scope="col">
                  Vaga
                </th>
                <th role="columnheader" scope="col">
                  Situação
                </th>
                <th role="columnheader" scope="col">
                  {rascunhos ? 'Último salvamento' : 'Próximo encontro'}
                </th>
                {!rascunhos && <th role="columnheader" scope="col">Preenchimento</th>}
                <th role="columnheader" scope="col">
                  {rascunhos ? 'Ações' : 'Candidaturas'}
                </th>
                {!rascunhos && <th role="columnheader" scope="col">Ações</th>}
              </tr>
            </thead>
            <tbody role="rowgroup">
              {dados.itens.map(vaga => (
                <VagaResumo key={vaga.id} vaga={vaga} gerenciar={gerenciar} />
              ))}
            </tbody>
          </table>
        )}
        {(pagina > 1 || dados?.total_paginas > 1) && (
          <nav
            className={`${layout.pagination} ${styles.paginacao}`}
            aria-label="Páginas das minhas vagas"
          >
            <button
              type="button"
              disabled={carregando || pagina === 1}
              onClick={() => setPagina(pagina - 1)}
            >
              Anterior
            </button>
            <span aria-live="polite">
              Página {pagina}
              {!carregando && dados?.total_paginas >= pagina ? ` de ${dados.total_paginas}` : ''}
            </span>
            <button
              type="button"
              disabled={carregando || erro || !(pagina < dados?.total_paginas)}
              onClick={() => setPagina(pagina + 1)}
            >
              Próxima
            </button>
          </nav>
        )}
      </Container>
      {selecao && (
        <GerenciarVagaDialog
          {...selecao}
          fechar={() => setSelecao(null)}
          concluido={atualizouVaga}
        />
      )}
    </div>
  )
}
