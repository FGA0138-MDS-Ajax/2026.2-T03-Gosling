import http from './http'

export async function registerOrganization(payload) {
  const { data } = await http.post('/organizacoes', payload, { publicRequest: true })
  return data
}

export async function registerSocialProject(payload) {
  const { data } = await http.post('/projetos-sociais', payload, { publicRequest: true })
  return data
}

export async function getOrganization(signal) {
  const { data } = await http.get('/organizacoes/me', { signal })
  return data
}

export async function updateOrganization(payload) {
  const { data } = await http.patch('/organizacoes/me', payload)
  return data
}

export async function getPublicOrganization(id, signal) {
  const { data } = await http.get(`/organizacoes/${id}`, { publicRequest: true, signal })
  return data
}

export async function uploadOrganizationImage(uso, file) {
  const { data } = await http.post(`/organizacoes/me/midia/${uso}`, file, {
    headers: { 'Content-Type': file.type },
  })
  return data.url
}

export async function listOrganizationVagas({ pagina, estado, signal }) {
  const params = { pagina, tamanho_pagina: 10 }
  if (estado) params.status = estado

  const { data } = await http.get('/organizacoes/me/vagas', {
    params,
    signal,
  })
  return data
}
