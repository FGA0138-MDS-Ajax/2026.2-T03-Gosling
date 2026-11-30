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

beforeEach(() => { sessionStorage.clear(); localStorage.clear() })
HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); this.querySelector('input,select,textarea,button')?.focus() }
HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
afterEach(() => {
  cleanup()
  sessionStorage.clear()
  vi.useRealTimers()
})
