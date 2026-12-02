import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

vi.mock('../services/causasService', async () => {
  const { CAUSAS_TESTE } = await import('./fixtures/causas')
  return { listarCausas: vi.fn(async () => CAUSAS_TESTE) }
})

// O sino do cabeçalho consulta a contagem de avisos em todas as telas. Os testes
// que não tratam do contador recebem zero, sem consumir os mocks de http da página.
vi.mock('../services/notificacoesService', async (importOriginal) => ({
  ...(await importOriginal()),
  contarNaoLidas: vi.fn(async () => 0),
}))

vi.mock('../services/indicadoresService', async () => {
  const { INDICADORES_PUBLICOS, INDICADORES_PRIVADOS } = await import('./fixtures/indicadores')
  return { consultarIndicadores: vi.fn(async ({ perfil }) => structuredClone(perfil ? INDICADORES_PRIVADOS : INDICADORES_PUBLICOS)),
    consultarRecomendacoes: vi.fn(async () => ({ itens: [] })) }
})

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  // A sessão também fica no cookie compartilhado entre abas (sessionStore).
  for (const cookie of document.cookie.split('; ').filter(Boolean)) {
    document.cookie = `${cookie.split('=')[0]}=; path=/; max-age=0`
  }
})
HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); this.querySelector('input,select,textarea,button')?.focus() }
HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
afterEach(() => {
  cleanup()
  sessionStorage.clear()
  vi.useRealTimers()
})
