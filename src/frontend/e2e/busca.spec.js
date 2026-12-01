import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { api, test } from './helpers/contas'

test('busca, múltiplas causas, distância e retorno dos detalhes usam a API real', async ({ page, context, request, contas }) => {
  const ong = await contas.criar()
  const catalogo = await (await request.get(api + '/api/v1/causas')).json()
  const causas = catalogo.itens ?? catalogo
  const educacao = causas.find(c => c.codigo === 'educacao')
  const ambiente = causas.find(c => c.codigo === 'meio-ambiente')
  const prefixo = 'Busca ' + randomUUID().slice(0, 8)
  const foto = await request.post(api + '/api/v1/vagas/fotos', {
    headers: { ...ong.headers, 'Content-Type': 'image/jpeg' },
    data: await readFile(new URL('../public/design/home-hero.jpg', import.meta.url)),
  })
  expect(foto.ok()).toBe(true)
  const { url } = await foto.json()
  for (const [indice, causa] of [educacao, ambiente].entries()) {
    const resposta = await request.post(api + '/api/v1/vagas', {
      headers: ong.headers, data: {
        titulo: prefixo + (indice ? ' Ambiente' : ' Educação'),
        descricao: 'Atividade comunitária para apoiar a vizinhança.',
        atividades: 'Organizar materiais e auxiliar as pessoas participantes.',
        causa_id: causa.id, modalidade: 'PRESENCIAL', local: 'Brasília, DF',
        carga_horaria: indice ? 8 : 2.5, periodo: 'MANHA', numero_vagas: 10,
        localizacao: { cidade: 'Brasília', estado: 'DF',
          latitude: indice ? -16.1 : -15.8, longitude: indice ? -48.2 : -47.9 },
        fotos: [url],
        ocorrencias: [{ inicio: '2028-01-08T09:00:00-03:00', fim: '2028-01-08T11:30:00-03:00' }],
      },
    })
    expect(resposta.status()).toBe(201)
  }
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/vagas')
  const busca = page.getByRole('search', { name: 'Buscar no catálogo' })
  await busca.getByRole('searchbox').fill(prefixo)
  await busca.getByRole('button', { name: 'Buscar', exact: true }).click()
  await expect(page.getByRole('article')).toHaveCount(2)
  const filtros = page.getByRole('complementary', { name: 'Filtros' })
  await filtros.getByRole('button', { name: educacao.nome, exact: true }).click()
  await filtros.getByRole('button', { name: ambiente.nome, exact: true }).click()
  await expect(page).toHaveURL(/causa_ids=/)
  await expect(page.getByRole('article')).toHaveCount(2)
  await expect(filtros.getByRole('button', { name: educacao.nome, exact: true })).toHaveAttribute('aria-pressed', 'true')
  await filtros.getByLabel('Até (horas)', { exact: true }).fill('4')
  await expect(page.getByRole('article')).toHaveCount(1)
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: -15.8, longitude: -47.9 })
  await filtros.getByRole('button', { name: 'Usar minha localização' }).click()
  await filtros.getByRole('button', { name: 'Até 5 km' }).click()
  await page.getByLabel('Ordenar vagas').selectOption('proximas')
  const fimDeSemana = filtros.getByRole('checkbox', { name: 'Fim de semana', exact: true })
  await fimDeSemana.check()
  await expect(page).toHaveURL(/fim_de_semana=true/)
  await expect(fimDeSemana).toBeChecked()
  await expect(page.getByRole('article')).toHaveCount(1)
  const detalhes = page.getByRole('link', { name: prefixo + ' Educação', exact: true })
  await detalhes.click()
  await expect(page.getByRole('heading', { name: prefixo + ' Educação', exact: true })).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/raio_km=5/)
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(filtros.getByLabel('Até (horas)', { exact: true })).toHaveValue('4')
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
  await page.screenshot({ path: test.info().outputPath('busca-desktop.png'), fullPage: true })
  await page.setViewportSize({ width: 360, height: 900 })
  await expect(page.getByRole('button', { name: 'Abrir filtros' })).toBeVisible()
  await page.getByRole('button', { name: 'Abrir filtros' }).click()
  await expect(filtros).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const card = page.getByRole('article')
  await expect(card.getByRole('heading', { name: prefixo + ' Educação', exact: true })).toBeVisible()
  expect(await card.getByRole('heading').evaluate(el => {
    const heading = el.getBoundingClientRect()
    const photo = el.closest('article').querySelector('img').getBoundingClientRect()
    return photo.right <= heading.left
  })).toBe(true)
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
  await page.screenshot({ path: test.info().outputPath('busca-mobile.png'), fullPage: true })
})
