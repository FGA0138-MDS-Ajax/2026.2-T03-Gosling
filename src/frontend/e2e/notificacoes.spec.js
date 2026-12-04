import { randomInt, randomUUID } from 'node:crypto'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const api = process.env.E2E_API_URL ?? 'http://127.0.0.1:8000'

function cnpjFicticio() {
  const numeros = Array.from({ length: 12 }, () => randomInt(10))
  for (const pesos of [[5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]]) {
    const resto = numeros.reduce((total, numero, indice) => total + numero * pesos[indice], 0) % 11
    numeros.push(resto < 2 ? 0 : 11 - resto)
  }
  return numeros.join('')
}

// Razão de contraste WCAG entre o texto e o fundo do próprio elemento.
function contraste(elemento) {
  const luminancia = (cor) => {
    const [r, g, b] = cor.match(/\d+(\.\d+)?/g).slice(0, 3).map((valor) => {
      const canal = Number(valor) / 255
      return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const estilo = getComputedStyle(elemento)
  const [clara, escura] = [luminancia(estilo.color), luminancia(estilo.backgroundColor)].sort((a, b) => b - a)
  return (clara + 0.05) / (escura + 0.05)
}

// Contas próprias do teste: a organização recebe exatamente um aviso real,
// gerado por uma candidatura, e tudo é removido ao final.
test('candidatura acende o sino da organização com contraste acessível', async ({ page, request }) => {
  const senha = process.env.DEMO_PASSWORD
  expect(senha, 'Defina DEMO_PASSWORD para as contas fictícias').toBeTruthy()
  async function login(email, admin = false) {
    const resposta = await request.post(`${api}/api/v1/${admin ? 'admin' : 'auth'}/login`, { data: { email, senha } })
    expect(resposta.status()).toBe(200)
    return resposta.json()
  }
  const admin = { Authorization: `Bearer ${(await login('admin@example.com', true)).access_token}` }
  const criados = []
  async function criarConta(dados) {
    const resposta = await request.post(`${api}/api/v1/admin/usuarios`, { headers: admin, data: { senha, ...dados } })
    expect(resposta.status()).toBe(201)
    const conta = await resposta.json()
    criados.push(conta.id)
    return login(conta.email)
  }

  try {
    const ong = await criarConta({
      perfil: 'ORGANIZACAO', nome: 'Instituto Sino Teste', email: `sino-ong-${randomUUID()}@example.com`,
      razao_social: 'Instituto Sino Teste', cnpj: cnpjFicticio(), area_atuacao: 'Educação',
      endereco: 'Endereço fictício', responsavel: 'Responsável fictício', telefone: '61999990000',
    })
    const voluntario = await criarConta({
      perfil: 'VOLUNTARIO', nome: 'Voluntária Sino Teste', email: `sino-vol-${randomUUID()}@example.com`,
    })
    const publicacao = await request.post(`${api}/api/v1/vagas`, {
      headers: { Authorization: `Bearer ${ong.access_token}` },
      data: {
        titulo: `Oficina do sino ${randomUUID()}`, descricao: 'Atividade fictícia para testar avisos.',
        atividades: 'Apoiar a leitura.', causa: 'Educação', modalidade: 'PRESENCIAL',
        local: 'Brasília, DF', periodo: 'MANHA', carga_horaria: 3, numero_vagas: 5,
        ocorrencias: [{ inicio: '2099-11-16T09:00:00-03:00', fim: '2099-11-16T12:00:00-03:00' }],
      },
    })
    expect(publicacao.status()).toBe(201)
    const vaga = await publicacao.json()
    const candidatura = await request.post(`${api}/api/v1/vagas/${vaga.id}/candidaturas`, {
      headers: { Authorization: `Bearer ${voluntario.access_token}` },
    })
    expect(candidatura.status()).toBe(201)

    await page.setViewportSize({ width: 1280, height: 900 })
    await page.addInitScript(sessao => sessionStorage.setItem('volunja:session', JSON.stringify({
      access_token: sessao.access_token, expires_at: sessao.expires_at, persistent: false,
    })), ong)
    await page.goto('/organizacao/notificacoes')
    const sino = page.getByRole('banner').getByRole('link', { name: 'Notificações, 1 não lida' })
    await expect(sino).toHaveText('1')
    await expect(page.getByText('Não lido', { exact: true })).toBeVisible()
    const acessibilidade = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(acessibilidade.violations).toEqual([])
    // Com um só caractere o axe deixa o contraste do contador para revisão manual;
    // por isso a razão WCAG é medida aqui com as cores que o navegador aplicou.
    expect(await sino.locator('span').evaluate(contraste)).toBeGreaterThanOrEqual(4.5)
    await page.screenshot({ path: test.info().outputPath('sino-com-contador.png') })
  } finally {
    for (const id of criados.reverse()) {
      const resposta = await request.delete(`${api}/api/v1/admin/usuarios/${id}?excluir_vagas=true`, { headers: admin })
      expect(resposta.status(), `Limpeza da conta de teste ${id}`).toBe(204)
    }
  }
})
