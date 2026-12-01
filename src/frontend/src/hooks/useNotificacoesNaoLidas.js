import { useEffect, useState } from 'react'
import { contarNaoLidas, NOTIFICACOES_ALTERADAS } from '../services/notificacoesService'

const INTERVALO = 60_000

// Conta os avisos não lidos do titular. Atualiza ao voltar para a aba, a cada
// minuto com a aba visível e quando a página de notificações muda a leitura.
export function useNotificacoesNaoLidas(ativo) {
  const [naoLidas, setNaoLidas] = useState(0)

  useEffect(() => {
    if (!ativo) return undefined
    let controle = null
    const consultar = () => {
      if (document.visibilityState === 'hidden') return
      controle?.abort()
      controle = new AbortController()
      const atual = controle
      contarNaoLidas(atual.signal)
        .then((total) => { if (!atual.signal.aborted) setNaoLidas(total) })
        .catch(() => {})
    }
    const aoMudar = (evento) => {
      if (Number.isInteger(evento.detail?.naoLidas)) {
        // A contagem informada é a mais recente: uma consulta ainda pendente
        // traria o valor de antes da leitura e não pode sobrescrevê-la.
        controle?.abort()
        setNaoLidas(evento.detail.naoLidas)
      } else consultar()
    }
    consultar()
    const relogio = setInterval(consultar, INTERVALO)
    window.addEventListener('focus', consultar)
    document.addEventListener('visibilitychange', consultar)
    window.addEventListener(NOTIFICACOES_ALTERADAS, aoMudar)
    return () => {
      controle?.abort()
      clearInterval(relogio)
      window.removeEventListener('focus', consultar)
      document.removeEventListener('visibilitychange', consultar)
      window.removeEventListener(NOTIFICACOES_ALTERADAS, aoMudar)
    }
  }, [ativo])

  return ativo ? naoLidas : 0
}
