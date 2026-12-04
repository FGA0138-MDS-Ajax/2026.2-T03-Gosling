const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
export const formatarIndicador = valor => valor == null ? 'Indisponível' : numero.format(Number(valor))
export function periodoIndicadores(periodo, instante = new Date()) {
  if (periodo === 'tudo') return {}
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(instante).map(p => [p.type, p.value]))
  const fim = `${partes.year}-${partes.month}-${partes.day}`
  const data = new Date(fim + 'T00:00:00Z')
  if (periodo === 'ano') data.setUTCMonth(0, 1)
  else data.setUTCDate(data.getUTCDate() - (periodo === '7dias' ? 6 : 29))
  return { inicio: data.toISOString().slice(0, 10), fim }
}
