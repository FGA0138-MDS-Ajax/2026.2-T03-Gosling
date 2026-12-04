import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import VagasPage from './VagasPage'
import { useAuth } from '../hooks/useAuth'
import * as service from '../services/vagasService'
import { VAGAS_TESTE } from '../test/fixtures/vagas'

vi.mock('../hooks/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('../services/vagasService', () => ({ listarVagas: vi.fn() }))

const geoOriginal = Object.getOwnPropertyDescriptor(navigator, 'geolocation')
afterEach(() => {
  if (geoOriginal) Object.defineProperty(navigator, 'geolocation', geoOriginal)
  else delete navigator.geolocation
})
beforeEach(() => {
  useAuth.mockReturnValue({ usuario: null, loading: false })
  service.listarVagas.mockResolvedValue({ itens: VAGAS_TESTE, total: 3, pagina: 1, por_pagina: 20,
    contagens: { causas: { 1: 2, 3: 1 } } })
})
function Local() {
  const location = useLocation()
  return <output aria-label="URL atual">{location.pathname + location.search}</output>
}
function Detalhe() {
  const navigate = useNavigate()
  return <button onClick={() => navigate(-1)}>Voltar à busca</button>
}
function abrir(url = '/vagas') {
  render(<MemoryRouter initialEntries={[url]}><Local /><Routes>
    <Route path="/vagas" element={<VagasPage />} />
    <Route path="/vagas/:id" element={<Detalhe />} />
  </Routes></MemoryRouter>)
}

describe('busca avançada de vagas', () => {
  it('envia busca textual e múltiplas causas e permite retirar apenas uma delas', async () => {
    const user = userEvent.setup()
    abrir()
    await screen.findByRole('heading', { name: 'Vagas publicadas' })
    const pesquisa = screen.getByRole('search', { name: 'Buscar no catálogo' })
    await user.type(within(pesquisa).getByRole('searchbox'), 'biblioteca')
    await user.click(within(pesquisa).getByRole('button', { name: 'Buscar', exact: true }))
    const filtros = within(screen.getByRole('complementary', { name: 'Filtros' }))
    await user.click(filtros.getByRole('button', { name: 'Educação', exact: true }))
    await user.click(filtros.getByRole('button', { name: 'Meio ambiente', exact: true }))
    await waitFor(() => expect(service.listarVagas).toHaveBeenLastCalledWith(expect.objectContaining({
      q: 'biblioteca', causa_ids: ['1', '3'],
    })))
    await user.click(within(screen.getByRole('list', { name: 'Filtros ativos' })).getByRole('button', { name: /Educação/ }))
    expect(service.listarVagas).toHaveBeenLastCalledWith(expect.objectContaining({
      q: 'biblioteca', causaId: '3',
    }))
  })

  it('trata permissão negada de localização e mantém busca por bairro disponível', async () => {
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
      getCurrentPosition: vi.fn((ok, fail) => fail({ code: 1 })),
    } })
    const user = userEvent.setup()
    abrir()
    await user.click(await screen.findByRole('button', { name: 'Usar minha localização' }))
    expect(screen.getByText(/Não foi possível obter sua localização/)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Até 5 km' })).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Cidade ou bairro'), { target: { value: 'Ceilândia' } })
    expect(service.listarVagas).toHaveBeenLastCalledWith(expect.objectContaining({ local: 'Ceilândia' }))
    expect(screen.getByRole('checkbox', { name: /Só vagas que cabem/ })).toBeDisabled()
  })

  it('conecta coordenadas, raio e ordenação ao mesmo contrato de busca', async () => {
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
      getCurrentPosition: vi.fn(ok => ok({ coords: { latitude: -15.812345, longitude: -47.912345 } })),
    } })
    const user = userEvent.setup()
    abrir()
    await user.click(await screen.findByRole('button', { name: 'Usar minha localização' }))
    await user.click(screen.getByRole('button', { name: 'Até 5 km' }))
    await user.selectOptions(screen.getByLabelText('Ordenar vagas'), 'proximas')
    expect(service.listarVagas).toHaveBeenLastCalledWith(expect.objectContaining({
      latitude: '-15.812', longitude: '-47.912', raio_km: '5', ordem: 'proximas',
    }))
  })

  it('restaura filtros e resultados carregados ao voltar dos detalhes', async () => {
    service.listarVagas.mockImplementation(async ({ pagina }) => ({
      itens: pagina === 1 ? VAGAS_TESTE.slice(0, 2) : VAGAS_TESTE.slice(2),
      total: 3, pagina, por_pagina: 2,
    }))
    const user = userEvent.setup()
    abrir('/vagas?q=leitura')
    await user.click(await screen.findByRole('button', { name: 'Carregar mais vagas' }))
    await screen.findByRole('heading', { name: VAGAS_TESTE[2].titulo })
    await user.click(screen.getByRole('link', { name: VAGAS_TESTE[2].titulo, exact: true }))
    await user.click(screen.getByRole('button', { name: 'Voltar à busca' }))
    await screen.findByRole('heading', { name: VAGAS_TESTE[2].titulo })
    expect(screen.getByLabelText('URL atual')).toHaveTextContent('/vagas?q=leitura&pagina=2')
    expect(screen.getAllByRole('article')).toHaveLength(3)
  })
})
