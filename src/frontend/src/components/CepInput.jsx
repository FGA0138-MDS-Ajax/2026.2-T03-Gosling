import { useLayoutEffect, useRef } from 'react'
import { formatarCep } from '../utils/localizacao'

export default function CepInput({ value, onValueChange, ...props }) {
  const input = useRef(null)
  const caret = useRef(null)
  const formatted = formatarCep(value)

  useLayoutEffect(() => {
    if (caret.current === null || document.activeElement !== input.current) return
    let position = 0
    let digits = 0
    while (position < formatted.length && digits < caret.current) {
      if (/\d/.test(formatted[position])) digits++
      position++
    }
    if (formatted[position] === '-') position++
    input.current.setSelectionRange(position, position)
    caret.current = null
  })

  function change(next, position) {
    caret.current = next.slice(0, position).replace(/\D/g, '').length
    onValueChange(next.replace(/\D/g, '').slice(0, 8))
  }

  return <input {...props} ref={input} inputMode="numeric" maxLength={9} value={formatted}
    onChange={event => change(event.target.value, event.target.selectionStart ?? event.target.value.length)}
    onPaste={event => {
      event.preventDefault()
      const { selectionStart: start, selectionEnd: end } = event.currentTarget
      const text = event.clipboardData.getData('text')
      change(formatted.slice(0, start) + text + formatted.slice(end), start + text.length)
    }}
    onKeyDown={event => {
      const { selectionStart: start, selectionEnd: end } = event.currentTarget
      const backwards = event.key === 'Backspace'
      const position = backwards ? start - 1 : start
      if (start !== end || !['Backspace', 'Delete'].includes(event.key) || formatted[position] !== '-') return
      event.preventDefault()
      const remove = backwards ? position - 1 : position + 1
      change(formatted.slice(0, remove) + formatted.slice(remove + 1), backwards ? remove : start)
    }} />
}
