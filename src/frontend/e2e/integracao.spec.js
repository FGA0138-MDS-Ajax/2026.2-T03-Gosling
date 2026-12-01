import { randomInt, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { expect, test as base } from '@playwright/test'

const api = process.env.E2E_API_URL ?? 'http://127.0.0.1:8000'

// Cada execução usa contas próprias e remove somente os registros que criou.
const test = base.extend({
  ambiente: async ({ request }, executar) => {
    const senha = process.env.DEMO_PASSWORD
    expect(senha, 'Defina DEMO_PASSWORD para a conta administrativa fictícia').toBeTruthy()
    const login = await request.post(`${api}/api/v1/admin/login`, {
      data: { email: 'admin@example.com', senha },
    })
    expect(login.status()).toBe(200)
    const { access_token } = await login.json()
    const headers = { Authorization: `Bearer ${access_token}` }
    const criados = []
    try {
      await executar({ senha, headers, criados })
    } finally {
      for (const id of criados.reverse()) {
        const resposta = await request.delete(`${api}/api/v1/admin/usuarios/${id}?excluir_vagas=true`, { headers })
        expect(resposta.status(), `Limpeza da conta de teste ${id}`).toBe(204)
      }
    }
  },
})

function cpfFicticio() {
  const numeros = Array.from({ length: 9 }, () => randomInt(10))
  for (const tamanho of [9, 10]) {
    const soma = numeros.reduce((total, numero, indice) => total + numero * (tamanho + 1 - indice), 0)
    numeros.push((soma * 10 % 11) % 10)
  }
  return numeros.join('')
}

test('perfil institucional persiste imagens e canais públicos sem expor contatos reservados', async ({ page, request, ambiente, browser }) => {
  const cadastro = await request.post(`${api}/api/v1/admin/usuarios`, {
    headers: ambiente.headers,
    data: {
      perfil: 'ORGANIZACAO', nome: 'Instituto Caminhos do Amanhã',
      email: `institucional-${randomUUID()}@example.com`, senha: ambiente.senha,
      razao_social: 'Instituto Caminhos do Amanhã', cnpj: cnpjFicticio(),
      area_atuacao: 'Educação', endereco: 'Endereço reservado do responsável',
      responsavel: 'Responsável reservado', telefone: '61999990000',
    },
  })
  expect(cadastro.status()).toBe(201)
  const conta = await cadastro.json()
  ambiente.criados.push(conta.id)
  const login = await request.post(`${api}/api/v1/auth/login`, {
    data: { email: conta.email, senha: ambiente.senha },
  })
  expect(login.status()).toBe(200)
  await page.goto('/login')
  await page.evaluate(sessao => {
    sessionStorage.setItem('volunja:session', JSON.stringify({
      access_token: sessao.access_token, expires_at: sessao.expires_at,
    }))
  }, await login.json())
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/organizacao/perfil')
  await expect(page.getByLabel('Nome da organização')).toHaveValue(conta.nome)
  await expect(page.getByText('Aprovado pela administração', { exact: true })).toBeVisible()
  await page.route('https://viacep.com.br/ws/**', route => route.fulfill({ json:
    route.request().url().includes('/70000001/')
      ? { cep: '70000-001', logradouro: 'Rua anterior', bairro: 'Bairro anterior', localidade: 'Brasília', uf: 'DF' }
      : { cep: '70910-900', logradouro: 'Campus Universitário Darcy Ribeiro', bairro: 'Asa Norte', localidade: 'Brasília', uf: 'DF' },
  }))
  await page.getByLabel('CEP', { exact: true }).fill('70000001')
  await page.getByRole('button', { name: 'Consultar CEP', exact: true }).click()
  await expect(page.getByLabel('Logradouro')).toHaveValue('Rua anterior')
  await page.getByLabel('Número ou S/N').fill('12')
  await page.getByRole('button', { name: 'Salvar alterações', exact: true }).click()
  await expect(page.getByText('Perfil atualizado com sucesso.')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('CEP', { exact: true })).toHaveValue('70000-001')
  await page.getByLabel('CEP', { exact: true }).fill('70910-900')
  await expect(page.getByLabel('Logradouro')).toHaveValue('')
  await expect(page.getByLabel('Número ou S/N')).toHaveValue('')
  await page.getByRole('button', { name: 'Consultar CEP', exact: true }).click()
  await expect(page.getByLabel('Logradouro')).toHaveValue('Campus Universitário Darcy Ribeiro')
  await expect(page.getByLabel('Endereço', { exact: true })).toHaveValue(/Campus Universitário Darcy Ribeiro/)
  await page.getByLabel('Área de atuação').selectOption({ label: 'Meio ambiente' })
  await page.getByLabel('Descrição (opcional)').fill('Cuidamos de espaços verdes e aproximamos pessoas da comunidade.')
  await page.getByLabel('Site', { exact: true }).fill('https://example.com/instituto')
  await page.getByLabel('Instagram', { exact: true }).fill('https://www.instagram.com/instituto/')
  await page.getByLabel('E-mail público').fill('comunidade@example.com')
  await page.getByLabel('Telefone público').fill('6133334444')
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1600
    canvas.height = 600
    const context = canvas.getContext('2d')
    context.fillStyle = '#0f615b'
    context.fillRect(0, 0, 1600, 600)
    context.fillStyle = '#fff'
    context.font = '64px sans-serif'
    context.fillText('Instituto Caminhos do Amanhã', 100, 340)
    return canvas.toDataURL('image/png').split(',')[1]
  })
  const imagem = { name: 'identidade-teste.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }
  for (const [campo, previa] of [['Logo', 'Prévia da logo'], ['Capa', 'Prévia da capa'], ['Galeria da organização', 'Prévia da imagem 1']]) {
    await page.getByLabel(campo, { exact: true }).setInputFiles(imagem)
    await expect.poll(() => page.getByRole('img', { name: previa, exact: true }).evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
    await expect(page.getByRole('button', { name: 'Salvar alterações', exact: true })).toBeEnabled()
  }
  const salvamento = page.waitForResponse(resposta => resposta.url().endsWith('/organizacoes/me') && resposta.request().method() === 'PATCH')
  await page.getByRole('button', { name: 'Salvar alterações', exact: true }).click()
  const salva = await salvamento
  expect(salva.status()).toBe(200)
  const perfil = await salva.json()
  expect(perfil.telefone).toBe(conta.telefone)
  expect(perfil.email).toBe(conta.email)
  expect(perfil.localizacao.cep).toBe('70910900')
  expect(perfil.localizacao.logradouro).toBe('Campus Universitário Darcy Ribeiro')
  expect(perfil.endereco).toContain('Campus Universitário Darcy Ribeiro')
  expect(perfil.endereco).not.toContain('Rua anterior')
  expect(perfil.causas[0].nome).toBe('Meio ambiente')
  await expect(page.getByText('Perfil atualizado com sucesso.')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('E-mail público')).toHaveValue('comunidade@example.com')
  await expect(page.getByLabel('Telefone público')).toHaveValue('(61) 3333-4444')
  await expect(page.getByLabel('CEP', { exact: true })).toHaveValue('70910-900')
  await expect(page.getByLabel('Logradouro')).toHaveValue('Campus Universitário Darcy Ribeiro')
  await expect(page.getByRole('img', { name: 'Prévia da logo', exact: true })).toBeVisible()
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
  await captura(page, 'issue-77-edicao-desktop.png')

  const respostaPublica = await request.get(`${api}/api/v1/organizacoes/${conta.id}`)
  expect(respostaPublica.status()).toBe(200)
  const publico = await respostaPublica.json()
  for (const campo of ['email', 'telefone', 'responsavel', 'endereco', 'cnpj', 'localizacao', 'senha_hash'])
    expect(publico).not.toHaveProperty(campo)
  for (const url of [publico.logo_url, publico.capa_url, ...publico.galeria])
    expect((await request.get(`${api}${url}`)).status()).toBe(200)

  const contextoVisitante = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
  const visitante = await contextoVisitante.newPage()
  try {
    await visitante.goto(new URL(`/organizacoes/${conta.id}`, page.url()).href)
    await expect(visitante.getByRole('heading', { name: conta.nome, exact: true })).toBeVisible()
    await expect(visitante.getByRole('link', { name: 'comunidade@example.com' })).toBeVisible()
    await expect(visitante.getByText(conta.email, { exact: true })).toHaveCount(0)
    await expect(visitante.getByText('Responsável reservado', { exact: true })).toHaveCount(0)
    await expect(visitante.getByRole('img', { name: `Logo de ${conta.nome}` })).toBeVisible()
    expect((await new AxeBuilder({ page: visitante }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
    await captura(visitante, 'issue-77-publico-desktop.png')
    await visitante.setViewportSize({ width: 390, height: 844 })
    expect(await visitante.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await captura(visitante, 'issue-77-publico-mobile.png')
    await page.setViewportSize({ width: 390, height: 844 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await captura(page, 'issue-77-edicao-mobile.png')
  } finally {
    await contextoVisitante.close()
  }
})

function cnpjFicticio() {
  const numeros = Array.from({ length: 12 }, () => randomInt(10))
  for (const pesos of [[5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]]) {
    const resto = numeros.reduce((total, numero, indice) => total + numero * pesos[indice], 0) % 11
    numeros.push(resto < 2 ? 0 : 11 - resto)
  }
  return numeros.join('')
}

async function captura(page, nome, { fullPage = true } = {}) {
  const path = test.info().outputPath(nome)
  await page.screenshot({ path, fullPage })
  await test.info().attach(nome, { path, contentType: 'image/png' })
}

function botaoEnquadrar(modal) {
  return modal.getByRole('button', { name: 'Ajustar enquadramento da foto 1', exact: true })
}

async function abrirEnquadramento(modal) {
  await botaoEnquadrar(modal).click()
  const area = modal.getByRole('group', { name: 'Enquadramento da foto 1', exact: true })
  await expect(area).toHaveAttribute('aria-busy', 'false')
  return area
}

async function arrastarFoto(page, area, sentido) {
  const { x, y, width, height } = await area.boundingBox()
  const centroX = x + width / 2
  const centroY = y + height / 2
  await page.mouse.move(centroX, centroY)
  await page.mouse.down()
  await page.mouse.move(centroX + sentido * width, centroY, { steps: 8 })
  await page.mouse.up()
}

function modeloTermo(nome) {
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << >> >>',
  ]
  let conteudo = '%PDF-1.4\n'
  const offsets = []
  for (const [indice, objeto] of objetos.entries()) {
    offsets.push(conteudo.length)
    conteudo += `${indice + 1} 0 obj\n${objeto}\nendobj\n`
  }
  const inicioXref = conteudo.length
  const registros = offsets.map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`)
  conteudo += `xref\n0 4\n0000000000 65535 f \n${registros.join('')}`
  conteudo += `trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n${inicioXref}\n%%EOF\n`
  return { name: nome, mimeType: 'application/pdf', buffer: Buffer.from(conteudo, 'ascii') }
}

async function cargaSemanal(page, horas) {
  const slider = page.getByRole('slider', { name: /Carga horária semanal/ })
  await slider.focus()
  await slider.press('Home')
  for (let hora = 1; hora < horas; hora += 1) await slider.press('ArrowRight')
}

async function editarCampo(page, botao, campo, valor) {
  await page.getByRole('button', { name: botao }).click()
  const dialogo = page.getByRole('dialog')
  await dialogo.getByLabel(campo, { exact: true }).fill(valor)
  await dialogo.getByRole('button', { name: 'Confirmar', exact: true }).click()
}

test('cadastro de ONG mascara telefone e atualiza a checklist da senha ao digitar', async ({ page }) => {
  await page.goto('/cadastro/organizacao')
  const telefone = page.getByLabel('Telefone', { exact: true })
  await telefone.pressSequentially('6199999000012345')
  await expect(telefone).toHaveValue('(61) 99999-0000')
  await telefone.press('ControlOrMeta+A')
  await telefone.press('Backspace')
  await telefone.pressSequentially('6133334444')
  await expect(telefone).toHaveValue('(61) 3333-4444')
  const senha = page.getByLabel('Senha', { exact: true })
  const regras = page.getByRole('list', { name: 'Requisitos da senha' }).getByRole('listitem')
  await senha.fill('abcdefgh')
  await expect(regras.filter({ hasText: 'Pendente:' })).toHaveCount(3)
  await senha.pressSequentially('A1!')
  await expect(regras.filter({ hasText: 'Atendido:' })).toHaveCount(5)
  await senha.pressSequentially(' ')
  await expect(regras.filter({ hasText: 'Sem espaços' })).toContainText('Pendente:')
  await senha.press('Backspace')
  await expect(regras.filter({ hasText: 'Atendido:' })).toHaveCount(5)
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
})

test('cadastra projeto social com CPF, mantém o tipo institucional e reserva os contatos', async ({ page, request, ambiente }) => {
  const email = `projeto-${randomUUID()}@example.com`
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/cadastro/projeto-social')
  await page.getByLabel('Nome do projeto', { exact: true }).fill('Projeto Leitura Comunitária')
  await page.getByLabel('CPF do responsável', { exact: true }).fill(cpfFicticio())
  await page.getByLabel('Responsável', { exact: true }).fill('Ana da Comunidade')
  await page.getByLabel('Endereço', { exact: true }).fill('Rua Comunitária, Brasília, DF')
  await page.getByLabel('Área de atuação', { exact: true }).selectOption({ label: 'Educação' })
  await page.getByLabel('E-mail', { exact: true }).fill(email)
  await page.getByLabel('Telefone', { exact: true }).fill('61999990000')
  await page.getByLabel('Senha', { exact: true }).fill(ambiente.senha)
  await page.getByRole('checkbox').check()
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
  await captura(page, 'cadastro-projeto-social.png')
  const enviado = page.waitForResponse(response => response.url().endsWith('/api/v1/projetos-sociais') && response.request().method() === 'POST')
  await page.getByRole('button', { name: 'Cadastrar projeto social', exact: true }).click()
  const cadastro = await enviado
  expect(cadastro.status()).toBe(201)
  const projeto = await cadastro.json()
  ambiente.criados.push(projeto.id)
  expect(projeto.tipo).toBe('PROJETO_SOCIAL')
  await expect(page.getByRole('heading', { name: 'Cadastro concluído' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ir para o login' })).toHaveAttribute('href', '/login/projeto-social')
  const login = await request.post(`${api}/api/v1/auth/login`, { data: { email, senha: ambiente.senha } })
  expect(login.status()).toBe(200)
  const sessao = await login.json()
  await page.evaluate(({ access_token, expires_at }) => {
    sessionStorage.setItem('volunja:session', JSON.stringify({ access_token, expires_at }))
  }, sessao)
  await page.goto('/organizacao/perfil')
  await expect(page.getByText('Projeto social', { exact: true })).toBeVisible()
  await expect(page.getByText('CPF do responsável', { exact: true })).toBeVisible()
  await expect(page.getByLabel('CNPJ')).toHaveCount(0)
  await page.reload()
  await expect(page.getByText('Projeto social', { exact: true })).toBeVisible()
  const publico = await request.get(`${api}/api/v1/organizacoes/${projeto.id}`)
  expect(publico.status()).toBe(200)
  for (const reservado of ['cpf_responsavel', 'responsavel', 'telefone', 'email'])
    expect(await publico.json()).not.toHaveProperty(reservado)
  await page.setViewportSize({ width: 360, height: 900 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await captura(page, 'perfil-projeto-social-mobile.png')
})

test('cadastro e perfil persistem no MySQL e isolam dois voluntários', async ({ page, request, ambiente }) => {
  const email = `voluntario-${randomUUID()}@example.com`
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/cadastro/voluntario')
  await page.getByLabel('Nome completo').fill('Ana Teste de Integração')
  await page.getByLabel('CPF', { exact: true }).fill(cpfFicticio())
  await page.getByLabel('E-mail', { exact: true }).fill(email)
  await page.getByLabel('Telefone', { exact: true }).fill('(61) 99999-0000')
  await page.getByLabel('Cidade', { exact: true }).fill('Brasília')
  await page.getByLabel('Estado', { exact: true }).selectOption('DF')
  await page.getByLabel('Senha', { exact: true }).fill(ambiente.senha)
  await page.getByRole('checkbox').check()
  await captura(page, 'cadastro-voluntario-dados.png')
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'O que move você?' })).toBeVisible()
  await page.getByRole('checkbox', { name: 'Educação', exact: true }).click()
  await captura(page, 'cadastro-voluntario-interesses.png')
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Quando você pode ajudar?' })).toBeVisible()
  await page.getByRole('checkbox', { name: 'Segunda, Manhã', exact: true }).click()
  await page.getByRole('checkbox', { name: 'Sábado, Tarde', exact: true }).click()
  await cargaSemanal(page, 6)
  await captura(page, 'cadastro-voluntario-disponibilidade.png')
  const cadastro = page.waitForResponse((response) => response.url().endsWith('/api/v1/voluntarios') && response.request().method() === 'POST')
  await page.getByRole('button', { name: 'Criar conta de voluntário' }).click()
  const resposta = await cadastro
  expect(resposta.status()).toBe(201)
  const sessao = await resposta.json()
  ambiente.criados.push(sessao.usuario.id)
  await expect(page).toHaveURL(/\/voluntario$/)
  await expect(page.getByText('Localização: Brasília / DF')).toBeVisible()
  await page.getByRole('link', { name: 'Editar meu perfil' }).click()
  await expect(page.getByRole('heading', { name: 'Ana Teste de Integração', exact: true })).toBeVisible()
  await editarCampo(page, /^Editar Nome:/, 'Nome completo', 'Ana Silva Teste')
  await editarCampo(page, /^Editar Telefone:/, 'Telefone (opcional)', '(61) 98888-0000')
  await editarCampo(page, /^Editar Onde mora:/, 'Cidade (opcional)', 'Gama')
  await editarCampo(page, 'Adicionar biografia', 'Biografia (opcional)', 'Quero apoiar atividades de educação e cuidado com o meio ambiente.')
  await expect(page.getByRole('checkbox', { name: 'Educação', exact: true })).toBeChecked()
  await page.getByRole('checkbox', { name: 'Meio ambiente', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Segunda, Manhã', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Sábado, Tarde', exact: true })).toBeChecked()
  await cargaSemanal(page, 4)
  await page.getByRole('button', { name: 'Salvar alterações' }).click()
  await expect(page.getByText('Perfil atualizado com sucesso.')).toBeVisible()
  await captura(page, 'perfil-voluntario-salvo.png')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Ana Silva Teste', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Editar Onde mora: Gama, DF', exact: true })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Sábado, Tarde', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Segunda, Tarde', exact: true })).not.toBeChecked()
  const acessibilidade = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(acessibilidade.violations).toEqual([])
  await page.setViewportSize({ width: 360, height: 900 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await captura(page, 'perfil-voluntario-celular.png')

  const outro = await request.post(`${api}/api/v1/voluntarios`, { data: {
    nome_completo: 'Outro Voluntário Teste', email: `outro-${randomUUID()}@example.com`,
    identificacao: cpfFicticio(), password: ambiente.senha, consentimento_termos: true,
  } })
  expect(outro.status()).toBe(201)
  const outraSessao = await outro.json()
  ambiente.criados.push(outraSessao.usuario.id)
  const headers = { Authorization: `Bearer ${sessao.access_token}` }
  const consulta = await request.get(`${api}/api/v1/voluntarios/me?id=${outraSessao.usuario.id}`, { headers })
  const perfil = await consulta.json()
  expect(perfil.id).toBe(sessao.usuario.id)
  expect(perfil.telefone).toBe('61988880000')
  expect(perfil.disponibilidades).toEqual(['DIA:SEGUNDA', 'DIA:SABADO', 'PERIODO:MANHA', 'PERIODO:TARDE', 'CARGA_HORARIA:4'])
  const faixas = [{ dia: 'SEGUNDA', periodo: 'MANHA' }, { dia: 'SABADO', periodo: 'TARDE' }]
  expect(perfil.disponibilidade_semanal).toEqual(faixas)
  const legado = await request.put(`${api}/api/v1/voluntarios/me`, {
    headers, data: { biografia: 'Atualização pelo cliente antigo.', disponibilidades: perfil.disponibilidades },
  })
  expect(legado.status()).toBe(200)
  expect((await legado.json()).disponibilidade_semanal).toEqual(faixas)
  const invalida = await request.put(`${api}/api/v1/voluntarios/me`, {
    headers, data: { biografia: 'Não salvar.', disponibilidades: ['CARGA_HORARIA:999', 'DIA:FERIADO'] },
  })
  expect(invalida.status()).toBe(422)
  expect((await (await request.get(`${api}/api/v1/voluntarios/me`, { headers })).json()).biografia).toBe('Atualização pelo cliente antigo.')
  expect(perfil).not.toHaveProperty('senha_hash')
  const atualizacao = await request.put(`${api}/api/v1/voluntarios/me?id=${outraSessao.usuario.id}`, {
    headers, data: { cidade: 'Gama' },
  })
  expect(atualizacao.status()).toBe(200)
  const outroPerfil = await request.get(`${api}/api/v1/voluntarios/me`, {
    headers: { Authorization: `Bearer ${outraSessao.access_token}` },
  })
  expect((await outroPerfil.json()).cidade).toBeNull()
  expect((await request.get(`${api}/api/v1/voluntarios/me`)).status()).toBe(401)
  expect((await request.put(`${api}/api/v1/voluntarios/me`, { headers: ambiente.headers, data: {} })).status()).toBe(403)
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.getByRole('link', { name: 'Voltar para minha área' }).click()
  await expect(page.getByText('Olá, Ana Silva Teste.')).toBeVisible()
  await page.getByRole('button', { name: 'Sair' }).click()
  await expect(page).toHaveURL(/\/login$/)
  expect(await page.evaluate(() => sessionStorage.getItem('volunja:session'))).toBeNull()
})

test('contas persistentes em duas abas mantêm a identidade ao editar, restaurar e sair', async ({ page, context, request, ambiente }) => {
  const contas = []
  for (const nome of ['Conta Ana Teste', 'Conta Bruno Teste']) {
    const resposta = await request.post(`${api}/api/v1/voluntarios`, { data: {
      nome_completo: nome, email: `abas-${randomUUID()}@example.com`,
      identificacao: cpfFicticio(), password: ambiente.senha, consentimento_termos: true,
    } })
    expect(resposta.status()).toBe(201)
    const sessao = await resposta.json()
    contas.push(sessao)
    ambiente.criados.push(sessao.usuario.id)
  }
  // Este cenário exercita sessões. O limite do proxy tem seu próprio teste.
  await context.route('**/api/v1/auth/login', async route => {
    const resposta = await route.fetch({ url: `${api}/api/v1/auth/login` })
    await route.fulfill({ response: resposta })
  })
  async function entrar(aba, conta) {
    await aba.goto('/login')
    await aba.getByLabel('E-mail', { exact: true }).fill(conta.usuario.email)
    await aba.getByLabel('Senha', { exact: true }).fill(ambiente.senha)
    await aba.getByRole('checkbox', { name: 'Manter conectado' }).check()
    await aba.getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(aba.getByText(`Olá, ${conta.usuario.nome}.`, { exact: true })).toBeVisible()
  }

  await page.setViewportSize({ width: 1280, height: 900 })
  const temporaria = await context.newPage()
  await temporaria.goto('/login')
  await entrar(page, contas[0])
  const lembrada = await page.evaluate(() => localStorage.getItem('volunja:session'))
  await temporaria.getByLabel('E-mail', { exact: true }).fill(contas[1].usuario.email)
  await temporaria.getByLabel('Senha', { exact: true }).fill(ambiente.senha)
  await expect(temporaria.getByRole('checkbox', { name: 'Manter conectado' })).not.toBeChecked()
  await temporaria.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(temporaria.getByText('Olá, Conta Bruno Teste.', { exact: true })).toBeVisible()
  expect(await temporaria.evaluate(() => localStorage.getItem('volunja:session'))).toBe(lembrada)
  await temporaria.reload()
  await expect(temporaria.getByText('Olá, Conta Bruno Teste.', { exact: true })).toBeVisible()
  await temporaria.getByRole('button', { name: 'Sair', exact: true }).click()
  expect(await temporaria.evaluate(() => localStorage.getItem('volunja:session'))).toBe(lembrada)
  await temporaria.close()
  const outra = await context.newPage()
  await outra.setViewportSize({ width: 1280, height: 900 })
  await outra.goto('/voluntario')
  await expect(outra.getByText('Olá, Conta Ana Teste.', { exact: true })).toBeVisible()
  await outra.getByRole('button', { name: 'Sair', exact: true }).click()
  await entrar(outra, contas[1])

  await expect(page.getByRole('link', { name: 'Minha conta', exact: true })).toHaveText('CA')
  await page.getByRole('link', { name: 'Editar meu perfil', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Conta Ana Teste', exact: true })).toBeVisible()
  await editarCampo(page, /^Editar Nome:/, 'Nome completo', 'Ana Atualizada Teste')
  await page.getByRole('button', { name: 'Salvar alterações', exact: true }).click()
  await expect(page.getByText('Perfil atualizado com sucesso.')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Ana Atualizada Teste', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Minha conta', exact: true })).toHaveText('AA')
  const atualizada = await request.get(`${api}/api/v1/voluntarios/me`, {
    headers: { Authorization: `Bearer ${contas[0].access_token}` },
  })
  expect((await atualizada.json()).nome).toBe('Ana Atualizada Teste')
  const preservada = await request.get(`${api}/api/v1/voluntarios/me`, {
    headers: { Authorization: `Bearer ${contas[1].access_token}` },
  })
  expect((await preservada.json()).nome).toBe('Conta Bruno Teste')

  await page.getByRole('button', { name: 'Sair', exact: true }).click()
  await page.reload()
  await expect(page).toHaveURL(/\/login$/)
  await outra.reload()
  await expect(outra.getByText('Olá, Conta Bruno Teste.', { exact: true })).toBeVisible()
  await outra.getByRole('button', { name: 'Sair', exact: true }).click()
  expect(await outra.evaluate(() => localStorage.getItem('volunja:session'))).toBeNull()
  await outra.close()
})

test('publicação mostra erros por campo e salva local longo, carga decimal e encontros', async ({ page, request, ambiente, browser }) => {
  const cadastro = await request.post(`${api}/api/v1/admin/usuarios`, { headers: ambiente.headers, data: {
    perfil: 'ORGANIZACAO', nome: 'ONG Integração Teste', email: `ong-${randomUUID()}@example.com`,
    senha: ambiente.senha, razao_social: 'ONG Integração Teste', cnpj: cnpjFicticio(),
    area_atuacao: 'Educação', endereco: 'Brasília, Distrito Federal', responsavel: 'Responsável Teste',
    telefone: '61999990000',
  } })
  expect(cadastro.status()).toBe(201)
  const conta = await cadastro.json()
  ambiente.criados.push(conta.id)
  const login = await request.post(`${api}/api/v1/auth/login`, { data: { email: conta.email, senha: ambiente.senha } })
  expect(login.status()).toBe(200)
  const sessao = await login.json()
  await page.goto('/login')
  // Sessão emitida pela API real; a página revalida o JWT em /auth/me.
  await page.evaluate(({ access_token, expires_at }) => {
    sessionStorage.setItem('volunja:session', JSON.stringify({ access_token, expires_at }))
  }, sessao)
  await page.setViewportSize({ width: 1280, height: 1050 })
  await page.goto('/vagas')
  await page.getByRole('button', { name: 'Publicar vaga', exact: true }).click()
  const modal = page.getByRole('dialog')
  await modal.getByRole('button', { name: 'Publicar vaga', exact: true }).click()
  await expect(page.getByLabel(/Título da vaga/)).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByLabel(/Título da vaga/)).toBeFocused()
  await expect(page.getByLabel(/Local ou atividade remota/)).toHaveAccessibleDescription('Use pelo menos 3 caracteres.')
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
  await captura(page, 'vagas-erros-por-campo.png')
  const titulo = `Oficina Teste ${randomUUID().slice(0, 8)}`
  await page.getByLabel(/Título da vaga/).fill(titulo)
  await page.getByLabel(/Descrição/).fill('Leitura compartilhada com a comunidade.')
  await page.getByLabel(/Atividades do voluntário/).fill('Organizar livros e apoiar as atividades de leitura.')
  await page.getByLabel(/Causa/).selectOption({ label: 'Educação' })
  const local = 'Centro comunitário, Brasília. '.repeat(10).trim()
  expect(local.length).toBeGreaterThan(200)
  await page.getByLabel(/Local ou atividade remota/).fill(local)
  await page.getByLabel(/Carga horária \(horas\)/).fill('1.25')
  await page.getByLabel(/Número de vagas/).fill('10')
  await page.getByLabel('Data de início do encontro 1').fill('2026-11-16')
  await page.getByLabel('Hora de início do encontro 1').fill('09:00')
  await page.getByLabel('Data de término do encontro 1').fill('2026-11-16')
  await page.getByLabel('Hora de término do encontro 1').fill('10:15')
  await page.getByRole('button', { name: 'Adicionar encontro' }).click()
  await page.getByLabel('Data de início do encontro 2').fill('2026-11-17')
  await page.getByLabel('Hora de início do encontro 2').fill('09:00')
  await page.getByLabel('Data de término do encontro 2').fill('2026-11-17')
  await page.getByLabel('Hora de término do encontro 2').fill('10:15')
  await page.getByLabel(/Carga horária \(horas\)/).scrollIntoViewIfNeeded()
  await captura(page, 'vagas-limites-e-encontros.png')
  await modal.getByRole('button', { name: 'Publicar vaga', exact: true }).click()
  await expect(page.getByRole('heading', { name: titulo })).toBeVisible()
  await page.reload()
  const vaga = page.getByRole('article').filter({ has: page.getByRole('heading', { name: titulo }) })
  await expect(vaga).toContainText(local)
  await vaga.getByRole('link', { name: titulo, exact: true }).click()
  await expect(page.getByRole('heading', { name: titulo, exact: true })).toBeVisible()
  await expect(page.getByText('1,25 h por encontro', { exact: true })).toBeVisible()
  const encontros = page.getByRole('list', { name: 'Encontros da vaga' }).getByRole('listitem')
  await expect(encontros).toHaveCount(2)
  await expect(encontros.nth(0).locator('time')).toHaveAttribute('datetime', /2026-11-16T12:00:00/)
  await expect(encontros.nth(1).locator('time')).toHaveAttribute('datetime', /2026-11-17T12:00:00/)
  await expect(encontros.nth(0)).toContainText('09:00')
  await expect(encontros.nth(0)).toContainText('10:15')
  await expect(encontros.nth(1)).toContainText('10:15')
  await captura(page, 'vaga-publicada.png')
  const publico = await browser.newContext()
  try {
    const visitante = await publico.newPage()
    await visitante.goto(new URL('/vagas', page.url()).href)
    await expect(visitante.getByRole('heading', { name: titulo })).toBeVisible()
    await expect(visitante.getByRole('button', { name: 'Publicar vaga', exact: true })).toHaveCount(0)
  } finally {
    await publico.close()
  }

  await page.goto('/organizacao')
  await page.getByRole('link', { name: 'Minhas vagas' }).click()
  const linha = page.getByRole('row', { name: titulo, exact: true })
  await expect(linha).toContainText('Aberta')
  await expect(linha).toContainText(local)
  await expect(linha.getByText('0', { exact: true })).toBeVisible()
  await linha.locator('summary').click()
  await expect(linha.getByText('Leitura compartilhada com a comunidade.')).toBeVisible()
})

test('salva rascunho incompleto, protege edição em duas abas e edita mídia da vaga publicada', async ({
  browser,
  page,
  request,
  ambiente,
}) => {
  const cadastro = await request.post(`${api}/api/v1/admin/usuarios`, {
    headers: ambiente.headers,
    data: {
      perfil: 'ORGANIZACAO',
      nome: 'ONG Rascunhos Teste',
      email: `rascunhos-${randomUUID()}@example.com`,
      senha: ambiente.senha,
      razao_social: 'ONG Rascunhos Teste',
      cnpj: cnpjFicticio(),
      area_atuacao: 'Educação',
      endereco: 'Brasília, Distrito Federal',
      responsavel: 'Responsável Teste',
      telefone: '61999990000',
    },
  })
  expect(cadastro.status()).toBe(201)
  const conta = await cadastro.json()
  ambiente.criados.push(conta.id)

  const login = await request.post(`${api}/api/v1/auth/login`, {
    data: { email: conta.email, senha: ambiente.senha },
  })
  expect(login.status()).toBe(200)
  const { access_token, expires_at } = await login.json()
  await page.context().addInitScript(sessao => {
    sessionStorage.setItem('volunja:session', JSON.stringify(sessao))
  }, { access_token, expires_at })

  const titulo = `Rascunho de oficina ${randomUUID().slice(0, 8)}`
  const data = '2099-11-16'
  const modal = page.getByRole('dialog')

  const rascunho = await test.step('Salvar a galeria, o termo e o encontro incompleto', async () => {
    await page.goto('/organizacao/vagas')
    await page.getByRole('link', { name: 'Publicar vaga', exact: true }).click()
    await modal.getByLabel('Título da vaga', { exact: true }).fill(titulo)
    await modal.getByLabel('Data de início do encontro 1', { exact: true }).fill(data)
    const fotos = [
      {
        name: 'comunidade.jpg',
        mimeType: 'image/jpeg',
        buffer: await readFile(new URL('../public/design/home-hero.jpg', import.meta.url)),
      },
      {
        name: 'oficina.jpg',
        mimeType: 'image/jpeg',
        buffer: await readFile(new URL('../public/design/detalhe-imgImagemDaVaga.png', import.meta.url)),
      },
    ]
    await modal.getByLabel('Fotos da atividade', { exact: true }).setInputFiles(fotos)
    await modal.getByRole('button', { name: 'Definir foto 2 como capa' }).click()
    const galeria = modal.getByRole('list', { name: 'Ordem das fotos da vaga' })
    await expect(galeria.getByRole('listitem').first()).toContainText('oficina.jpg')
    const capa = botaoEnquadrar(modal).locator('img')
    await expect(capa).toHaveJSProperty('complete', true)
    const area = await abrirEnquadramento(modal)
    const zoom = modal.getByRole('group', { name: 'Zoom da foto 1', exact: true })
    await area.hover()
    await page.mouse.wheel(0, -325)
    await expect(zoom).toContainText('165%')
    await page.mouse.wheel(0, 325)
    await expect(zoom).toContainText('100%')
    await page.mouse.wheel(0, -325)
    await expect(zoom).toContainText('165%')
    await arrastarFoto(page, area, 1)
    await modal.getByRole('button', { name: 'Concluir', exact: true }).click()
    await expect(capa).toHaveCSS('object-position', '0% 50%')
    await modal.getByRole('button', { name: 'Adicionar documento exigido' }).click()
    await modal.getByLabel('Tipo do documento 1', { exact: true }).selectOption('TERMO')
    await modal.getByLabel('Orientação para o documento 1', { exact: true }).fill('Assine o termo.')
    await modal.getByLabel('Documento 1 obrigatório', { exact: true }).uncheck()
    await modal.getByLabel('Anexar PDF do termo 1', { exact: true }).setInputFiles(
      modeloTermo('modelo-inicial.pdf'),
    )

    const resposta = page.waitForResponse(response =>
      response.request().method() === 'POST' && response.url().endsWith('/vagas/rascunhos'),
    )
    await modal.getByRole('button', { name: 'Salvar rascunho', exact: true }).click()
    const resultado = await resposta
    expect(resultado.status()).toBe(201)
    const salvo = await resultado.json()
    expect(salvo.dados.fotos).toHaveLength(2)
    expect(salvo.dados.enquadramento_fotos[salvo.dados.fotos[0]]).toEqual({
      x: 0, y: 50, zoom: 1.649,
    })
    const termo = salvo.dados.documentos_exigidos[0]
    expect(termo).toMatchObject({
      tipo: 'TERMO',
      obrigatorio: false,
      orientacao: 'Assine o termo.',
      modelo: { nome: 'modelo-inicial.pdf', formato: 'application/pdf' },
    })
    await expect(modal.getByRole('status')).toContainText('Rascunho salvo em')
    expect((await request.get(`${api}/api/v1/vagas/${salvo.id}`)).status()).toBe(404)
    expect((await request.get(`${api}${salvo.dados.fotos[0]}`)).status()).toBe(404)
    expect((await request.get(`${api}${termo.modelo_url}`)).status()).toBe(404)
    return salvo
  })

  await test.step('Reabrir pelo painel e preservar a versão salva em outra aba', async () => {
    await page.goto('/organizacao/vagas')
    await page.getByRole('button', { name: 'Rascunhos', exact: true }).click()
    const linha = page.getByRole('row', { name: titulo })
    await expect(linha.locator('time')).toBeVisible()
    await captura(page, 'rascunhos-no-painel.png')
    await linha.getByRole('link', { name: 'Editar rascunho' }).click()
    await expect(modal.getByLabel('Data de início do encontro 1')).toHaveValue(data)
    const capa = botaoEnquadrar(modal).locator('img')
    await expect.poll(() => capa.evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
    await expect(capa).toHaveCSS('object-position', '0% 50%')
    await expect(modal.getByText(/modelo-inicial\.pdf/)).toBeVisible()
    const download = page.waitForEvent('download')
    await modal.getByRole('button', { name: 'Baixar modelo 1', exact: true }).click()
    expect((await download).suggestedFilename()).toBe('modelo-inicial.pdf')

    const desktop = page.viewportSize()
    await page.setViewportSize({ width: 390, height: 844 })
    const area = await abrirEnquadramento(modal)
    const zoom = modal.getByRole('group', { name: 'Zoom da foto 1', exact: true })
    await modal.getByRole('button', { name: 'Aumentar zoom da foto 1', exact: true }).click()
    await expect(zoom).toContainText('175%')
    await modal.getByRole('button', { name: 'Diminuir zoom da foto 1', exact: true }).click()
    await expect(zoom).toContainText('165%')
    await expect
      .poll(() => modal.evaluate(dialogo => dialogo.scrollWidth <= dialogo.clientWidth))
      .toBe(true)
    await area.scrollIntoViewIfNeeded()
    await captura(page, 'edicao-midia-mobile.png')
    await area.press('Escape')
    await expect(botaoEnquadrar(modal)).toBeFocused()
    await page.setViewportSize(desktop)

    const outra = await page.context().newPage()
    try {
      await outra.goto(page.url())
      const editor = outra.getByRole('dialog')
      await editor.getByLabel('Descrição', { exact: true }).fill('Descrição salva pela outra aba.')
      const alteracao = outra.waitForResponse(response =>
        response.request().method() === 'PATCH' && response.url().endsWith(`/rascunhos/${rascunho.id}`),
      )
      await editor.getByRole('button', { name: 'Salvar rascunho', exact: true }).click()
      expect((await alteracao).status()).toBe(200)

      await modal.getByLabel('Descrição', { exact: true }).fill('Alteração ainda aberta nesta aba.')
      await modal.getByRole('button', { name: 'Salvar rascunho', exact: true }).click()
      await expect(modal.getByRole('alert')).toContainText('alterado em outra aba')
      await expect(modal.getByLabel('Descrição', { exact: true })).toHaveValue('Alteração ainda aberta nesta aba.')
      await modal.getByRole('button', { name: 'Carregar versão salva' }).click()
      await expect(modal.getByLabel('Descrição', { exact: true })).toHaveValue('Descrição salva pela outra aba.')
    } finally {
      await outra.close()
    }
  })

  await test.step('Concluir as informações e tornar a mesma vaga pública', async () => {
    const campos = [
      ['Atividades do voluntário', 'Apoiar a oficina de leitura da comunidade.'],
      ['Local ou atividade remota', 'Biblioteca comunitária'],
      ['Carga horária (horas)', '3'],
      ['Número de vagas', '2'],
      ['Hora de início do encontro 1', '09:00'],
      ['Data de término do encontro 1', data],
      ['Hora de término do encontro 1', '12:00'],
      ['Nome do documento 1', 'Termo de participação'],
    ]
    for (const [rotulo, valor] of campos) {
      await modal.getByLabel(rotulo, { exact: true }).fill(valor)
    }
    await modal.getByLabel('Causa', { exact: true }).selectOption({ label: 'Educação' })
    await modal.getByLabel('Trocar PDF do termo 1', { exact: true }).setInputFiles(
      modeloTermo('modelo-atualizado.pdf'),
    )

    const publicacao = page.waitForResponse(response =>
      response.request().method() === 'POST' && response.url().endsWith(`/rascunhos/${rascunho.id}/publicar`),
    )
    await modal.getByRole('button', { name: 'Publicar vaga', exact: true }).click()
    expect((await publicacao).status()).toBe(200)
    const publica = await request.get(`${api}/api/v1/vagas/${rascunho.id}`)
    expect(publica.status()).toBe(200)
    expect(await publica.json()).toMatchObject({
      id: rascunho.id,
      titulo,
      status: 'ABERTA',
      fotos: rascunho.dados.fotos,
      foto_capa: rascunho.dados.fotos[0],
      documentos_exigidos: [
        {
          id: rascunho.dados.documentos_exigidos[0].id,
          nome: 'Termo de participação',
          orientacao: 'Assine o termo.',
          obrigatorio: false,
          modelo: { nome: 'modelo-atualizado.pdf' },
        },
      ],
    })
    await expect(modal).toHaveCount(0)
    await expect(page.getByRole('heading', { name: titulo, exact: true })).toBeVisible()
  })

  await test.step('Ver a galeria publicada e baixar o termo atualizado', async () => {
    await page.goto(`/vagas/${rascunho.id}`)
    const capa = page.getByRole('img', { name: `Atividade de voluntariado: ${titulo}` })
    await expect.poll(() => capa.evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
    await expect(capa).toHaveCSS('object-position', '0% 50%')
    await page.getByRole('button', { name: 'Ver as 2 fotos' }).click()
    const galeria = page.getByRole('dialog')
    await expect(galeria.getByRole('img')).toHaveAttribute('src', rascunho.dados.fotos[0])
    await galeria.getByRole('button', { name: 'Próxima' }).click()
    await expect(galeria.getByRole('img')).toHaveAttribute('src', rascunho.dados.fotos[1])
    await page.keyboard.press('Escape')
    await expect(page.getByText('Assine o termo.', { exact: true })).toBeVisible()
    const download = page.waitForEvent('download')
    await page.getByRole('link', { name: 'Baixar modelo', exact: true }).click()
    expect((await download).suggestedFilename()).toBe('modelo-atualizado.pdf')
    await captura(page, 'galeria-e-termo-publicados.png')
  })

  await test.step('Editar a galeria e trocar o PDF pelo painel de vagas publicadas', async () => {
    await page.goto('/organizacao/vagas')
    await page.getByRole('button', { name: `Editar ${titulo}`, exact: true }).click()
    await expect(modal).toHaveAccessibleName('Editar vaga')
    await expect(modal.getByText(/modelo-atualizado\.pdf/)).toBeVisible()
    const tituloEditado = 'Oficina de leitura comunitária'
    await modal.getByLabel('Título da vaga', { exact: true }).fill(tituloEditado)
    await modal.getByRole('button', { name: 'Remover foto 1', exact: true }).click()
    await modal.getByLabel('Fotos da atividade', { exact: true }).setInputFiles({
      name: 'atividade.jpg',
      mimeType: 'image/jpeg',
      buffer: await readFile(new URL('../public/design/detalhe-imgImagemDaVaga1.png', import.meta.url)),
    })
    await modal.getByRole('button', { name: 'Definir foto 2 como capa' }).click()
    const area = await abrirEnquadramento(modal)
    await area.hover()
    await page.mouse.wheel(0, -325)
    await expect(modal.getByRole('group', { name: 'Zoom da foto 1', exact: true }))
      .toContainText('165%')
    await arrastarFoto(page, area, -1)
    await modal.getByRole('button', { name: 'Concluir', exact: true }).click()
    await modal.getByLabel('Trocar PDF do termo 1', { exact: true }).setInputFiles(
      modeloTermo('termo-de-participacao.pdf'),
    )

    const edicao = page.waitForResponse(response =>
      response.request().method() === 'PUT' && response.url().endsWith(`/vagas/${rascunho.id}`),
    )
    await modal.getByRole('button', { name: 'Salvar alterações', exact: true }).click()
    const salva = await edicao
    expect(salva.status(), await salva.text()).toBe(200)
    await expect(page.getByText('Alterações salvas.', { exact: true })).toBeVisible()

    const publica = await (await request.get(`${api}/api/v1/vagas/${rascunho.id}`)).json()
    expect(publica.titulo).toBe(tituloEditado)
    expect(publica.fotos).toEqual([publica.foto_capa, rascunho.dados.fotos[1]])
    expect(publica.enquadramento_fotos[publica.foto_capa]).toEqual({
      x: 100, y: 50, zoom: 1.649,
    })
    expect(publica.documentos_exigidos[0]).toMatchObject({
      id: rascunho.dados.documentos_exigidos[0].id,
      modelo: { nome: 'termo-de-participacao.pdf' },
    })
    expect((await request.get(`${api}${publica.foto_capa}`)).status()).toBe(200)
    expect((await request.get(`${api}${rascunho.dados.fotos[0]}`)).status()).toBe(404)

    await page.getByRole('button', { name: `Editar ${tituloEditado}`, exact: true }).click()
    await expect(botaoEnquadrar(modal).locator('img')).toHaveCSS('object-position', '100% 50%')
    await expect(modal.getByText(/termo-de-participacao\.pdf/)).toBeVisible()
    await page.setViewportSize({ width: 1440, height: 1450 })
    await abrirEnquadramento(modal)
    await modal.getByRole('button', { name: 'Salvar alterações', exact: true })
      .scrollIntoViewIfNeeded()
    await captura(page, 'review-108-editar-vaga.png')

    const visitante = await browser.newPage({ viewport: { width: 1440, height: 1660 } })
    try {
      await visitante.goto(new URL(`/vagas/${rascunho.id}`, page.url()).href)
      const capa = visitante.getByRole('img', { name: `Atividade de voluntariado: ${tituloEditado}` })
      await expect.poll(() => capa.evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
      await expect(capa).toHaveCSS('object-position', '100% 50%')
      await expect(capa).toHaveCSS('transform', 'matrix(1.649, 0, 0, 1.649, 0, 0)')
      await expect.poll(() => capa.evaluate(img => {
        const moldura = img.parentElement
        return moldura.offsetWidth / moldura.offsetHeight
      })).toBeCloseTo(16 / 9, 2)
      const download = visitante.waitForEvent('download')
      await visitante.getByRole('link', { name: 'Baixar modelo', exact: true }).click()
      expect((await download).suggestedFilename()).toBe('termo-de-participacao.pdf')
      await captura(visitante, 'review-108-vaga-publica.png', { fullPage: false })
    } finally {
      await visitante.close()
    }
  })
})
