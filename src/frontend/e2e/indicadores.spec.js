import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { expect } from '@playwright/test'
import { api, test } from './helpers/contas'

test('triagem, capacidade e horas validadas alimentam painéis e histórico reais', async ({ page, context, request, contas }) => {
  // A validação de horas espera o encontro curto terminar (cerca de 46 s).
  test.setTimeout(120000)
  const ong = await contas.criar()
  const voluntario = await contas.criar('VOLUNTARIO')
  const catalogo = await (await request.get(api + '/api/v1/causas')).json()
  const causa = (catalogo.itens ?? catalogo).find(c => c.codigo === 'educacao')
  const titulo = 'Participação ' + randomUUID().slice(0, 8)
  const foto = await request.post(api + '/api/v1/vagas/fotos', { headers: { ...ong.headers, 'Content-Type': 'image/jpeg' }, data: await readFile(new URL('../public/design/home-hero.jpg', import.meta.url)) })
  expect(foto.status()).toBe(201)
  const { url: imagem } = await foto.json()
  // Encontros novos precisam começar no futuro: este começa em 5 s e dura 40 s,
  // o bastante para validar 0,01 h depois de encerrado.
  const inicioCurto = Date.now() + 5000
  const fimCurto = inicioCurto + 40000
  const publicar = await request.post(api + '/api/v1/vagas', { headers: ong.headers, data: {
    titulo, causa_id: causa.id, descricao: 'Atividade comunitária para apoiar o aprendizado.',
    atividades: 'Organizar materiais e apoiar as pessoas participantes.', modalidade: 'PRESENCIAL',
    local: 'Brasília, DF', periodo: 'MANHA', carga_horaria: 2, numero_vagas: 1, fotos: [imagem],
    ocorrencias: [
      { inicio: new Date(inicioCurto).toISOString(), fim: new Date(fimCurto).toISOString() },
      { inicio: '2028-01-03T09:00:00-03:00', fim: '2028-01-03T11:00:00-03:00' },
    ],
  } })
  expect(publicar.status()).toBe(201)
  const vaga = await publicar.json()
  const inscricao = await request.post(api + '/api/v1/vagas/' + vaga.id + '/candidaturas', { headers: voluntario.headers })
  expect(inscricao.status()).toBe(201)
  const candidatura = await inscricao.json()
  const voluntarioPage = await context.newPage()
  await contas.entrar(voluntarioPage, voluntario)
  await contas.entrar(page, ong)
  await new Promise(resolve => setTimeout(resolve, Math.max(0, fimCurto - Date.now() + 1000)))
  await page.goto('/organizacao')
  await expect(page.getByRole('heading', { name: 'Área de Organização' })).toBeVisible()
  const linha = page.getByRole('row', { name: titulo, exact: true })
  await linha.getByRole('link', { name: 'Candidatos', exact: true }).click()
  const pessoa = page.getByRole('article', { name: 'Candidato ' + voluntario.nome })
  await pessoa.getByRole('button', { name: 'Aceitar candidatura', exact: true }).click()
  await expect(page.getByText('1/1 vagas preenchidas · 1 candidaturas')).toBeVisible()
  const respostaVaga = await (await request.get(api + '/api/v1/vagas/' + vaga.id)).json()
  expect(respostaVaga.vagas_restantes).toBe(0)
  expect(respostaVaga.vagas_ocupadas).toBe(1)
  const validacao = pessoa.getByRole('form', { name: 'Validar participação de ' + voluntario.nome })
  await validacao.getByRole('combobox', { name: 'Encontro', exact: true }).selectOption(String(vaga.ocorrencias[0].id))
  await validacao.getByLabel('Horas realizadas').fill('0.01')
  await validacao.getByLabel('Observação (opcional)').fill('Presença conferida no encontro pela equipe responsável.')
  await validacao.getByRole('button', { name: 'Validar horas realizadas' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Participação validada.' })).toBeVisible()
  await expect(pessoa.getByRole('region', { name: 'Horas já validadas' })).toHaveText(/0,01 h/)
  await page.goto('/organizacao')
  const painel = page.getByLabel('Indicadores institucionais')
  await expect(painel.getByText('Horas validadas', { exact: true }).locator('..')).toContainText('0,01 h')
  await expect(painel.getByText('Voluntários aceitos', { exact: true }).locator('..')).toContainText('1')
  await expect(page.getByRole('row', { name: titulo, exact: true })).toContainText('1/1')
  await expect(page.getByRole('row', { name: titulo, exact: true }).getByRole('progressbar')).toHaveAttribute('value', '1')
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
  await page.screenshot({ path: test.info().outputPath('painel-organizacao-desktop.png'), fullPage: true })

  await voluntarioPage.goto('/voluntario')
  await expect(voluntarioPage.getByRole('region', { name: 'Seu impacto' })).toContainText('0,01 h')
  await expect(voluntarioPage.getByRole('heading', { name: titulo, exact: true }).first()).toBeVisible()
  await expect(voluntarioPage.getByRole('region', { name: 'Seu impacto' })).toContainText('1 atividade')
  expect((await new AxeBuilder({ page: voluntarioPage }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
  await voluntarioPage.screenshot({ path: test.info().outputPath('painel-voluntario-desktop.png'), fullPage: true })
  await voluntarioPage.setViewportSize({ width: 360, height: 900 })
  expect(await voluntarioPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect((await new AxeBuilder({ page: voluntarioPage }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
  await voluntarioPage.screenshot({ path: test.info().outputPath('painel-voluntario-mobile.png'), fullPage: true })
  await voluntarioPage.getByRole('region', { name: 'Seu impacto' }).getByRole('link', { name: 'Histórico', exact: true }).click()
  await expect(voluntarioPage.getByRole('heading', { name: 'Histórico e horas', exact: true })).toBeVisible()
  const historico = voluntarioPage.getByRole('article', { name: 'Candidatura ' + candidatura.id })
  await expect(historico).toContainText('0,01 h')
  const downloadEsperado = voluntarioPage.waitForEvent('download')
  await historico.getByRole('button', { name: 'Comprovante da candidatura' }).click()
  const download = await downloadEsperado
  expect(download.suggestedFilename()).toBe(`comprovante-candidatura-${candidatura.id}.pdf`)
  await historico.getByRole('button', { name: 'Cancelar candidatura' }).click()
  await expect(historico).toContainText('Cancelada')
  await expect(historico).toContainText('0,01 h')
  const atualizada = await (await request.get(api + '/api/v1/vagas/' + vaga.id)).json()
  expect(atualizada.vagas_restantes).toBe(1)
  expect(atualizada.vagas_ocupadas).toBe(0)
  await voluntarioPage.screenshot({ path: test.info().outputPath('historico-horas-mobile.png'), fullPage: true })
  await page.goto('/organizacao')
  await page.setViewportSize({ width: 360, height: 900 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
  await page.screenshot({ path: test.info().outputPath('painel-organizacao-mobile.png'), fullPage: true })
  await voluntarioPage.close()
})
