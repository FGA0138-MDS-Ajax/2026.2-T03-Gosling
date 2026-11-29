import { useEffect, useRef, useState } from 'react'
import FotoEnquadramento from './FotoEnquadramento'
import FotoVaga from './FotoVaga'
import { carregarMidiaPrivada } from '../services/midiaService'
import {
  arquivoValido,
  LIMITE_FOTO_VAGA,
  MAX_FOTOS_VAGA,
  nomeMidiaLocal,
  PROPORCAO_FOTO_VAGA,
  TIPOS_IMAGEM,
} from '../utils/midia'
import s from '../pages/Vagas.module.css'

function FotoDaGaleria({ foto, numero, ajustar, disabled }) {
  const { arquivo, url } = foto
  const nome = nomeMidiaLocal(url)
  const [previa, setPrevia] = useState(null)
  const [falhou, setFalhou] = useState(false)
  const [editando, setEditando] = useState(false)
  const botaoPrevia = useRef(null)
  const restaurarFoco = useRef(false)

  useEffect(() => {
    if (!editando && restaurarFoco.current) {
      botaoPrevia.current?.focus()
      restaurarFoco.current = false
    }
  }, [editando])

  useEffect(() => {
    if (!arquivo && !nome) return

    const controller = new AbortController()
    let temporaria

    async function carregar() {
      try {
        const blob = arquivo ?? (await carregarMidiaPrivada(nome, controller.signal))
        if (controller.signal.aborted) return
        temporaria = URL.createObjectURL(blob)
        setPrevia(temporaria)
      } catch (erro) {
        if (controller.signal.aborted) return
        if (erro.response?.status === 404) {
          setPrevia(url)
        } else {
          setFalhou(true)
        }
      }
    }

    carregar()
    return () => {
      controller.abort()
      if (temporaria) URL.revokeObjectURL(temporaria)
    }
  }, [arquivo, nome, url])

  const src = arquivo || nome ? previa : url
  const alternativo = arquivo ? `Prévia da foto ${numero}` : `Foto salva ${numero}`
  const onError = () => setFalhou(true)
  const formato = { aspectRatio: PROPORCAO_FOTO_VAGA }

  if (!src || falhou) {
    return (
      <div className={s.fotoPrevia} style={formato}>
        <span>{falhou ? 'Prévia indisponível' : 'Carregando foto…'}</span>
      </div>
    )
  }

  if (editando) {
    return (
      <FotoEnquadramento
        src={src}
        alt={alternativo}
        numero={numero}
        enquadramento={foto.enquadramento}
        disabled={disabled}
        onChange={atualizar => ajustar(foto.id, atualizar)}
        onError={onError}
        onConcluir={() => {
          restaurarFoco.current = true
          setEditando(false)
        }}
      />
    )
  }

  return (
    <button
      ref={botaoPrevia}
      type="button"
      className={s.fotoPrevia}
      aria-label={`Ajustar enquadramento da foto ${numero}`}
      style={formato}
      disabled={disabled}
      onClick={() => setEditando(true)}
    >
      <FotoVaga
        src={src}
        alt={alternativo}
        enquadramento={foto.enquadramento}
        onError={onError}
        draggable={false}
      />
      <span className={s.abrirRecorte}>Enquadrar</span>
    </button>
  )
}

export default function VagaPhotoFields({ fotos, setFotos, onError, disabled }) {
  function selecionar(event) {
    const arquivos = Array.from(event.target.files)
    event.target.value = ''
    if (!arquivos.length) return

    if (fotos.length + arquivos.length > MAX_FOTOS_VAGA) {
      onError(`Selecione até ${MAX_FOTOS_VAGA} fotos para a vaga.`)
      return
    }
    if (arquivos.some(arquivo => !arquivoValido(arquivo, TIPOS_IMAGEM, LIMITE_FOTO_VAGA))) {
      onError('Use imagens JPG, PNG ou WebP de até 10 MB cada.')
      return
    }

    const novas = arquivos.map(arquivo => ({
      id: crypto.randomUUID(),
      arquivo,
      enquadramento: { x: 50, y: 50, zoom: 1 },
    }))
    setFotos(atuais => [...atuais, ...novas])
    onError('')
  }

  function mover(origem, destino) {
    setFotos(atuais => {
      const ordenadas = [...atuais]
      const [foto] = ordenadas.splice(origem, 1)
      ordenadas.splice(destino, 0, foto)
      return ordenadas
    })
  }

  function remover(id) {
    setFotos(atuais => atuais.filter(foto => foto.id !== id))
    onError('')
  }

  function ajustar(id, atualizar) {
    setFotos(atuais => {
      const foto = atuais.find(item => item.id === id)
      if (!foto) return atuais
      const enquadramento = atualizar(foto.enquadramento)
      if (enquadramento === foto.enquadramento) return atuais
      return atuais.map(item => item === foto ? { ...foto, enquadramento } : item)
    })
  }

  return (
    <div className={s.formField}>
      <label htmlFor="vaga-fotos">Fotos da atividade</label>
      <input
        id="vaga-fotos"
        type="file"
        accept={TIPOS_IMAGEM.join(',')}
        multiple
        onChange={selecionar}
        aria-describedby="vaga-fotos-hint"
      />
      <small id="vaga-fotos-hint">
        Até {MAX_FOTOS_VAGA} imagens JPG, PNG ou WebP de até 10 MB cada. A primeira é a capa.
        As fotos ficam públicas quando a vaga é publicada.
      </small>
      {fotos.length > 0 && (
        <ul className={s.fotosDaVaga} aria-label="Ordem das fotos da vaga">
          {fotos.map((foto, indice) => {
            const numero = indice + 1
            return (
              <li key={foto.id}>
                <FotoDaGaleria foto={foto} numero={numero} ajustar={ajustar} disabled={disabled} />
                <strong>{indice === 0 ? 'Capa' : `Foto ${numero}`}</strong>
                {foto.arquivo && <span>{foto.arquivo.name}</span>}
                <div className={s.midiaAcoes}>
                  <button type="button" disabled={indice === 0} onClick={() => mover(indice, 0)}>
                    Definir foto {numero} como capa
                  </button>
                  <button
                    type="button"
                    disabled={indice === 0}
                    onClick={() => mover(indice, indice - 1)}
                  >
                    Subir foto {numero}
                  </button>
                  <button
                    type="button"
                    disabled={indice === fotos.length - 1}
                    onClick={() => mover(indice, indice + 1)}
                  >
                    Descer foto {numero}
                  </button>
                  <button type="button" onClick={() => remover(foto.id)}>
                    Remover foto {numero}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
