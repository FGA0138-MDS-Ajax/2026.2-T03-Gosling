import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { expect, it } from 'vitest'
import { ProximosEncontros } from './IndicadoresPainel'

function Agenda() {
  return <h1>Agenda em {useLocation().state?.data}</h1>
}

it('abre a agenda no dia de Brasília do encontro escolhido', async () => {
  // 01:00 UTC do dia 17 ainda é a noite do dia 16 em Brasília.
  const encontro = { id: 7, vaga_id: 6, titulo: 'Oficina de leitura', inicio: '2099-11-17T01:00:00Z', fim: '2099-11-17T02:00:00Z', aceitos: 0, pendentes: 1 }
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<ProximosEncontros dados={{ proximos_encontros: [encontro] }} />} />
        <Route path="/voluntario/agenda" element={<Agenda />} />
      </Routes>
    </MemoryRouter>,
  )
  await userEvent.setup().click(screen.getByRole('link', { name: 'Oficina de leitura' }))
  expect(screen.getByRole('heading', { name: 'Agenda em 2099-11-16' })).toBeVisible()
})
