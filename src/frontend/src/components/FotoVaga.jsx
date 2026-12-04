import { posicaoDaFoto, PROPORCAO_FOTO_VAGA } from '../utils/midia'
import s from './FotoVaga.module.css'

export default function FotoVaga({ src, alt, enquadramento, className, ...imagem }) {
  const foto = <img src={src} alt={alt} {...imagem} style={posicaoDaFoto(enquadramento)} />
  const recorte = enquadramento?.zoom == null ? null : {
    '--foto-proporcao': PROPORCAO_FOTO_VAGA,
    '--foto-x': `${enquadramento.x}%`,
    '--foto-y': `${enquadramento.y}%`,
  }

  return (
    <span className={className ? `${s.foto} ${className}` : s.foto}>
      {recorte ? <span className={s.recorte} style={recorte}>{foto}</span> : foto}
    </span>
  )
}
