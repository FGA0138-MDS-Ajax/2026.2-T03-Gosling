import { randomInt, randomUUID } from 'node:crypto'
import { expect, test as base } from '@playwright/test'

export const api = process.env.E2E_API_URL ?? 'http://127.0.0.1:8000'

function cnpj() {
  const numeros = Array.from({ length: 12 }, () => randomInt(10))
  for (const pesos of [[5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]]) {
    const resto = numeros.reduce((soma, n, i) => soma + n * pesos[i], 0) % 11
    numeros.push(resto < 2 ? 0 : 11 - resto)
  }
  return numeros.join('')
}

export const test = base.extend({
  contas: async ({ request }, executar) => {
    const senha = process.env.DEMO_PASSWORD
    expect(senha, 'Defina DEMO_PASSWORD para as contas fictícias').toBeTruthy()
    const loginAdmin = await request.post(api + '/api/v1/admin/login', {
      data: { email: 'admin@example.com', senha },
    })
    expect(loginAdmin.status()).toBe(200)
    const admin = await loginAdmin.json()
    const headersAdmin = { Authorization: 'Bearer ' + admin.access_token }
    const criados = []
    async function criar(perfil = 'ORGANIZACAO') {
      const dados = { perfil, nome: 'Conta Teste ' + randomUUID().slice(0, 8),
        email: 'e2e-' + randomUUID() + '@example.com', senha,
        ...(perfil === 'ORGANIZACAO' ? { razao_social: 'Instituto Teste',
          cnpj: cnpj(), responsavel: 'Pessoa Teste', area_atuacao: 'Educação',
          endereco: 'Brasília, DF', telefone: '61999990000' } : {}) }
      const resposta = await request.post(api + '/api/v1/admin/usuarios', {
        headers: headersAdmin, data: dados,
      })
      expect(resposta.status()).toBe(201)
      const conta = await resposta.json()
      criados.push(conta.id)
      const login = await request.post(api + '/api/v1/auth/login', {
        data: { email: dados.email, senha },
      })
      expect(login.status()).toBe(200)
      const sessao = await login.json()
      return { ...conta, senha, sessao, headers: { Authorization: 'Bearer ' + sessao.access_token } }
    }
    async function entrar(page, conta) {
      await page.goto('/login')
      await page.evaluate(({ access_token, expires_at }) => {
        sessionStorage.setItem('volunja:session', JSON.stringify({ access_token, expires_at }))
      }, conta.sessao)
    }
    try {
      await executar({ criar, entrar, admin, headersAdmin, senha })
    } finally {
      for (const id of criados.reverse()) {
        const resposta = await request.delete(api + '/api/v1/admin/usuarios/' + id + '?excluir_vagas=true', { headers: headersAdmin })
        expect(resposta.status(), 'Limpeza da conta temporária ' + id).toBe(204)
      }
    }
  },
})
