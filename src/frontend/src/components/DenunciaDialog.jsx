import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { denunciarVaga, erroModeracao, MOTIVOS_DENUNCIA } from '../services/moderacaoService'
import Modal from './ui/Modal'
import s from '../pages/Moderacao.module.css'

export default function DenunciaDialog({
  vagaId, titulo = 'Denunciar esta vaga', enviarDenuncia = dados => denunciarVaga(vagaId, dados), onClose,
}) {
  const { usuario } = useAuth()
  const [enviando, setEnviando] = useState(false)
  const [enviada, setEnviada] = useState(false)
  const [erro, setErro] = useState('')
  const pendente = useRef(false)
  async function enviar(event) {
    event.preventDefault()
    if (pendente.current) return
    pendente.current = true; setEnviando(true); setErro('')
    try {
      await enviarDenuncia(Object.fromEntries(new FormData(event.currentTarget)))
      setEnviada(true)
    } catch (error) { setErro(erroModeracao(error)) }
    finally { pendente.current = false; setEnviando(false) }
  }
  return <Modal title={titulo} onClose={onClose}>
    {!usuario ? <><p>Entre na sua conta para enviar uma denúncia.</p><Link to="/login" state={{ from: '/vagas/' + vagaId }}>Entrar para denunciar</Link></>
      : enviada ? <><p role="status">Denúncia enviada. A administração vai analisar as informações.</p><button type="button" className={s.primary} onClick={onClose}>Concluir</button></>
        : <form className={s.form} onSubmit={enviar}>
          <p>Sua identidade fica disponível apenas para a administração.</p>
          <fieldset disabled={enviando}>
            <label>Motivo<select name="motivo" required defaultValue=""><option value="" disabled>Selecione um motivo</option>{Object.entries(MOTIVOS_DENUNCIA).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}</select></label>
            <label>Descreva o problema<textarea name="descricao" minLength={10} maxLength={2000} required rows={5} /></label>
            <p className={s.muted}>Entre 10 e 2.000 caracteres. Inclua as informações necessárias para a análise.</p>
            {erro && <p role="alert" className={s.error}>{erro}</p>}
            <button className={s.primary} type="submit">{enviando ? 'Enviando…' : 'Enviar denúncia'}</button>
          </fieldset>
        </form>}
  </Modal>
}
