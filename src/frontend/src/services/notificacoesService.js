import http from './http'

// Avisos internos do titular da sessão (issue #44). Cada conta só vê os próprios.
export async function listarNotificacoes({ pagina = 1, porPagina = 20 } = {}, signal) {
  const { data } = await http.get('/notificacoes/me', {
    params: { pagina, por_pagina: porPagina },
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
