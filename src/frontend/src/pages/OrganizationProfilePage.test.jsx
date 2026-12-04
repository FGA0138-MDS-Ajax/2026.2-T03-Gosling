import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import AuthProvider from '../contexts/AuthProvider'
import * as auth from '../services/authService'
import * as service from '../services/organizationService'
import { clearSession, writeSession } from '../services/sessionStore'
import { consultarCep } from '../services/cepService'

vi.mock('../services/vagasService', () => ({ listarVagas: async () => ({ itens: [], total: 0, pagina: 1, por_pagina: 20 }) }))
vi.mock('../services/authService', () => ({ getSession: vi.fn(), getProfile: vi.fn() }))
vi.mock('../services/cepService', () => ({ consultarCep: vi.fn() }))
vi.mock('../services/organizationService', () => ({ getOrganization: vi.fn(), updateOrganization: vi.fn(), registerOrganization: vi.fn(), listOrganizationVagas: async () => ({ itens: [], total_paginas: 0 }) }))
const organization = {
  id: 1, nome: 'ONG Exemplo', razao_social: 'Associação Exemplo', cnpj: '11222333000181',
  area_atuacao: 'Educação', endereco: 'Rua das Flores, 100', responsavel: 'Pessoa Responsável',
  email: 'ong@example.com', telefone: '61999999999', descricao: 'Nossa causa',
  tipo: 'ONG', perfil: 'ORGANIZACAO', homologada: true,
}
beforeEach(() => {
  vi.resetAllMocks()
  const expires_at = Math.floor(Date.now() / 1000) + 3600
  writeSession('token-teste', expires_at)
  auth.getSession.mockResolvedValue({ usuario: organization, expires_at })
  auth.getProfile.mockResolvedValue(organization)
  service.getOrganization.mockResolvedValue(organization)
  service.updateOrganization.mockImplementation(async (payload) => ({ ...organization, ...payload }))
})
function open(path = '/organizacao/perfil') {
  return render(<MemoryRouter initialEntries={[path]}><AuthProvider><App /></AuthProvider></MemoryRouter>)
}
async function loaded() { return screen.findByLabelText('Nome da organização') }

