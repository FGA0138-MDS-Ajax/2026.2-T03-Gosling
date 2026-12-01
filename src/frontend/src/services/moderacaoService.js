import http from './http'

export const MOTIVOS_DENUNCIA = {
  FRAUDE: 'Suspeita de fraude', CONTEUDO_INADEQUADO: 'Conteúdo inadequado',
  INFORMACAO_INCORRETA: 'Informações incorretas', RISCO_SEGURANCA: 'Risco à segurança', OUTRO: 'Outro motivo',
}
export const ACOES_MODERACAO = {
  ARQUIVAR: 'Arquivar denúncias', SUSPENDER_VAGA: 'Suspender anúncio', REMOVER_VAGA: 'Remover anúncio',
  BLOQUEAR_ORGANIZACAO: 'Bloquear conta da organização', SUSPENDER_ORGANIZACAO: 'Suspender conta da organização',
  REMOVER_ORGANIZACAO: 'Remover conta da organização',
}
export const SITUACOES = { PENDENTE: 'Pendente', ANALISADA: 'Analisada', ARQUIVADA: 'Arquivada', DEFERIDO: 'Aceito', INDEFERIDO: 'Recusado' }
export const dataModeracao = value => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }).format(new Date(value))
export function erroModeracao(error) {
  if (error.response?.status === 429) return 'Muitas tentativas. Aguarde um minuto e tente novamente.'
  const detalhe = error.response?.data?.detail
  return typeof detalhe === 'string' ? detalhe : 'Não foi possível concluir a operação. Tente novamente.'
}
export const denunciarVaga = (id, data) => http.post(`/vagas/${id}/denuncias`, data).then(r => r.data)
export const listarDenuncias = (params, signal) => http.get('/admin/denuncias', { params, signal }).then(r => r.data)
export const consultarDenuncias = (id, params, signal) => http.get(`/admin/denuncias/vagas/${id}`, { params, signal }).then(r => r.data)
export const aplicarDecisao = (id, data) => http.post(`/admin/denuncias/vagas/${id}/decisoes`, data).then(r => r.data)
export const listarRecursos = (params, signal) => http.get('/admin/recursos', { params, signal }).then(r => r.data)
export const analisarRecurso = (id, data) => http.post(`/admin/recursos/${id}/analise`, data).then(r => r.data)
export const acessarRecursos = data => http.post('/moderacao/recursos/acesso', data, { publicRequest: true }).then(r => r.data)
const portalConfig = token => ({ publicRequest: true, headers: { Authorization: `Bearer ${token}` } })
export const minhasDecisoes = (token, params, signal) => http.get('/moderacao/recursos/decisoes', { ...portalConfig(token), params, signal }).then(r => r.data)
export const enviarRecurso = (token, id, data) => http.post(`/moderacao/recursos/decisoes/${id}`, data, portalConfig(token)).then(r => r.data)
