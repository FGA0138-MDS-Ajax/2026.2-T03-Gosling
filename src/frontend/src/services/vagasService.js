import http from './http'
import { TIPO_MODELO_TERMO } from '../utils/midia'

export async function listarVagas({ pagina = 1, porPagina = 20, causa, causaId, modalidade, periodo, signal, ...avancados } = {}) {
  const filtros = Object.fromEntries(Object.entries({ causa, causa_id: causaId, modalidade, periodo, ...avancados }).filter(([, valor]) =>
    valor !== '' && valor != null && valor !== false && (!Array.isArray(valor) || valor.length)))
  const { data } = await http.get('/vagas', {
    params: { pagina, por_pagina: porPagina, ...filtros },
    paramsSerializer: { indexes: null },
    publicRequest: !(avancados.agenda_livre || avancados.usar_preferencias),
    signal,
  })
  return data
}

export async function publicarVaga(payload) {
  const { data, status } = await http.post('/vagas', payload)
  if (status !== 201) throw new Error('A publicação não foi confirmada.')
  return data
}

export async function detalharVaga(id, signal) {
  const { data } = await http.get(`/vagas/${id}`, { publicRequest: true, signal })
  return data
}

export async function detalharVagaGestao(id, signal) {
  const { data } = await http.get(`/vagas/${id}/gestao`, { signal })
  return data
}

export async function atualizarVaga(id, payload) {
  const { data } = await http.put(`/vagas/${id}`, payload)
  return data
}

export async function enviarFotoVaga(file) {
  const { data } = await http.post('/vagas/fotos', file, { headers: { 'Content-Type': file.type } })
  return data.url
}

export async function enviarModeloTermo(arquivo) {
  const { data } = await http.post('/vagas/modelos-termo', arquivo, {
    headers: { 'Content-Type': TIPO_MODELO_TERMO },
    params: { nome: arquivo.name },
  })
  return data
}
