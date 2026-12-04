import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import DenunciaDialog from '../components/DenunciaDialog'
import AdminModeracaoPage from './AdminModeracaoPage'
import ContaSuspensaPage from './ContaSuspensaPage'
import PortalRecursosPage from './PortalRecursosPage'
import { useAuth } from '../hooks/useAuth'
import * as service from '../services/moderacaoService'

vi.mock('../hooks/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('../services/moderacaoService', async original => ({ ...(await original()),
  denunciarVaga: vi.fn(), acessarRecursos: vi.fn(), minhasDecisoes: vi.fn(), enviarRecurso: vi.fn(),
  listarDenuncias: vi.fn(), listarRecursos: vi.fn(), consultarDenuncias: vi.fn(), aplicarDecisao: vi.fn(), analisarRecurso: vi.fn(),
  listarVoluntariosDenunciados: vi.fn(), consultarVoluntarioDenunciado: vi.fn(), decidirVoluntario: vi.fn(),
  decisoesDaConta: vi.fn(), recorrerPelaConta: vi.fn(),
}))
const data = '2026-12-01T12:00:00Z'
const decisao = { id: 5, vaga_id: 9, acao: 'SUSPENDER_VAGA', justificativa: 'Anúncio suspenso após avaliação das informações.', criado_em: data, revogada_em: null, recurso: null }
beforeEach(() => { vi.resetAllMocks(); useAuth.mockReturnValue({ usuario: { id: 1, perfil: 'VOLUNTARIO' }, logout: vi.fn() }) })
const abrir = el => render(<MemoryRouter>{el}</MemoryRouter>)

it('visitante recebe acesso ao login para denunciar e não envia dados', async () => {
  useAuth.mockReturnValue({ usuario: null })
  abrir(<DenunciaDialog vagaId={9} onClose={vi.fn()} />)
  expect(screen.getByRole('link', { name: 'Entrar para denunciar' })).toHaveAttribute('href', '/login')
  expect(screen.queryByRole('button', { name: 'Enviar denúncia' })).not.toBeInTheDocument()
  expect(service.denunciarVaga).not.toHaveBeenCalled()
})

