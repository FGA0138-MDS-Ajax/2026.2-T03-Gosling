import { describe, expect, it } from 'vitest'
import { formatarOcorrencia, horarioBrasiliaParaUTC, horarioDoEncontro, prepararOcorrencias } from './ocorrencias'

function encontro(dataInicio, horaInicio, horaFim, dataFim = dataInicio) {
  return { dataInicio, horaInicio, dataFim, horaFim }
}
// Relógio fixo: as datas de novembro de 2026 ficam no futuro em todos os casos.
const ANTES = Date.parse('2026-01-01T00:00:00Z')

describe('datas e horários de Brasília', () => {
  it('converte o horário informado para UTC', () => {
    expect(horarioBrasiliaParaUTC('2026-11-16', '09:00')).toBe('2026-11-16T12:00:00.000Z')
  })
  it.each([
    ['2026-02-30', '09:00'], ['2026-11-16', '25:00'], ['', '09:00'],
  ])('rejeita a data/hora inválida %s %s', (data, hora) => {
    expect(() => horarioBrasiliaParaUTC(data, hora)).toThrow()
  })
  it('exige ao menos um encontro', () => {
    expect(() => prepararOcorrencias([])).toThrow('pelo menos um')
  })
  it('rejeita término igual ou anterior ao início', () => {
    expect(() => prepararOcorrencias([encontro('2026-11-16', '10:00', '10:00')])).toThrow('depois')
    expect(() => prepararOcorrencias([encontro('2026-11-16', '10:00', '09:00')])).toThrow('depois')
  })
  it('permite encontros consecutivos e em dias diferentes', () => {
    expect(prepararOcorrencias([
      encontro('2026-11-16', '09:00', '10:00'),
      encontro('2026-11-16', '10:00', '11:00'),
      encontro('2026-11-17', '09:00', '10:00'),
    ], [], ANTES)).toHaveLength(3)
  })
  it('detecta sobreposição ao atravessar a meia-noite', () => {
    expect(() => prepararOcorrencias([
      encontro('2026-11-16', '23:30', '01:00', '2026-11-17'),
      encontro('2026-11-17', '00:30', '02:00'),
    ], [], ANTES)).toThrow('sobrepostos')
  })
  it('recusa um encontro novo que já começou, mas mantém os já salvos na vaga', () => {
    const agora = Date.parse('2026-11-16T12:30:00Z') // 09:30 em Brasília
    expect(() => prepararOcorrencias([encontro('2026-11-16', '09:00', '10:00')], [], agora))
      .toThrow('O encontro 1 já começou')
    const salvo = { inicio: '2026-11-16T12:00:00Z', fim: '2026-11-16T13:00:00Z' }
    expect(prepararOcorrencias([
      encontro('2026-11-16', '09:00', '10:00'), encontro('2026-11-17', '09:00', '10:00'),
    ], [salvo], agora)).toHaveLength(2)
  })
  it('mostra a data e hora de Brasília nas ocorrências UTC', () => {
    expect(formatarOcorrencia({
      inicio: '2026-11-17T02:30:00Z', fim: '2026-11-17T03:30:00Z',
    })).toBe('16/11/2026 às 23:30 até 17/11/2026 às 00:30')
  })
  it('resume só o horário de Brasília quando o encontro acaba no mesmo dia', () => {
    expect(horarioDoEncontro({ inicio: '2026-11-21T11:00:00Z', fim: '2026-11-21T15:00:00Z' })).toBe('08:00 – 12:00')
    expect(horarioDoEncontro({
      inicio: '2026-11-17T02:30:00Z', fim: '2026-11-17T03:30:00Z',
    })).toBe('16/11/2026 às 23:30 até 17/11/2026 às 00:30')
  })
})
