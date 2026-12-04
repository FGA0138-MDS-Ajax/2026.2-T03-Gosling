import http from './http'
import { readSession } from './sessionStore'

export async function consultarIndicadores({ perfil, organizacaoId, params = {}, signal }) {
  const path = perfil === 'VOLUNTARIO' ? '/voluntarios/me/indicadores'
    : perfil === 'ORGANIZACAO' ? '/organizacoes/me/indicadores'
      : organizacaoId ? `/organizacoes/${organizacaoId}/indicadores` : '/indicadores/publicos'
  const { data } = await http.get(path, { params, signal, publicRequest: !perfil,
    ...(perfil ? { expectedAuthToken: readSession()?.access_token } : {}) })
  return data
}
export async function consultarRecomendacoes(signal) {
  const { data } = await http.get('/voluntarios/me/recomendacoes', { signal, expectedAuthToken: readSession()?.access_token })
  return data
}
