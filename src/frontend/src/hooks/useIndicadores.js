import { useEffect, useState } from 'react'
import { consultarIndicadores } from '../services/indicadoresService'
import { periodoIndicadores } from '../utils/indicadores'
import { useAuth } from './useAuth'

export function useIndicadores({ perfil = null, organizacaoId = null, periodo = 'tudo' } = {}) {
  const { usuario } = useAuth()
  const [revisao, setRevisao] = useState(0)
  const [resultado, setResultado] = useState({ chave: null, dados: null })
  const params = JSON.stringify(periodoIndicadores(periodo))
  const chave = JSON.stringify([perfil ? usuario?.id : null, perfil, organizacaoId, params, revisao])
  useEffect(() => {
    const controller = new AbortController()
    consultarIndicadores({ perfil, organizacaoId, params: JSON.parse(params), signal: controller.signal })
      .then(dados => { if (!controller.signal.aborted) setResultado({ chave, dados, erro: '' }) })
      .catch(() => { if (!controller.signal.aborted) setResultado({ chave, dados: null, erro: 'Não foi possível carregar os indicadores.' }) })
    return () => controller.abort()
  }, [perfil, organizacaoId, params, chave])
  return { dados: resultado.chave === chave ? resultado.dados : null, carregando: resultado.chave !== chave,
    erro: resultado.chave === chave ? resultado.erro : '', recarregar: () => setRevisao(n => n+1) }
}
