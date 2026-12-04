import { useCallback, useEffect, useRef, useState } from 'react'
import { listarVagas } from '../services/vagasService'

export function useVagas(pagina, { porPagina = 20, causa = '', causaId = '', modalidade = '', periodo = '', acumular = false, ...avancados } = {}) {
  const [resultado, setResultado] = useState({
    itens: [], total: 0, pagina: 1, por_pagina: 20, chave: null, erro: '',
  })
  const [revisao, setRevisao] = useState(0)
  const base = JSON.stringify({ porPagina, causa, causaId, modalidade, periodo, ...avancados })
  const consulta = `${pagina}:${acumular}:${base}`
  const chave = `${consulta}:${revisao}`
  const cache = useRef({ chave: null, paginas: new Map() })

  useEffect(() => {
    const controller = new AbortController()
    let ativo = true
    const chaveCache = `${base}:${revisao}`
    if (cache.current.chave !== chaveCache) cache.current = { chave: chaveCache, paginas: new Map() }
    async function consultar() {
      const paginas = []
      let ultimo
      for (let numero = acumular ? 1 : pagina; numero <= pagina; numero += 1) {
        ultimo = cache.current.paginas.get(numero) ?? await listarVagas({
          ...JSON.parse(base), pagina: numero, signal: controller.signal,
        })
        if (!ativo) return ultimo
        cache.current.paginas.set(numero, ultimo)
        paginas.push(...ultimo.itens)
        if (numero * ultimo.por_pagina >= ultimo.total) break
      }
      return { ...ultimo, itens: [...new Map(paginas.map(vaga => [vaga.id, vaga])).values()] }
    }
    consultar()
      .then((data) => {
        if (ativo) setResultado({ ...data, chave: `${consulta}:${revisao}`, erro: '' })
      })
      .catch((failure) => {
        const detail = failure.response?.data?.detail
        if (ativo) setResultado({
          itens: [], total: 0, pagina, por_pagina: porPagina, chave: `${consulta}:${revisao}`,
          erro: typeof detail === 'string' ? detail
            : Array.isArray(detail) ? detail.map(item => item.msg).join(' ')
              : 'Não foi possível carregar as vagas. Tente novamente.',
        })
      })
    return () => { ativo = false; controller.abort() }
  }, [pagina, porPagina, acumular, base, consulta, revisao])

  const recarregar = useCallback(() => setRevisao((atual) => atual + 1), [setRevisao])
  return {
    ...resultado,
    carregando: resultado.chave !== chave,
    erro: resultado.chave === chave ? resultado.erro : '',
    recarregar,
  }
}
