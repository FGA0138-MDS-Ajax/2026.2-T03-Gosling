import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ProjetoSocialSignupPage from './ProjetoSocialSignupPage'
import http from '../services/http'

beforeEach(() => {
  vi.spyOn(http, 'post').mockResolvedValue({ data: {
    id: 8, perfil: 'ORGANIZACAO', tipo: 'PROJETO_SOCIAL', homologada: true,
  } })
})

function abrir() {
  render(<MemoryRouter><ProjetoSocialSignupPage /></MemoryRouter>)
}

async function preencher(user) {
  const dados = { nome: 'Projeto Comunitário', responsavel: 'Ana da Silva',
    cpf_responsavel: '52998224725', email: 'projeto@example.com',
    telefone: '61999990000', senha: 'SenhaDeTeste123!', endereco: 'Rua da Comunidade, DF' }
  for (const [name, value] of Object.entries(dados))
    fireEvent.change(document.getElementById(name), { target: { value } })
  await screen.findByRole('option', { name: 'Educação' })
  await user.selectOptions(screen.getByLabelText('Área de atuação'), screen.getByRole('option', { name: 'Educação' }))
  await user.click(screen.getByRole('checkbox'))
}

describe('cadastro de projeto social', () => {
  it('reutiliza o cadastro institucional com CPF mascarado e sem CNPJ', async () => {
    const user = userEvent.setup()
    abrir()
    expect(screen.queryByLabelText('CNPJ')).not.toBeInTheDocument()
    await preencher(user)
    expect(screen.getByLabelText('CPF do responsável')).toHaveValue('529.982.247-25')
    await user.click(screen.getByRole('button', { name: 'Cadastrar projeto social' }))
    expect(await screen.findByRole('heading', { name: 'Cadastro concluído' })).toBeVisible()
    expect(http.post).toHaveBeenCalledWith('/projetos-sociais', expect.objectContaining({
      cpf_responsavel: '52998224725', consentimento_termos: true,
      telefone: '61999990000',
    }), { publicRequest: true })
    expect(http.post.mock.calls[0][1]).not.toHaveProperty('cnpj')
    expect(screen.getByRole('link', { name: 'Ir para o login' })).toHaveAttribute('href', '/login/projeto-social')
  })

  it('mantém o formulário e destaca CPF inválido antes de enviar', async () => {
    const user = userEvent.setup()
    abrir()
    await preencher(user)
    fireEvent.change(screen.getByLabelText('CPF do responsável'), { target: { value: '11111111111' } })
    await user.click(screen.getByRole('button', { name: 'Cadastrar projeto social' }))
    expect(screen.getByLabelText('CPF do responsável')).toHaveAttribute('aria-invalid', 'true')
    expect(http.post).not.toHaveBeenCalled()
  })

  it('informa duplicidade de CPF sem apagar os dados', async () => {
    http.post.mockRejectedValue({ response: { status: 409, data: { detail: 'CPF do responsável já cadastrado.' } } })
    const user = userEvent.setup()
    abrir()
    await preencher(user)
    await user.click(screen.getByRole('button', { name: 'Cadastrar projeto social' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('CPF do responsável já cadastrado.')
    expect(screen.getByLabelText('Nome do projeto')).toHaveValue('Projeto Comunitário')
  })
})