it('denúncia aguarda o servidor, bloqueia repetição e preserva o relato na falha', async () => {
  const user = userEvent.setup()
  let rejeitar
  service.denunciarVaga.mockReturnValueOnce(new Promise((_, reject) => { rejeitar = reject })).mockResolvedValueOnce({ id: 1 })
  abrir(<DenunciaDialog vagaId={9} onClose={vi.fn()} />)
  await user.selectOptions(screen.getByRole('combobox', { name: 'Motivo', exact: true }), 'FRAUDE')
  await user.type(screen.getByLabelText('Descreva o problema'), 'Cobrança para confirmar uma inscrição gratuita.')
  await user.dblClick(screen.getByRole('button', { name: 'Enviar denúncia' }))
  expect(service.denunciarVaga).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('button', { name: 'Enviando…' })).toBeDisabled()
  expect(screen.queryByText(/Denúncia enviada/)).not.toBeInTheDocument()
  await act(async () => rejeitar({ response: { status: 503 } }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível concluir')
  expect(screen.getByLabelText('Descreva o problema')).toHaveValue('Cobrança para confirmar uma inscrição gratuita.')
  await user.click(screen.getByRole('button', { name: 'Enviar denúncia' }))
  expect(await screen.findByRole('status')).toHaveTextContent('Denúncia enviada.')
})

it('portal usa acesso separado, preserva o recurso na falha e só confirma após salvar', async () => {
  const user = userEvent.setup()
  service.acessarRecursos.mockResolvedValue({ access_token: 'acesso-limitado' })
  service.minhasDecisoes.mockResolvedValue({ itens: [decisao], total: 1 })
  service.enviarRecurso.mockRejectedValueOnce({ response: { status: 503 } })
  const sessaoAnterior = JSON.stringify({ access_token: 'sessao-comum', expires_at: 2000000000 })
  sessionStorage.setItem('volunja:session', sessaoAnterior)
  abrir(<PortalRecursosPage />)
  await user.type(screen.getByLabelText('E-mail da organização'), 'ong@example.com')
  await user.type(screen.getByLabelText('Senha', { exact: true }), 'SenhaDeTeste123!')
  await user.click(screen.getByRole('button', { name: 'Acessar recursos' }))
  const form = await screen.findByRole('form', { name: 'Recorrer da decisão 5' })
  await user.type(within(form).getByLabelText('Justificativa do recurso'), 'Corrigimos o anúncio e solicitamos a revisão da medida.')
  await user.click(within(form).getByRole('button', { name: 'Enviar recurso' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível concluir')
  expect(within(form).getByLabelText('Justificativa do recurso')).toHaveValue('Corrigimos o anúncio e solicitamos a revisão da medida.')
  service.enviarRecurso.mockResolvedValueOnce({ id: 3 })
  service.minhasDecisoes.mockResolvedValue({ itens: [{ ...decisao, recurso: { id: 3, situacao: 'PENDENTE', justificativa: 'Corrigimos o anúncio e solicitamos a revisão da medida.' } }], total: 1 })
  await user.click(within(form).getByRole('button', { name: 'Enviar recurso' }))
  expect(await screen.findByRole('heading', { name: 'Seu recurso · Pendente' })).toBeVisible()
  expect(service.enviarRecurso).toHaveBeenCalledWith('acesso-limitado', 5, { justificativa: 'Corrigimos o anúncio e solicitamos a revisão da medida.' })
  expect(sessionStorage.getItem('volunja:session')).toBe(sessaoAnterior)
  expect(localStorage.getItem('volunja:session')).toBeNull()
})

it('administrador vê total e relatos e preserva a decisão quando a API recusa', async () => {
  const user = userEvent.setup()
  const vaga = { vaga_id: 9, titulo: 'Atividade denunciada', organizacao_nome: 'Instituto', total_denuncias: 4, pendentes: 2, ultima_denuncia: data, status: 'ABERTA' }
  service.listarDenuncias.mockResolvedValue({ itens: [vaga], total: 1 })
  service.listarVoluntariosDenunciados.mockResolvedValue({ itens: [], total: 0 })
  service.listarRecursos.mockResolvedValue({ itens: [], total: 0 })
  service.consultarDenuncias.mockResolvedValue({ vaga, total: 4, decisoes: [], denuncias: [{ id: 1, motivo: 'FRAUDE', descricao: 'Relato para análise administrativa.', situacao: 'PENDENTE', criado_em: data, denunciante_id: 10 }] })
  service.aplicarDecisao.mockRejectedValue({ response: { status: 409, data: { detail: 'Esta medida já está em vigor.' } } })
  abrir(<AdminModeracaoPage />)
  expect(await screen.findByText('4 denúncias · 2 pendentes')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Analisar vaga #9' }))
  const form = await screen.findByRole('form', { name: 'Decidir denúncias' })
  expect(screen.getByText('Relato para análise administrativa.')).toBeVisible()
  await user.selectOptions(within(form).getByRole('combobox', { name: 'Medida', exact: true }), 'SUSPENDER_VAGA')
  await user.type(within(form).getByLabelText('Justificativa da decisão'), 'Análise das informações enviadas pela comunidade.')
  await user.click(within(form).getByRole('button', { name: 'Aplicar decisão' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Esta medida já está em vigor.')
  expect(within(form).getByLabelText('Justificativa da decisão')).toHaveValue('Análise das informações enviadas pela comunidade.')
  await waitFor(() => expect(service.aplicarDecisao).toHaveBeenCalledTimes(1))
})

it('administrador suspende a conta de um voluntário só com as medidas de conta', async () => {
  const user = userEvent.setup()
  const conta = { voluntario_id: 7, nome: 'Ana Souza', ativo: true, total_denuncias: 1, pendentes: 1, ultima_denuncia: data }
  service.listarDenuncias.mockResolvedValue({ itens: [], total: 0 })
  service.listarVoluntariosDenunciados.mockResolvedValue({ itens: [conta], total: 1 })
  service.listarRecursos.mockResolvedValue({ itens: [], total: 0 })
  service.consultarVoluntarioDenunciado.mockResolvedValue({ voluntario: conta, total: 1, decisoes: [], denuncias: [{ id: 2, motivo: 'FRAUDE', descricao: 'Enviou documentos falsos na candidatura.', situacao: 'PENDENTE', criado_em: data, denunciante_id: 4 }] })
  service.decidirVoluntario.mockResolvedValue({ id: 8 })
  abrir(<AdminModeracaoPage />)
  await user.click(await screen.findByRole('button', { name: 'Analisar conta #7' }))
  const form = await screen.findByRole('form', { name: 'Decidir denúncias' })
  expect(screen.getByText('Enviou documentos falsos na candidatura.')).toBeVisible()
  const medidas = within(within(form).getByRole('combobox', { name: 'Medida', exact: true })).getAllByRole('option')
  expect(medidas.map(o => o.value)).toEqual(['', 'ARQUIVAR', 'SUSPENDER_VOLUNTARIO'])
  await user.selectOptions(within(form).getByRole('combobox', { name: 'Medida', exact: true }), 'SUSPENDER_VOLUNTARIO')
  await user.type(within(form).getByLabelText('Justificativa da decisão'), 'Documentos falsificados confirmados pela organização.')
  await user.click(within(form).getByRole('button', { name: 'Aplicar decisão' }))
  expect(await screen.findByText('Decisão registrada e aplicada.')).toBeVisible()
  expect(service.decidirVoluntario).toHaveBeenCalledWith('7', { acao: 'SUSPENDER_VOLUNTARIO', justificativa: 'Documentos falsificados confirmados pela organização.' })
})

it('recurso de voluntário aponta para a conta, não para uma vaga', async () => {
  service.listarDenuncias.mockResolvedValue({ itens: [], total: 0 })
  service.listarVoluntariosDenunciados.mockResolvedValue({ itens: [], total: 0 })
  service.listarRecursos.mockResolvedValue({ itens: [{ id: 3, decisao_id: 8, acao: 'SUSPENDER_VOLUNTARIO', voluntario_id: 7, organizacao_id: null, vaga_id: null, motivo_medida: 'Documentos falsificados.', justificativa: 'Os documentos são verdadeiros.', situacao: 'PENDENTE', criado_em: data }], total: 1 })
  abrir(<AdminModeracaoPage />)
  const recurso = within(await screen.findByRole('article', { name: 'Recurso 3' }))
  expect(recurso.getByText('Suspender conta do voluntário · conta de voluntário #7')).toBeVisible()
  expect(recurso.getByRole('link', { name: 'Consultar denúncias da conta #7' })).toHaveAttribute('href', '/?voluntario=7')
  expect(recurso.getByText(/Recurso do voluntário/)).toBeVisible()
})

it('conta suspensa vê a decisão, recorre pela própria sessão e pode sair', async () => {
  const user = userEvent.setup()
  const logout = vi.fn()
  useAuth.mockReturnValue({ usuario: { id: 7, nome: 'Ana Souza', perfil: 'VOLUNTARIO', suspensa: true }, logout, refreshSession: vi.fn() })
  const suspensao = { ...decisao, id: 8, vaga_id: null, voluntario_id: 7, acao: 'SUSPENDER_VOLUNTARIO', justificativa: 'Documentos falsificados confirmados.' }
  service.decisoesDaConta.mockResolvedValue({ itens: [suspensao], total: 1 })
  service.recorrerPelaConta.mockResolvedValue({ id: 3 })
  abrir(<ContaSuspensaPage />)
  expect(screen.getByRole('heading', { name: 'Sua conta está suspensa' })).toBeVisible()
  const form = await screen.findByRole('form', { name: 'Recorrer da decisão 8' })
  expect(screen.getByText('Documentos falsificados confirmados.')).toBeVisible()
  expect(screen.queryByText(/Vaga #/)).not.toBeInTheDocument()
  await user.type(within(form).getByLabelText('Justificativa do recurso'), 'Os documentos enviados são verdadeiros.')
  await user.click(within(form).getByRole('button', { name: 'Enviar recurso' }))
  expect(await screen.findByText(/Recurso enviado/)).toBeVisible()
  expect(service.recorrerPelaConta).toHaveBeenCalledWith(8, { justificativa: 'Os documentos enviados são verdadeiros.' })
  await user.click(screen.getAllByRole('button', { name: 'Sair da conta' })[0])
  expect(logout).toHaveBeenCalled()
})
