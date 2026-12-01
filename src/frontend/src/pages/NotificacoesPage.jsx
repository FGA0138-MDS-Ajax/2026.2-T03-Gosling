import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BottomNav, Header } from '../components/ui/Layout'
import { useAuth } from '../hooks/useAuth'
import {
  listarNotificacoes,
  marcarNotificacaoLida,
  marcarTodasLidas,
  NOTIFICACOES_ALTERADAS,
} from '../services/notificacoesService'
import s from './Notificacoes.module.css'

const POR_PAGINA = 20
const formatoData = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  dateStyle: 'short',
  timeStyle: 'short',
})

function quando(valor) {
  const data = new Date(valor)
  return Number.isNaN(data.getTime()) ? '' : formatoData.format(data)
}

function contagem(naoLidas) {
  if (naoLidas === 0) return 'Nenhum aviso pendente.'
  return naoLidas === 1 ? '1 aviso não lido.' : `${naoLidas} avisos não lidos.`
}

// Mantém o sino do cabeçalho com a mesma contagem exibida na página.
function avisarSino(naoLidas) {
  window.dispatchEvent(new CustomEvent(NOTIFICACOES_ALTERADAS, { detail: { naoLidas } }))
}

// Abrir o aviso conta como leitura. A navegação não espera a API; quando a
// marcação termina (ou falha), o sino da próxima tela consulta a contagem real.
function abrirAviso(aviso, naoLidas) {
  if (aviso.lida) return
  avisarSino(Math.max(0, naoLidas - 1))
  marcarNotificacaoLida(aviso.id)
    .catch(() => {})
    .finally(() => window.dispatchEvent(new CustomEvent(NOTIFICACOES_ALTERADAS)))
}

function Aviso({ aviso, marcar, ocupado, naoLidas }) {
  // Só caminhos internos viram link: o aviso nunca leva para fora do sistema.
  const destino = aviso.link?.startsWith('/') && !aviso.link.startsWith('//') ? aviso.link : null
  return (
    <li className={s.item} data-lida={aviso.lida} aria-labelledby={`aviso-${aviso.id}`}>
      <h2 id={`aviso-${aviso.id}`}>
        {aviso.titulo}
        {!aviso.lida && <span className={s.selo}>Não lido</span>}
      </h2>
      <p>{aviso.mensagem}</p>
      <div className={s.rodape}>
        <time dateTime={aviso.criado_em}>{quando(aviso.criado_em)}</time>
        <div className={s.acoes}>
          {destino && <Link to={destino} onClick={() => abrirAviso(aviso, naoLidas)}>Abrir</Link>}
          {!aviso.lida && (
            <button type="button" className={s.botao} disabled={ocupado} onClick={() => marcar(aviso.id)}>
              Marcar como lido
            </button>
          )}
        </div>
      </div>
    </li>
  )
}

// Avisos internos do titular da sessão (RF16, issue #44).
export default function NotificacoesPage() {
  const { usuario } = useAuth()
  const [estado, setEstado] = useState({ carregando: true, erro: '', itens: [], temMais: false, naoLidas: 0 })
  // null carrega os mais recentes; um id carrega os avisos anteriores a ele.
  const [cursor, setCursor] = useState(null)
  const [versao, setVersao] = useState(0)
  const [ocupado, setOcupado] = useState(false)
  const [falhaAcao, setFalhaAcao] = useState('')

  useEffect(() => {
    const controle = new AbortController()
    listarNotificacoes({ antesDe: cursor, porPagina: POR_PAGINA }, controle.signal)
      .then((dados) => {
        if (controle.signal.aborted) return
        setEstado((atual) => {
          const exibidos = new Set(atual.itens.map((item) => item.id))
          const novos = dados.itens.filter((item) => !exibidos.has(item.id))
          return {
            carregando: false,
            erro: '',
            itens: cursor == null ? dados.itens : [...atual.itens, ...novos],
            temMais: dados.tem_mais,
            naoLidas: dados.total_nao_lidas,
          }
        })
      })
      .catch(() => {
        if (!controle.signal.aborted) {
          setEstado((atual) => ({ ...atual, carregando: false, erro: 'Não foi possível carregar seus avisos.' }))
        }
      })
    return () => controle.abort()
  }, [cursor, versao])

  function recarregar() {
    setEstado((atual) => ({ ...atual, carregando: true, erro: '' }))
    setCursor(null)
    setVersao((valor) => valor + 1)
  }

  function carregarMais() {
    setEstado((atual) => ({ ...atual, carregando: true }))
    setCursor(estado.itens.at(-1)?.id ?? null)
  }

  async function marcar(id) {
    setOcupado(true)
    setFalhaAcao('')
    try {
      const atualizado = await marcarNotificacaoLida(id)
      setEstado((atual) => ({
        ...atual,
        itens: atual.itens.map((item) => (item.id === id ? atualizado : item)),
        naoLidas: Math.max(0, atual.naoLidas - 1),
      }))
    } catch {
      setFalhaAcao('Não foi possível marcar o aviso como lido. Tente novamente.')
    } finally {
      setOcupado(false)
    }
  }

  async function marcarTodos() {
    setOcupado(true)
    setFalhaAcao('')
    try {
      await marcarTodasLidas()
      const agora = new Date().toISOString()
      setEstado((atual) => ({
        ...atual,
        itens: atual.itens.map((item) => (item.lida ? item : { ...item, lida: true, lida_em: agora })),
        naoLidas: 0,
      }))
    } catch {
      setFalhaAcao('Não foi possível marcar os avisos como lidos. Tente novamente.')
    } finally {
      setOcupado(false)
    }
  }

  const { carregando, erro, itens, temMais, naoLidas } = estado

  useEffect(() => {
    if (!carregando && !erro) avisarSino(naoLidas)
  }, [carregando, erro, naoLidas])
  const primeiraCarga = carregando && itens.length === 0

  return (
    <div className={s.page}>
      <Header />
      <main className={s.main} aria-busy={carregando}>
        <div className={s.head}>
          <div>
            <h1>Notificações</h1>
            {!primeiraCarga && !erro && <p role="status">{contagem(naoLidas)}</p>}
          </div>
          {naoLidas > 0 && (
            <button type="button" className={s.botao} disabled={ocupado} onClick={marcarTodos}>
              Marcar todos como lidos
            </button>
          )}
        </div>
        {falhaAcao && <p role="alert" className={s.erro}>{falhaAcao}</p>}
        {primeiraCarga && <p className={s.estado} role="status">Carregando seus avisos…</p>}
        {erro && (
          <div className={s.estado}>
            <p role="alert" className={s.erro}>{erro}</p>
            <button type="button" className={s.botao} onClick={recarregar}>Tentar novamente</button>
          </div>
        )}
        {!carregando && !erro && itens.length === 0 && (
          <p className={s.estado}>Você ainda não recebeu avisos.</p>
        )}
        {itens.length > 0 && (
          <ul className={s.lista}>
            {itens.map((aviso) => <Aviso key={aviso.id} aviso={aviso} marcar={marcar} ocupado={ocupado} naoLidas={naoLidas} />)}
          </ul>
        )}
        {!erro && temMais && itens.length > 0 && (
          <button type="button" className={s.botao} disabled={carregando} onClick={carregarMais}>
            {carregando ? 'Carregando…' : 'Carregar mais'}
          </button>
        )}
      </main>
      {usuario?.perfil === 'VOLUNTARIO' && <BottomNav />}
    </div>
  )
}
