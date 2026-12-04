import http from './http'

// Avisos internos do titular da sessão (issue #44). Cada conta só vê os próprios.
// A paginação usa o id do último aviso exibido: avisos novos não deslocam a lista.
export async function listarNotificacoes({ antesDe = null, porPagina = 20 } = {}, signal) {
  const params = { por_pagina: porPagina }
  if (antesDe != null) params.antes_de = antesDe
  const { data } = await http.get('/notificacoes/me', {
    params,
    signal,
  })
  return data
}

export async function marcarNotificacaoLida(id) {
  const { data } = await http.post(`/notificacoes/${id}/leitura`)
  return data
}

export async function marcarTodasLidas() {
  const { data } = await http.post('/notificacoes/me/leitura')
  return data
}

export const NOTIFICACOES_ALTERADAS = 'volunja:notificacoes-alteradas'

// Usado pelo sino do cabeçalho: só a contagem, sem trazer a lista.
export async function contarNaoLidas(signal) {
  const { data } = await http.get('/notificacoes/me', {
    params: { nao_lidas: true, por_pagina: 1 },
    signal,
  })
  return Number.isInteger(data?.total_nao_lidas) ? data.total_nao_lidas : 0
}