describe('perfil institucional — RF07', () => {
  it('abre edição pela área da organização e carrega dados', async () => {
    const user = userEvent.setup()
    open('/organizacao')
    await user.click(await screen.findByRole('link', { name: 'Editar perfil institucional' }))
    expect(await loaded()).toHaveValue('ONG Exemplo')
    expect(screen.getByText('Aprovado')).toBeVisible()
    expect(screen.queryByLabelText('Senha')).not.toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  })

  it('envia somente campos editáveis e atualiza a saudação da conta', async () => {
    const user = userEvent.setup()
    open()
    fireEvent.change(await loaded(), { target: { value: '  Novo nome  ' } })
    fireEvent.change(screen.getByLabelText('Descrição (opcional)'), { target: { value: ' Nova descrição ' } })
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    expect(await screen.findByText('Perfil atualizado com sucesso.')).toBeVisible()
    const payload = service.updateOrganization.mock.calls[0][0]
    expect(payload).toEqual({ nome: 'Novo nome', descricao: 'Nova descrição' })
    await user.click(screen.getByRole('link', { name: 'Voltar para minha área' }))
    expect(await screen.findByText('Olá, Novo nome.')).toBeVisible()
  })

  it('mantém valores salvos ao reabrir o perfil', async () => {
    const user = userEvent.setup()
    service.updateOrganization.mockImplementation(async (payload) => {
      const saved = { ...organization, ...payload }
      service.getOrganization.mockResolvedValue(saved)
      return saved
    })
    open()
    fireEvent.change(await loaded(), { target: { value: 'ONG Atualizada' } })
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    await screen.findByText('Perfil atualizado com sucesso.')
    await user.click(screen.getByRole('link', { name: 'Voltar para minha área' }))
    await user.click(await screen.findByRole('link', { name: 'Editar perfil institucional' }))
    expect(await loaded()).toHaveValue('ONG Atualizada')
  })

  it('permite tentar novamente após falha ao carregar', async () => {
    service.getOrganization.mockRejectedValueOnce(new Error('Offline'))
    const user = userEvent.setup()
    open()
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar')
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await loaded()).toHaveValue(organization.nome)
  })

  it.each([['nome', ''], ['cnpj', '11222333000180'], ['email', 'invalido'], ['telefone', '123']])('valida %s antes de salvar', async (name, value) => {
    const user = userEvent.setup()
    open()
    await loaded()
    fireEvent.change(document.getElementById(name), { target: { value } })
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    expect(document.getElementById(name)).toHaveFocus()
    expect(service.updateOrganization).not.toHaveBeenCalled()
  })

  it('exibe conflito sem perder edição e permite tentar novamente', async () => {
    service.updateOrganization.mockRejectedValueOnce({ response: { status: 409, data: { detail: 'E-mail já cadastrado.' } } })
    const user = userEvent.setup()
    open()
    fireEvent.change(await loaded(), { target: { value: 'Nome editado' } })
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail já cadastrado.')
    expect(screen.getByLabelText('Nome da organização')).toHaveValue('Nome editado')
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    expect(await screen.findByText('Perfil atualizado com sucesso.')).toBeVisible()
  })

  it('associa erro 422 ao campo após habilitar o formulário', async () => {
    service.updateOrganization.mockRejectedValue({ response: { status: 422, data: { detail: [{ loc: ['body', 'endereco'], msg: 'Endereço inválido.' }] } } })
    const user = userEvent.setup()
    open()
    await loaded()
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    expect(await screen.findByText('Endereço inválido.')).toBeVisible()
    expect(screen.getByLabelText('Endereço')).toHaveFocus()
  })

  it('impede pedidos duplicados durante o salvamento', async () => {
    let finish
    service.updateOrganization.mockReturnValue(new Promise((resolve) => { finish = resolve }))
    const user = userEvent.setup()
    open()
    await loaded()
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    expect(screen.getByRole('button', { name: 'Salvando…' })).toBeDisabled()
    fireEvent.submit(screen.getByRole('form'))
    expect(service.updateOrganization).toHaveBeenCalledTimes(1)
    await act(async () => finish(organization))
    expect(screen.getByText('Perfil atualizado com sucesso.')).toBeVisible()
  })

  it('preserva projeto social e aceita campos institucionais opcionais vazios', async () => {
    service.getOrganization.mockResolvedValue({ ...organization, tipo: 'PROJETO_SOCIAL', homologada: false, cnpj: null, razao_social: null, descricao: null })
    const user = userEvent.setup()
    open()
    await loaded()
    expect(screen.getByText('Projeto social')).toBeVisible()
    expect(screen.getByText('Aguardando aprovação')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    expect(await screen.findByText('Perfil atualizado com sucesso.')).toBeVisible()
    expect(service.updateOrganization.mock.calls[0][0]).toEqual({})
  })

  it('edita outro campo sem truncar ou reenviar um telefone legado', async () => {
    const legada = { ...organization, telefone: '1234567890123' }
    service.getOrganization.mockResolvedValue(legada)
    service.updateOrganization.mockImplementation(async payload => ({ ...legada, ...payload }))
    const user = userEvent.setup()
    open()
    await loaded()
    expect(screen.getByLabelText('Telefone', { exact: true })).toHaveValue('1234567890123')
    await user.type(screen.getByLabelText('Descrição (opcional)'), ' atualizada')
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    await screen.findByText('Perfil atualizado com sucesso.')
    expect(service.updateOrganization.mock.calls[0][0]).toEqual({ descricao: 'Nossa causa atualizada' })
    expect(screen.getByLabelText('Telefone', { exact: true })).toHaveValue(legada.telefone)
  })

  it('formata o telefone público e envia somente seus dígitos', async () => {
    const user = userEvent.setup()
    open()
    await loaded()
    const telefone = screen.getByLabelText('Telefone público')
    await user.type(telefone, '619999900001234')
    expect(telefone).toHaveValue('(61) 99999-0000')
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    await screen.findByText('Perfil atualizado com sucesso.')
    expect(service.updateOrganization.mock.calls[0][0]).toEqual({ telefone_publico: '61999990000' })
    expect(telefone).toHaveValue('(61) 99999-0000')
  })

  it('sincroniza endereço e CEP, persiste e reabre os novos dados', async () => {
    const antiga = { ...organization, endereco: 'Rua anterior, 12', localizacao: {
      cep: '70000001', logradouro: 'Rua anterior', numero: '12', bairro: 'Bairro anterior',
      cidade: 'Brasília', estado: 'DF',
    } }
    service.getOrganization.mockResolvedValue(antiga)
    service.updateOrganization.mockImplementation(async payload => {
      const salva = { ...antiga, ...payload }
      service.getOrganization.mockResolvedValue(salva)
      return salva
    })
    consultarCep.mockResolvedValue({ cep: '70910900', logradouro: 'Campus Universitário Darcy Ribeiro', bairro: 'Asa Norte', cidade: 'Brasília', estado: 'DF' })
    const user = userEvent.setup()
    open()
    await loaded()
    await user.clear(screen.getByLabelText('CEP'))
    await user.type(screen.getByLabelText('CEP'), '70910900')
    await user.click(screen.getByRole('button', { name: 'Consultar CEP' }))
    await screen.findByText('CEP consultado. Confira e corrija os campos antes de salvar.')
    expect(screen.getByLabelText('Endereço', { exact: true }).value).toContain('Campus Universitário Darcy Ribeiro')
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    await screen.findByText('Perfil atualizado com sucesso.')
    expect(service.updateOrganization.mock.calls[0][0]).toMatchObject({
      endereco: expect.stringContaining('70910-900'),
      localizacao: { cep: '70910900', logradouro: 'Campus Universitário Darcy Ribeiro', numero: null },
    })
    await user.click(screen.getByRole('link', { name: 'Voltar para minha área' }))
    await user.click(await screen.findByRole('link', { name: 'Editar perfil institucional' }))
    await loaded()
    expect(screen.getByLabelText('CEP')).toHaveValue('70910-900')
    expect(screen.getByLabelText('Logradouro')).toHaveValue('Campus Universitário Darcy Ribeiro')
    expect(screen.getByLabelText('Endereço', { exact: true })).not.toHaveValue(antiga.endereco)
  })

  it('seleciona a área pelo catálogo e mantém os canais públicos separados', async () => {
    const user = userEvent.setup()
    open()
    await loaded()
    const option = await screen.findByRole('option', { name: 'Meio ambiente' })
    await user.selectOptions(screen.getByLabelText('Área de atuação'), option)
    await user.type(screen.getByLabelText('E-mail público'), 'publico@example.com')
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    await screen.findByText('Perfil atualizado com sucesso.')
    expect(service.updateOrganization.mock.calls[0][0]).toEqual({
      causa_ids: [3], area_atuacao: 'Meio ambiente', email_publico: 'publico@example.com',
    })
    expect(screen.getByRole('link', { name: 'Ver perfil público' })).toHaveAttribute('href', '/organizacoes/1')
  })

  it('protege a rota de acesso sem sessão', async () => {
    clearSession()
    open()
    expect(await screen.findByRole('heading', { name: 'Entrar no VolunJá' })).toBeVisible()
    expect(service.getOrganization).not.toHaveBeenCalled()
  })

  it('impede acesso de voluntário ao perfil institucional', async () => {
    auth.getSession.mockResolvedValue({ usuario: { ...organization, perfil: 'VOLUNTARIO', tipo: null }, expires_at: Math.floor(Date.now() / 1000) + 3600 })
    open()
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Área de Voluntário' })).toBeVisible())
    expect(service.getOrganization).not.toHaveBeenCalled()
  })
})
