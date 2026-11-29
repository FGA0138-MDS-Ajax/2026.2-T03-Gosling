import { useEffect, useRef, useState } from 'react'
import { carregarMidiaPrivada } from '../services/midiaService'
import { uploadOrganizationImage } from '../services/organizationService'
import { arquivoValido, MB, nomeMidiaLocal } from '../utils/midia'
import styles from '../pages/OrganizationSignup.module.css'

function Previa({ url, alt }) {
  const [imagem, setImagem] = useState(null)
  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    let previa
    carregarMidiaPrivada(nomeMidiaLocal(url), controller.signal).then(blob => {
      if (controller.signal.aborted) return
      previa = URL.createObjectURL(blob)
      setImagem({ url, src: previa })
    }).catch(() => {
      if (!controller.signal.aborted) setImagem({ url, erro: true })
    })
    return () => {
      controller.abort()
      if (previa) URL.revokeObjectURL(previa)
    }
  }, [url])
  if (imagem?.url !== url) return <span>Carregando prévia…</span>
  if (imagem.erro) return <span>Prévia indisponível</span>
  return <img className={styles.mediaPreview} src={imagem.src} alt={alt} />
}

export default function OrganizationMediaFields({ value, onChange, disabled, onPendingChange }) {
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const envio = useRef(false)
  async function enviar(uso, campo, input) {
    const arquivos = [...input.files]
    if (!arquivos.length || envio.current) return
    setErro('')
    if (arquivos.some(file => !arquivoValido(file, ['image/jpeg', 'image/png'], 5 * MB))) {
      setErro('Use imagens JPG ou PNG de até 5 MB cada.')
      input.value = ''
      return
    }
    const galeria = [...(value.galeria ?? [])]
    if (uso === 'galeria' && galeria.length + arquivos.length > 8) {
      setErro('Selecione até oito imagens para a galeria.')
      input.value = ''
      return
    }
    envio.current = true
    setEnviando(true)
    onPendingChange(true)
    try {
      for (const arquivo of arquivos) {
        const url = await uploadOrganizationImage(uso, arquivo)
        if (uso === 'galeria') {
          galeria.push(url)
          onChange(campo, [...galeria])
        } else onChange(campo, url)
      }
    } catch (failure) {
      const detalhe = failure.response?.data?.detail
      setErro(typeof detalhe === 'string' ? detalhe : 'Não foi possível enviar a imagem. Tente novamente.')
    } finally {
      envio.current = false
      setEnviando(false)
      onPendingChange(false)
      input.value = ''
    }
  }

  return (
    <fieldset disabled={disabled || enviando}>
      <legend>Imagens públicas</legend>
      <p>As imagens ficam públicas após salvar as alterações.</p>
      <div className={styles.grid}>
        {[
          ['logo', 'logo_url', 'Logo', 'Pelo menos 400 × 400 pixels.'],
          ['capa', 'capa_url', 'Capa', 'Pelo menos 1600 × 600 pixels.'],
        ].map(([uso, campo, titulo, hint]) => (
          <div className={styles.field} key={uso}>
            <label htmlFor={`institucional-${uso}`}>{titulo}</label>
            <input id={`institucional-${uso}`} type="file" accept="image/jpeg,image/png" onChange={e => enviar(uso, campo, e.currentTarget)} aria-describedby={`institucional-${uso}-hint`} />
            <small id={`institucional-${uso}-hint`}>JPG ou PNG de até 5 MB. {hint}</small>
            {value[campo] && <>
              <Previa url={value[campo]} alt={`Prévia da ${titulo.toLowerCase()}`} />
              <button className={styles.mediaAction} type="button" onClick={() => onChange(campo, null)}>Remover {titulo.toLowerCase()}</button>
            </>}
          </div>
        ))}
      </div>
      <div className={styles.field}>
        <label htmlFor="institucional-galeria">Galeria da organização</label>
        <input id="institucional-galeria" type="file" multiple accept="image/jpeg,image/png" onChange={e => enviar('galeria', 'galeria', e.currentTarget)} aria-describedby="institucional-galeria-hint" />
        <small id="institucional-galeria-hint">Até oito imagens JPG ou PNG de até 5 MB cada.</small>
        <ul className={styles.gallery} aria-label="Imagens da galeria">
          {(value.galeria ?? []).map((url, i) => <li key={url}>
            <Previa url={url} alt={`Prévia da imagem ${i + 1}`} />
            <button className={styles.mediaAction} type="button" onClick={() => onChange('galeria', value.galeria.filter(item => item !== url))}>Remover imagem {i + 1}</button>
          </li>)}
        </ul>
      </div>
      {enviando && <p role="status">Enviando imagem…</p>}
      {erro && <p role="alert" className={styles.error}>{erro}</p>}
    </fieldset>
  )
}
