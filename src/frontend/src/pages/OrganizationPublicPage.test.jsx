import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import * as service from '../services/organizationService'
import OrganizationPublicPage from './OrganizationPublicPage'

const organization = {
  id: 17, nome: 'Instituto Caminhos', tipo: 'ONG', descricao: 'Apoio à comunidade.',
  cidade: 'Brasília', estado: 'DF', causas: [{ id: 1, nome: 'Educação' }],
  criado_em: '2026-11-20T12:00:00Z', homologada: true,
  origem_homologacao: 'AUTOMATICA', homologada_em: '2026-11-20T12:00:00Z',
  site: 'https://example.com', instagram: 'https://www.instagram.com/instituto/',
  email_publico: 'publico@example.com', telefone_publico: '61999999999', galeria: [],
  email: 'reservado@example.com', telefone: '6133334444', responsavel: 'Pessoa reservada',
  endereco: 'Endereço reservado',
}

beforeEach(() => {
  vi.restoreAllMocks()
  vi.spyOn(service, 'getPublicOrganization').mockResolvedValue(organization)
})

function abrir() {
  return render(<MemoryRouter initialEntries={['/organizacoes/17']}><Routes>
    <Route path="/organizacoes/:id" element={<OrganizationPublicPage />} />
  </Routes></MemoryRouter>)
}

it('mostra somente os canais públicos e a origem real da aprovação', async () => {
  abrir()
  expect(await screen.findByRole('heading', { name: 'Instituto Caminhos' })).toBeVisible()
  expect(service.getPublicOrganization).toHaveBeenCalledWith('17', expect.any(AbortSignal))
  expect(screen.getByRole('link', { name: 'publico@example.com' })).toHaveAttribute('href', 'mailto:publico@example.com')
  expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', organization.instagram)
  expect(screen.getByText('Cadastro aprovado automaticamente.')).toBeVisible()
  for (const segredo of [organization.email, organization.responsavel, organization.endereco])
    expect(screen.queryByText(segredo)).not.toBeInTheDocument()
})

it('informa indisponibilidade em vez de inventar data de aprovação e contatos', async () => {
  service.getPublicOrganization.mockResolvedValue({ ...organization,
    homologada_em: null, origem_homologacao: null, site: null, instagram: null,
    email_publico: null, telefone_publico: null,
  })
  abrir()
  expect(await screen.findByText('Nenhum canal público informado.')).toBeVisible()
  expect(screen.getByText('Data de aprovação indisponível para este cadastro.')).toBeVisible()
})

it('trata perfil indisponível sem renderizar informações reservadas', async () => {
  service.getPublicOrganization.mockRejectedValue({ response: { status: 404 } })
  abrir()
  expect(await screen.findByRole('heading', { name: 'Organização não encontrada' })).toBeVisible()
  expect(screen.queryByText(organization.nome)).not.toBeInTheDocument()
})

it('permite repetir uma consulta que falhou', async () => {
  service.getPublicOrganization.mockRejectedValueOnce(new Error('Sem rede'))
  const user = userEvent.setup()
  abrir()
  await user.click(await screen.findByRole('button', { name: 'Tentar novamente' }))
  expect(await screen.findByRole('heading', { name: organization.nome })).toBeVisible()
})
