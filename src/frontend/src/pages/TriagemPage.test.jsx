import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import TriagemPage from './TriagemPage'
import { useAuth } from '../hooks/useAuth'
import * as candidaturas from '../services/candidaturasService'
import * as moderacao from '../services/moderacaoService'

vi.mock('../hooks/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('../services/candidaturasService', () => ({
  listarCandidatos: vi.fn(), alterarCandidatura: vi.fn(), validarParticipacao: vi.fn(), baixarDocumento: vi.fn(),
}))
vi.mock('../services/moderacaoService', async original => ({ ...(await original()), denunciarCandidato: vi.fn() }))

const passado = { id: 1, inicio: '2020-03-10T12:00:00Z', fim: '2020-03-10T15:00:00Z' }
const futuro = { id: 2, inicio: '2099-11-16T12:00:00Z', fim: '2099-11-16T15:00:00Z' }
const pessoa = { id: 7, nome: 'Ana Souza', foto_url: null, cidade: 'Gama', estado: 'DF', biografia: 'Gosto de ensinar.', interesses: ['Educação'] }
const pendente = { id: 41, situacao: 'PENDENTE', criado_em: '2026-12-01T12:00:00Z', voluntario: pessoa, documentos: [{ id: 3, nome: 'Identidade' }], participacoes: [] }
const aceita = {
  ...pendente, id: 42, situacao: 'ACEITA', documentos: [],
  voluntario: { ...pessoa, id: 8, nome: 'Bruno Lima', email: 'bruno@example.com', telefone: '61999990000' },
}
const lista = (itens, encontros) => ({ itens, encontros, total: itens.length, pagina: 1, por_pagina: 20, vagas_ocupadas: 1, capacidade_total: 5 })
const abrir = () => render(
  <MemoryRouter initialEntries={['/organizacao/vagas/18/candidaturas']}>
    <Routes><Route path="/organizacao/vagas/:id/candidaturas" element={<TriagemPage />} /></Routes>
  </MemoryRouter>,
)

beforeEach(() => {
  vi.resetAllMocks()
  useAuth.mockReturnValue({ usuario: { id: 2, nome: 'ONG', perfil: 'ORGANIZACAO' } })
})
afterEach(() => vi.restoreAllMocks())

it('mostra perfil e documentos e só exibe o contato depois do aceite', async () => {
  candidaturas.listarCandidatos.mockResolvedValue(lista([pendente, aceita], [futuro]))
  candidaturas.baixarDocumento.mockResolvedValue(new Blob(['%PDF'], { type: 'application/pdf' }))
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:documento'), revokeObjectURL: vi.fn() }))
  const baixados = []
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () { baixados.push(this.download) })
  abrir()
  const ana = within(await screen.findByRole('article', { name: 'Candidato Ana Souza' }))
  expect(ana.getByText('Gama / DF')).toBeVisible()
  expect(ana.getByText('Educação')).toBeVisible()
  expect(ana.getByText('Gosto de ensinar.')).toBeVisible()
  expect(ana.queryByText(/@example\.com/)).not.toBeInTheDocument()
  expect(ana.getByText('O e-mail e o telefone da pessoa são liberados depois do aceite.')).toBeVisible()
  await userEvent.setup().click(ana.getByRole('button', { name: 'Baixar Identidade' }))
  expect(candidaturas.baixarDocumento).toHaveBeenCalledWith(41, 3)
  expect(baixados).toEqual(['Identidade.pdf'])
  const bruno = within(screen.getByRole('article', { name: 'Candidato Bruno Lima' }))
  expect(bruno.getByRole('link', { name: 'bruno@example.com' })).toHaveAttribute('href', 'mailto:bruno@example.com')
  expect(bruno.getByText('Esta candidatura não tem documentos anexados.')).toBeVisible()
  vi.unstubAllGlobals()
})

it('oferece para validação somente os encontros que já terminaram', async () => {
  candidaturas.listarCandidatos.mockResolvedValue(lista([aceita], [passado, futuro]))
  abrir()
  const form = within(await screen.findByRole('form', { name: 'Validar participação de Bruno Lima' }))
  const opcoes = within(form.getByRole('combobox', { name: 'Encontro' })).getAllByRole('option')
  expect(opcoes.map(opcao => opcao.value)).toEqual(['', '1'])
})

it('explica quando nenhum encontro terminou em vez de mostrar opções bloqueadas', async () => {
  candidaturas.listarCandidatos.mockResolvedValue(lista([aceita], [futuro]))
  abrir()
  const bruno = within(await screen.findByRole('article', { name: 'Candidato Bruno Lima' }))
  expect(bruno.queryByRole('form')).not.toBeInTheDocument()
  expect(bruno.getByText(/A validação das horas fica disponível quando o encontro terminar\. Próximo encontro: /)).toBeVisible()
})

it('denuncia o candidato pela candidatura recebida na vaga', async () => {
  const user = userEvent.setup()
  candidaturas.listarCandidatos.mockResolvedValue(lista([pendente], [futuro]))
  moderacao.denunciarCandidato.mockResolvedValue({ id: 1 })
  abrir()
  await user.click(await screen.findByRole('button', { name: 'Denunciar candidato' }))
  const dialogo = within(screen.getByRole('dialog', { name: 'Denunciar candidato' }))
  await user.selectOptions(dialogo.getByRole('combobox', { name: 'Motivo' }), 'FRAUDE')
  await user.type(dialogo.getByLabelText('Descreva o problema'), 'Enviou documentos falsos na candidatura.')
  await user.click(dialogo.getByRole('button', { name: 'Enviar denúncia' }))
  expect(await dialogo.findByRole('status')).toHaveTextContent('Denúncia enviada.')
  expect(moderacao.denunciarCandidato).toHaveBeenCalledWith(41, { motivo: 'FRAUDE', descricao: 'Enviou documentos falsos na candidatura.' })
})
