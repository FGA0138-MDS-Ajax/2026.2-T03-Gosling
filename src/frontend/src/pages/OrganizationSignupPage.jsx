import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import PasswordChecklist from '../components/PasswordChecklist'
import PhoneInput from '../components/PhoneInput'
import LocationFields from '../components/LocationFields'
import OrganizationCauseField from '../components/OrganizationCauseField'
import { CAMPOS_ENDERECO, localizacaoPayload, textoEndereco, validarLocalizacao } from '../utils/localizacao'
import { registerOrganization, registerSocialProject } from '../services/organizationService'
import styles from './OrganizationSignup.module.css'
import { organizationFields, projectFields, validCnpj } from '../utils/organizationFields'
import { maskCpf, validCpf } from '../utils/volunteerProfile'
import {
  PASSWORD_ERROR,
  PHONE_ERROR,
  phoneDigits,
  validPassword,
  validPhone,
} from '../utils/accountFields'

export default function OrganizationSignupPage({ projetoSocial = false }) {
  const fields = projetoSocial ? projectFields : organizationFields
  const loginPath = projetoSocial ? '/login/projeto-social' : '/login'
  const [values, setValues] = useState({})
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const [created, setCreated] = useState(null)
  const submitting = useRef(false)
  const formRef = useRef(null)
  const focusErrors = useRef(false)

  function change(name, value) {
    setValues(current => ({ ...current, [name]: value }))
    setErrors(current => {
      const next = { ...current }
      delete next[name]
      return next
    })
  }

  function changeLocation(localizacao) {
    setValues(current => {
      const mudou = Object.keys(CAMPOS_ENDERECO).some(campo =>
        (localizacao?.[campo] ?? '') !== (current.localizacao?.[campo] ?? ''))
      return { ...current, localizacao, ...(mudou && { endereco: textoEndereco(localizacao) }) }
    })
  }

  useEffect(() => {
    const firstError = Object.keys(errors)[0]
    if (!pending && focusErrors.current) {
      formRef.current?.elements.namedItem(firstError)?.focus()
      focusErrors.current = false
    }
  }, [errors, pending])

  async function submit(event) {
    event.preventDefault()
    if (submitting.current) return
    const payload = Object.fromEntries(
      fields.map(({ name }) => [
        name,
        name === 'senha' ? (values[name] ?? '') : (values[name] ?? '').trim(),
      ]),
    )
    if (projetoSocial) payload.cpf_responsavel = payload.cpf_responsavel.replace(/\D/g, '')
    else payload.cnpj = payload.cnpj.toUpperCase().replace(/[./-]/g, '')
    payload.telefone = phoneDigits(payload.telefone)
    payload.email = payload.email.toLowerCase()
    payload.descricao = (values.descricao ?? '').trim()
    if (values.causa_ids) payload.causa_ids = values.causa_ids
    payload.consentimento_termos = Boolean(values.consentimento_termos)
    const endereco = localizacaoPayload(values.localizacao)
    if (endereco) payload.localizacao = endereco
    const invalid = validarLocalizacao(values.localizacao)
    for (const field of fields) {
      const value = payload[field.name]
      if (!value) invalid[field.name] = 'Preencha este campo.'
      else if (field.minLength && value.length < field.minLength)
        invalid[field.name] = `Use pelo menos ${field.minLength} caracteres.`
      else if (field.maxLength && value.length > field.maxLength)
        invalid[field.name] = `Use até ${field.maxLength} caracteres.`
    }
    if (payload.cnpj && !validCnpj(payload.cnpj)) invalid.cnpj = 'Informe um CNPJ válido.'
    if (projetoSocial && !validCpf(payload.cpf_responsavel)) invalid.cpf_responsavel = 'Informe um CPF válido.'
    if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email))
      invalid.email = 'Informe um e-mail válido.'
    if (payload.telefone && !validPhone(payload.telefone)) invalid.telefone = PHONE_ERROR
    if (payload.senha && !validPassword(payload.senha)) invalid.senha = PASSWORD_ERROR
    if (!payload.consentimento_termos)
      invalid.consentimento_termos = 'Confirme o consentimento para continuar.'
    if (payload.descricao.length > 5000) invalid.descricao = 'Use até 5000 caracteres.'
    focusErrors.current = Object.keys(invalid).length > 0
    setErrors(invalid)
    setMessage('')
    if (Object.keys(invalid).length) {
      return
    }
    submitting.current = true
    setPending(true)
    try {
      const result = await (projetoSocial ? registerSocialProject(payload) : registerOrganization(payload))
      setValues({})
      setCreated(result)
    } catch (failure) {
      const detail = failure.response?.data?.detail
      if (Array.isArray(detail)) {
        const serverErrors = {}
        for (const issue of detail) {
          const name = issue.loc?.[1]
          if (name === 'localizacao') serverErrors[issue.loc.slice(1).join('.')] = issue.msg
          else if (
            fields.some(field => field.name === name) ||
            ['descricao', 'consentimento_termos'].includes(name)
          )
            serverErrors[name] = issue.msg
        }
        focusErrors.current = true
        setErrors(serverErrors)
        setMessage('Confira os campos indicados e tente novamente.')
      } else {
        setMessage(
          typeof detail === 'string'
            ? detail
            : 'Não foi possível concluir o cadastro. Tente novamente.',
        )
      }
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link to="/">VolunJá</Link>
        <Link to={loginPath}>Entrar na minha conta</Link>
      </header>
      {created ? (
        <section className={styles.card}>
          <h1>Cadastro concluído</h1>
          <p role="status">
            {created.homologada
              ? 'Sua organização foi aprovada automaticamente. Você já pode entrar na sua conta.'
              : 'Seu cadastro foi recebido e aguarda homologação.'}
          </p>
          <Link to={loginPath}>Ir para o login</Link>
        </section>
      ) : (
        <section className={styles.card}>
          <h1>{projetoSocial ? 'Cadastro de projeto social' : 'Cadastro de organização'}</h1>
          <p>{projetoSocial ? 'Cadastre sua iniciativa e a pessoa responsável pelo projeto.' : 'Cadastre sua ONG para conectar sua causa a pessoas dispostas a ajudar.'}</p>
          <p>
            Os dados institucionais são obrigatórios. Descrição e endereço detalhado são opcionais.
          </p>
          <form
            ref={formRef}
            noValidate
            onSubmit={submit}
            aria-label={projetoSocial ? 'Cadastrar projeto social' : 'Cadastrar organização'}
            aria-busy={pending}
          >
            <fieldset disabled={pending}>
              <legend>Dados institucionais e acesso</legend>
              <div className={styles.grid}>
                {fields.map(({ name, label, hint, ...inputProps }) => name === 'area_atuacao' ? (
                  <OrganizationCauseField key={name} ids={values.causa_ids} legado={values.area_atuacao} onChange={(ids, area) => { change('causa_ids', ids); change('area_atuacao', area) }} error={errors.area_atuacao} disabled={pending} />
                ) : (
                  <div className={styles.field} key={name}>
                    <label htmlFor={name}>{label}</label>
                    {name === 'telefone' ? (
                      <PhoneInput
                        {...inputProps}
                        id={name}
                        name={name}
                        required
                        value={values[name] ?? ''}
                        onValueChange={value => change(name, value)}
                        aria-invalid={Boolean(errors[name])}
                        aria-describedby={[`${name}-hint`, errors[name] ? `${name}-error` : '']
                          .filter(Boolean)
                          .join(' ')}
                      />
                    ) : (
                      <input
                        {...inputProps}
                        id={name}
                        name={name}
                        required
                        value={values[name] ?? ''}
                        onChange={event => change(name, name === 'cpf_responsavel' ? maskCpf(event.target.value) : event.target.value)}
                        aria-invalid={Boolean(errors[name])}
                        aria-describedby={
                          [
                            hint ? `${name}-hint` : '',
                            name === 'senha' ? 'senha-requisitos' : '',
                            errors[name] ? `${name}-error` : '',
                          ]
                            .filter(Boolean)
                            .join(' ') || undefined
                        }
                      />
                    )}
                    {hint && <small id={`${name}-hint`}>{hint}</small>}
                    {name === 'senha' && (
                      <PasswordChecklist id="senha-requisitos" value={values.senha ?? ''} />
                    )}
                    {errors[name] && (
                      <span className={styles.error} id={`${name}-error`}>
                        {errors[name]}
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <LocationFields
                value={values.localizacao}
                onChange={changeLocation}
                errors={errors}
                disabled={pending}
              />
              <div className={styles.field}>
                <label htmlFor="descricao">Descrição (opcional)</label>
                <textarea
                  id="descricao"
                  name="descricao"
                  maxLength={5000}
                  rows={4}
                  value={values.descricao ?? ''}
                  onChange={event => setValues({ ...values, descricao: event.target.value })}
                  aria-invalid={Boolean(errors.descricao)}
                  aria-describedby={errors.descricao ? 'descricao-error' : undefined}
                />
                {errors.descricao && (
                  <span className={styles.error} id="descricao-error">
                    {errors.descricao}
                  </span>
                )}
              </div>
              <label className={styles.consent}>
                <input
                  type="checkbox"
                  name="consentimento_termos"
                  required
                  checked={Boolean(values.consentimento_termos)}
                  onChange={event =>
                    setValues({ ...values, consentimento_termos: event.target.checked })
                  }
                  aria-invalid={Boolean(errors.consentimento_termos)}
                  aria-describedby={errors.consentimento_termos ? 'consentimento-error' : undefined}
                />
                Concordo com o uso dos dados informados para criar e manter a conta da organização
                no VolunJá.
              </label>
              {errors.consentimento_termos && (
                <p className={styles.error} id="consentimento-error">
                  {errors.consentimento_termos}
                </p>
              )}
              {message && (
                <p role="alert" className={styles.error}>
                  {message}
                </p>
              )}
              <button className={styles.submit} type="submit">
                {pending ? 'Cadastrando…' : projetoSocial ? 'Cadastrar projeto social' : 'Cadastrar organização'}
              </button>
              {pending && <p role="status">Enviando cadastro…</p>}
            </fieldset>
          </form>
        </section>
      )}
    </main>
  )
}
