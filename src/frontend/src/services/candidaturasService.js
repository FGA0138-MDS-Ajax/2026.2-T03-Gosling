import http from './http'
import { readSession } from './sessionStore'

// Contrato: Documento de Arquitetura, Quadro 7 (módulos candidaturas e comprovantes).
// Os documentos seguem em multipart/form-data: para cada arquivo, o índice do
// documento exigido da vaga que ele atende, na mesma ordem.
export async function enviarCandidatura(vagaId, documentos = []) {
  const formulario = new FormData()
  for (const { indice, arquivo } of documentos) {
    formulario.append('documentos_exigidos', String(indice))
    formulario.append('arquivos', arquivo)
  }
  const resposta = await http.post(`/vagas/${vagaId}/candidaturas`, formulario, { timeout: 60000 })
  if (resposta.status !== 201) {
    throw new Error('O servidor não confirmou a candidatura.')
  }
  return resposta.data
}

export async function baixarDocumento(candidaturaId, documentoId) {
  const { data } = await http.get(`/candidaturas/${candidaturaId}/documentos/${documentoId}`, { responseType: 'blob' })
  return data
}

export async function baixarComprovante(candidaturaId) {
  const { data } = await http.get(`/candidaturas/${candidaturaId}/comprovante`, { responseType: 'blob' })
  return data
}

const sessaoEsperada = () => ({ expectedAuthToken: readSession()?.access_token })
export const listarMinhasCandidaturas = ({ pagina = 1, somenteValidadas = false, vagaId, signal } = {}) => http.get('/voluntarios/me/candidaturas', { ...sessaoEsperada(), params: { pagina, por_pagina: 20, somente_validadas: somenteValidadas, vaga_id: vagaId }, signal }).then(r => r.data)
export const listarCandidatos = (vagaId, pagina = 1, signal) => http.get(`/vagas/${vagaId}/candidaturas`, { ...sessaoEsperada(), params: { pagina, por_pagina: 20 }, signal }).then(r => r.data)
export const alterarCandidatura = (id, situacao) => http.put(`/candidaturas/${id}/situacao`, { situacao }, sessaoEsperada()).then(r => r.data)
export const cancelarCandidatura = id => http.post(`/candidaturas/${id}/cancelamento`, undefined, sessaoEsperada()).then(r => r.data)
export const validarParticipacao = (id, dados) => http.post(`/candidaturas/${id}/participacoes`, dados, sessaoEsperada()).then(r => r.data)
