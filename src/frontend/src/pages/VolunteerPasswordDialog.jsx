import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Modal from '../components/ui/Modal'
import { useAuth } from '../hooks/useAuth'
import { alterarSenha } from '../services/authService'
import { readSession } from '../services/sessionStore'
import { PASSWORD_ERROR, validPassword } from '../utils/accountFields'
import s from './VolunteerAccount.module.css'

const FIELDS = [
  ['senha_atual', 'Senha atual', 'current-password'],
  ['nova_senha', 'Nova senha', 'new-password'],
  ['confirmacao_senha', 'Confirme a nova senha', 'new-password'],
]

function validate(data) {
  const { senha_atual, nova_senha, confirmacao_senha } = data
  const longField = FIELDS.find(([name]) => [...data[name]].length > 1024)
  if (longField) return { field: longField[0], message: 'Use até 1024 caracteres.' }
  if (!senha_atual) return { field: 'senha_atual', message: 'Informe sua senha atual.' }
  if (!validPassword(nova_senha)) {
    return { field: 'nova_senha', message: 'Confira os requisitos da nova senha.' }
  }
  if (senha_atual === nova_senha) {
    return { field: 'nova_senha', message: 'A nova senha deve ser diferente da atual.' }
  }
  if (nova_senha !== confirmacao_senha) {
    return { field: 'confirmacao_senha', message: 'As novas senhas não coincidem.' }
  }
  return null
}

export default function VolunteerPasswordDialog({ onClose }) {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const submitting = useRef(false)

  async function submit(event) {
    event.preventDefault()
    if (submitting.current) return
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    const invalid = validate(data)
    setError(invalid)
    if (invalid) {
      form.elements.namedItem(invalid.field).focus()
      return
    }

    const token = readSession()?.access_token
    if (!token) {
      logout({ expired: true })
      return
    }
    submitting.current = true
    setSaving(true)
    try {
      await alterarSenha(data, token)
      if (readSession()?.access_token === token) {
        logout()
        navigate('/login', { replace: true, state: { senhaAlterada: true } })
      }
    } catch (failure) {
      const status = failure.response?.status
      const detail = failure.response?.data?.detail
      if (status === 422 && typeof detail === 'string') {
        setError({ field: 'senha_atual', message: detail })
        form.elements.senha_atual.focus()
      } else {
        setError({ message: status === 429
          ? 'Muitas tentativas. Aguarde um pouco e tente novamente.'
          : 'Não foi possível confirmar a alteração. Tente novamente.' })
      }
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  return (
    <Modal title="Senha e segurança" onClose={saving ? undefined : onClose}>
      <form aria-label="Alterar senha" aria-busy={saving} noValidate onSubmit={submit} onChange={() => setError(null)}>
        <p className={s.passwordHint}>Ao alterar a senha, todas as sessões da sua conta serão encerradas.</p>
        {FIELDS.map(([name, label, autoComplete]) => {
          const invalid = error?.field === name
          const descriptions = [name === 'nova_senha' && 'regras-da-senha', invalid && 'erro-da-senha']
          return (
            <div className={s.field} key={name}>
              <label htmlFor={name}>{label}</label>
              <input id={name} name={name} type="password" autoComplete={autoComplete}
                required readOnly={saving} aria-invalid={invalid}
                aria-describedby={descriptions.filter(Boolean).join(' ') || undefined} />
              {name === 'nova_senha' && <small id="regras-da-senha" className={s.passwordHint}>{PASSWORD_ERROR}</small>}
              {invalid && <span id="erro-da-senha" className={s.error} role="alert">{error.message}</span>}
            </div>
          )
        })}
        {error && !error.field && <p className={s.error} role="alert">{error.message}</p>}
        <button type="submit" disabled={saving} className={s.confirm}>
          {saving ? 'Alterando…' : 'Alterar senha'}
        </button>
      </form>
    </Modal>
  )
}
