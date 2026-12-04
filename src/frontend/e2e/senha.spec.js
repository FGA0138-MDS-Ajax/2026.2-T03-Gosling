import AxeBuilder from '@axe-core/playwright'
import { expect } from '@playwright/test'
import { api, test } from './helpers/contas'

test('troca a senha pelo perfil, encerra a sessão e permite entrar com a nova senha', async ({ page, request, contas }) => {
  const conta = await contas.criar('VOLUNTARIO')
  const novaSenha = 'SenhaAtualizada123!'
  await contas.entrar(page, conta)
  await page.goto('/voluntario/perfil')

  const acesso = page.getByRole('button', { name: 'Senha e segurança' })
  const dialogo = page.getByRole('dialog', { name: 'Senha e segurança' })
  const atual = dialogo.getByLabel('Senha atual', { exact: true })
  const nova = dialogo.getByLabel('Nova senha', { exact: true })
  const confirmacao = dialogo.getByLabel('Confirme a nova senha')
  const alterar = dialogo.getByRole('button', { name: 'Alterar senha' })

  await acesso.click()
  await expect(atual).toBeFocused()
  await atual.fill(conta.senha)
  await page.keyboard.press('Escape')
  await expect(dialogo).toHaveCount(0)
  await expect(acesso).toBeFocused()

  await page.setViewportSize({ width: 360, height: 750 })
  await acesso.click()
  await expect(atual).toBeEmpty()
  const acessibilidade = await new AxeBuilder({ page }).include('dialog')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(acessibilidade.violations).toEqual([])

  await atual.fill('SenhaIncorreta123!')
  await nova.fill(novaSenha)
  await confirmacao.fill('ConfirmacaoDiferente123!')
  await alterar.click()
  await expect(dialogo.getByRole('alert')).toHaveText('As novas senhas não coincidem.')
  await expect(confirmacao).toBeFocused()

  await confirmacao.fill(novaSenha)
  await alterar.click()
  await expect(dialogo.getByRole('alert')).toHaveText('Senha atual incorreta.')
  await expect(atual).toBeFocused()

  await atual.fill(conta.senha)
  await alterar.click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('status')).toContainText('Senha alterada com sucesso.')
  expect((await request.get(`${api}/api/v1/auth/me`, { headers: conta.headers })).status()).toBe(401)
  expect((await request.post(`${api}/api/v1/auth/login`, {
    data: { email: conta.email, senha: conta.senha },
  })).status()).toBe(401)

  await page.getByLabel('E-mail').fill(conta.email)
  await page.getByLabel('Senha', { exact: true }).fill(novaSenha)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/\/voluntario$/)
})
