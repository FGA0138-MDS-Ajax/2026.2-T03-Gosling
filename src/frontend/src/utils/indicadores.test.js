import { expect, it } from 'vitest'
import { formatarIndicador, periodoIndicadores } from './indicadores'

it('distingue zero confirmado, decimal e indicador sem fonte', () => {
  expect(formatarIndicador(0)).toBe('0')
  expect(formatarIndicador('1.25')).toBe('1,25')
  expect(formatarIndicador(null)).toBe('Indisponível')
  expect(formatarIndicador(undefined)).toBe('Indisponível')
})
it('recorta o período no ano e dia de Brasília durante a virada em UTC', () => {
  const instante = new Date('2027-01-01T02:30:00Z')
  expect(periodoIndicadores('ano', instante)).toEqual({ inicio: '2026-01-01', fim: '2026-12-31' })
  expect(periodoIndicadores('7dias', instante)).toEqual({ inicio: '2026-12-25', fim: '2026-12-31' })
  expect(periodoIndicadores('30dias', instante)).toEqual({ inicio: '2026-12-02', fim: '2026-12-31' })
  expect(periodoIndicadores('tudo', instante)).toEqual({})
})
