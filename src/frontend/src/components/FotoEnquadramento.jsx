import { useEffect, useEffectEvent, useId, useRef, useState } from 'react'
import { PROPORCAO_FOTO_VAGA, ZOOM_MAXIMO_FOTO_VAGA } from '../utils/midia'
import s from '../pages/Vagas.module.css'

const SETAS = {
  ArrowUp: [0, -12],
  ArrowDown: [0, 12],
  ArrowLeft: [-12, 0],
  ArrowRight: [12, 0],
}

function limitar(valor, minimo, maximo) {
  return Math.max(minimo, Math.min(valor, maximo))
}

function tamanhoDaImagem(proporcao, zoom) {
  return {
    largura: zoom * Math.max(1, proporcao / PROPORCAO_FOTO_VAGA),
    altura: zoom * Math.max(1, PROPORCAO_FOTO_VAGA / proporcao),
  }
}

export default function FotoEnquadramento({
  src,
  alt,
  numero,
  enquadramento,
  onChange,
  onConcluir,
  onError,
  disabled,
}) {
  const area = useRef(null)
  const moldura = useRef(null)
  const arrasto = useRef(null)
  const instrucoes = useId()
  const [proporcao, setProporcao] = useState(0)
  const pronto = proporcao > 0
  const zoom = enquadramento.zoom ?? 1

  function redimensionar(calcularZoom) {
    onChange(atual => {
      const anterior = atual.zoom ?? 1
      const novo = limitar(Number(calcularZoom(anterior).toFixed(3)), 1, ZOOM_MAXIMO_FOTO_VAGA)
      return novo === anterior ? atual : { ...atual, zoom: novo }
    })
  }

  const rolar = useEffectEvent(event => {
    if (event.ctrlKey || event.deltaY === 0) return
    event.preventDefault()
    const unidade = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? area.current.clientHeight : 1
    const passo = Math.exp(-event.deltaY * unidade / 650)
    redimensionar(anterior => anterior * passo)
  })

  useEffect(() => {
    area.current.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (!pronto || disabled) return
    const elemento = area.current
    const aoRolar = event => rolar(event)
    elemento.addEventListener('wheel', aoRolar, { passive: false })
    return () => elemento.removeEventListener('wheel', aoRolar)
  }, [pronto, disabled])

  function deslocar(dx, dy) {
    const { width, height } = moldura.current.getBoundingClientRect()
    onChange(atual => {
      const zoomAtual = atual.zoom ?? 1
      const { largura, altura } = tamanhoDaImagem(proporcao, zoomAtual)
      const sobraX = width * (largura - 1)
      const sobraY = height * (altura - 1)
      const x = sobraX > 0 ? limitar(atual.x - dx * 100 / sobraX, 0, 100) : atual.x
      const y = sobraY > 0 ? limitar(atual.y - dy * 100 / sobraY, 0, 100) : atual.y
      return x === atual.x && y === atual.y ? atual : { x, y, zoom: zoomAtual }
    })
  }

  function iniciarArrasto(event) {
    if (!pronto || disabled || !event.isPrimary || event.button !== 0) return
    arrasto.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    event.currentTarget.focus({ preventScroll: true })
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function arrastar(event) {
    const anterior = arrasto.current
    if (disabled || anterior?.id !== event.pointerId) return
    arrasto.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    deslocar(event.clientX - anterior.x, event.clientY - anterior.y)
  }

  function concluirArrasto(event) {
    if (arrasto.current?.id === event.pointerId) arrasto.current = null
  }

  function teclado(event) {
    if (disabled) return
    if (event.key === 'Escape') {
      event.preventDefault()
      onConcluir()
    } else if (pronto && event.target === area.current) {
      const direcao = SETAS[event.key]
      if (direcao) {
        event.preventDefault()
        deslocar(...direcao)
      } else if (['+', '=', '-'].includes(event.key)) {
        event.preventDefault()
        redimensionar(atual => atual + (event.key === '-' ? -0.1 : 0.1))
      }
    }
  }

  let estilo
  if (pronto) {
    const { largura, altura } = tamanhoDaImagem(proporcao, zoom)
    estilo = {
      width: `${largura * 100}%`,
      height: `${altura * 100}%`,
      left: `${(1 - largura) * enquadramento.x}%`,
      top: `${(1 - altura) * enquadramento.y}%`,
    }
  }

  return (
    <div className={s.editorFoto} onKeyDown={teclado}>
      <div
        ref={area}
        className={s.areaRecorte}
        role="group"
        aria-label={`Enquadramento da foto ${numero}`}
        aria-describedby={`${instrucoes} ${instrucoes}-teclado`}
        aria-busy={!pronto}
        aria-disabled={disabled}
        tabIndex={disabled ? -1 : 0}
        onPointerDown={iniciarArrasto}
        onPointerMove={arrastar}
        onPointerUp={concluirArrasto}
        onPointerCancel={concluirArrasto}
        onLostPointerCapture={concluirArrasto}
      >
        <div
          className={s.molduraRecorte}
          ref={moldura}
          style={{ aspectRatio: PROPORCAO_FOTO_VAGA }}
        >
          <img
            src={src}
            alt={alt}
            draggable={false}
            style={estilo}
            onLoad={event => {
              const { naturalWidth, naturalHeight } = event.currentTarget
              setProporcao(naturalWidth / naturalHeight)
            }}
            onError={onError}
          />
        </div>
      </div>
      <small id={instrucoes}>Arraste a foto. Use a roda ou os botões para dar zoom.</small>
      <span id={`${instrucoes}-teclado`} hidden>
        Use as setas para mover a foto. Mais e menos ajustam o zoom.
      </span>
      <div className={s.acoesRecorte}>
        <div className={s.controleZoom} role="group" aria-label={`Zoom da foto ${numero}`}>
          <button
            type="button"
            aria-label={`Diminuir zoom da foto ${numero}`}
            disabled={disabled || !pronto || zoom === 1}
            onClick={() => redimensionar(atual => atual - 0.1)}
          >
            −
          </button>
          <span>{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            aria-label={`Aumentar zoom da foto ${numero}`}
            disabled={disabled || !pronto || zoom === ZOOM_MAXIMO_FOTO_VAGA}
            onClick={() => redimensionar(atual => atual + 0.1)}
          >
            +
          </button>
        </div>
        <button type="button" className={s.concluirRecorte} disabled={disabled} onClick={onConcluir}>
          Concluir
        </button>
      </div>
    </div>
  )
}
