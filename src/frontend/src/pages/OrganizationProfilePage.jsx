import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import PhoneInput from '../components/PhoneInput'
import LocationFields from '../components/LocationFields'
import OrganizationCauseField from '../components/OrganizationCauseField'
import OrganizationMediaFields from '../components/OrganizationMediaFields'
import { CAMPOS_ENDERECO, localizacaoPayload, textoEndereco, validarLocalizacao } from '../utils/localizacao'
import { useAuth } from '../hooks/useAuth'
import { getOrganization, updateOrganization } from '../services/organizationService'
import { organizationFields, validCnpj } from '../utils/organizationFields'
import { PHONE_ERROR, phoneDigits, validPhone } from '../utils/accountFields'
import { privateCpf } from '../utils/volunteerProfile'
import styles from './OrganizationSignup.module.css'

const dateFormatter = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' })

export default function OrganizationProfilePage() {
  const [organization, setOrganization] = useState(null)
  const fields = organizationFields.filter(field => field.name !== 'senha' &&
    (organization?.tipo !== 'PROJETO_SOCIAL' || !['cnpj', 'razao_social'].includes(field.name)))
  const [values, setValues] = useState({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [pending, setPending] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [saved, setSaved] = useState(false)
  const formRef = useRef(null)
  const submitting = useRef(false)
  const mounted = useRef(false)
  const { updateAccount } = useAuth()

  useEffect(() => {
    mounted.current = true
    const controller = new AbortController()
    getOrganization(controller.signal)
      .then(data => {
        if (controller.signal.aborted) return
        setOrganization(data)
        setValues(data)
        setLoading(false)
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setLoadError(true)
        setLoading(false)
      })
    return () => {
      mounted.current = false
      controller.abort()
    }
  }, [attempt])

  useEffect(() => {
    const first = Object.keys(errors)[0]
    if (!pending && first) formRef.current?.elements.namedItem(first)?.focus()
  }, [errors, pending])

  function change(name, value) {
    setValues(current => ({ ...current, [name]: value }))
    setSaved(false)
    setMessage('')
  }

  function changeLocation(localizacao) {
    setValues(current => {
      const mudou = Object.keys(CAMPOS_ENDERECO).some(campo =>
        (localizacao?.[campo] ?? '') !== (current.localizacao?.[campo] ?? ''))
      return { ...current, localizacao, ...(mudou && { endereco: textoEndereco(localizacao) }) }
    })
    setSaved(false)
    setMessage('')
  }

  async function submit(event) {
    event.preventDefault()
    if (submitting.current || uploading) return
    const payload = Object.fromEntries(
      fields.filter(({ name }) => values[name] !== organization[name])
        .map(({ name }) => [name, (values[name] ?? '').trim()]),
    )
    const publicFields = ['descricao', 'logo_url', 'capa_url', 'galeria', 'causa_ids',
      'site', 'instagram', 'email_publico', 'telefone_publico']
    for (const name of publicFields) {
      if (JSON.stringify(values[name]) !== JSON.stringify(organization[name]))
        payload[name] = typeof values[name] === 'string' ? values[name].trim() : values[name]
    }
    if (Object.hasOwn(payload, 'cnpj')) payload.cnpj = payload.cnpj.toUpperCase().replace(/[./-]/g, '') || null
    if (Object.hasOwn(payload, 'razao_social')) payload.razao_social ||= null
    if (Object.hasOwn(payload, 'telefone')) payload.telefone = phoneDigits(payload.telefone)
    if (Object.hasOwn(payload, 'email')) payload.email = payload.email.toLowerCase()
    for (const name of ['site', 'instagram', 'email_publico', 'telefone_publico']) {
      if (Object.hasOwn(payload, name)) payload[name] ||= null
    }
    if (payload.telefone_publico) payload.telefone_publico = phoneDigits(payload.telefone_publico)
    const locationChanged = JSON.stringify(values.localizacao) !== JSON.stringify(organization.localizacao)
    if (locationChanged)
      payload.localizacao = localizacaoPayload(values.localizacao)
    const invalid = locationChanged ? validarLocalizacao(values.localizacao) : {}
    for (const field of fields) {
      if (!Object.hasOwn(payload, field.name)) continue
      const value = payload[field.name]
      const optional = organization.tipo !== 'ONG' && ['cnpj', 'razao_social'].includes(field.name)
      if (!value && optional) continue
      if (!value) invalid[field.name] = 'Preencha este campo.'
      else if (field.minLength && value.length < field.minLength)
        invalid[field.name] = `Use pelo menos ${field.minLength} caracteres.`
      else if (field.maxLength && value.length > field.maxLength)
        invalid[field.name] = `Use até ${field.maxLength} caracteres.`
    }
    if (payload.cnpj && !validCnpj(payload.cnpj)) invalid.cnpj = 'Informe um CNPJ válido.'
    if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email))
      invalid.email = 'Informe um e-mail válido.'
    if (payload.telefone && !validPhone(payload.telefone)) invalid.telefone = PHONE_ERROR
    if (payload.descricao?.length > 5000) invalid.descricao = 'Use até 5000 caracteres.'
    if (payload.email_publico && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email_publico))
      invalid.email_publico = 'Informe um e-mail válido.'
    if (payload.telefone_publico && !validPhone(payload.telefone_publico)) invalid.telefone_publico = PHONE_ERROR
    for (const name of ['site', 'instagram']) {
      if (!payload[name]) continue
      try {
        const url = new URL(payload[name])
        if (url.protocol !== 'https:' || url.username || url.password) throw new Error()
        if (name === 'instagram' && !['instagram.com', 'www.instagram.com'].includes(url.hostname)) throw new Error()
      } catch { invalid[name] = name === 'instagram' ? 'Informe o endereço HTTPS do perfil no Instagram.' : 'Informe um endereço HTTPS válido.' }
    }
    setErrors(invalid)
    setMessage('')
    setSaved(false)
    if (Object.keys(invalid).length) return
    submitting.current = true
    setPending(true)
    try {
      const result = await updateOrganization(payload)
      if (!mounted.current) return
      setOrganization(result)
      setValues(result)
      setSaved(true)
      updateAccount(result)
    } catch (failure) {
      if (!mounted.current) return
      const detail = failure.response?.data?.detail
      if (Array.isArray(detail)) {
        const invalidFields = {}
        for (const issue of detail) {
          const name = issue.loc?.[1]
          if (name === 'localizacao') invalidFields[issue.loc.slice(1).join('.')] = issue.msg
          else if (name === 'causa_ids') invalidFields.area_atuacao = issue.msg
          else if (fields.some(field => field.name === name) || publicFields.includes(name))
            invalidFields[name] = issue.msg
        }
        setErrors(invalidFields)
        setMessage('Confira os campos indicados e tente novamente.')
      } else {
        setMessage(
          typeof detail === 'string'
            ? detail
            : 'Não foi possível salvar o perfil. Tente novamente.',
        )
      }
    } finally {
      submitting.current = false
      if (mounted.current) setPending(false)
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link to="/organizacao">VolunJá</Link>
        <Link to="/organizacao">Voltar para minha área</Link>
      </header>
      <section className={styles.card}>
        <h1>Perfil institucional</h1>
        {loading && <p role="status">Carregando perfil…</p>}
        {loadError && (
          <>
            <p role="alert">Não foi possível carregar o perfil.</p>
            <button
              type="button"
              className={styles.submit}
              onClick={() => {
                setLoading(true)
                setLoadError(false)
                setAttempt(attempt + 1)
              }}
            >
              Tentar novamente
            </button>
          </>
        )}
        {!loading && !loadError && organization && (
          <>
            <dl className={styles.accountSummary}>
              <div><dt>Tipo de organização</dt>
                <dd>{organization.tipo === 'ONG' ? 'ONG' : 'Projeto social'}</dd></div>
              {organization.cpf_responsavel && <div><dt>CPF do responsável</dt><dd>{privateCpf(organization.cpf_responsavel)}</dd></div>}
              <div><dt>Situação do cadastro</dt>
                <dd>{!organization.homologada ? 'Aguardando aprovação'
                  : organization.origem_homologacao === 'AUTOMATICA' ? 'Aprovado automaticamente'
                    : organization.origem_homologacao === 'ADMIN' ? 'Aprovado pela administração' : 'Aprovado'}</dd></div>
            </dl>
            {organization.homologada_em && <p>Aprovação em {dateFormatter.format(new Date(organization.homologada_em))}.</p>}
            {organization.homologada && <Link to={`/organizacoes/${organization.id}`}>Ver perfil público</Link>}
            <form
              ref={formRef}
              noValidate
              aria-label="Editar perfil institucional"
              aria-busy={pending}
              onSubmit={submit}
            >
              <fieldset disabled={pending || uploading}>
                <legend>Dados institucionais e contatos</legend>
                <p>O e-mail de acesso, o telefone e os dados do responsável são reservados. Para divulgar um contato, use os canais públicos abaixo.</p>
                <div className={styles.grid}>
                  {fields.map(({ name, label, hint, ...props }) => {
                    if (name === 'area_atuacao') return <OrganizationCauseField
                      key={name}
                      ids={values.causa_ids}
                      legado={values.area_atuacao}
                      onChange={(ids, area) => { change('causa_ids', ids); change('area_atuacao', area) }}
                      error={errors.area_atuacao}
                      disabled={pending || uploading}
                    />
                    const required =
                      organization.tipo === 'ONG' || !['cnpj', 'razao_social'].includes(name)
                    return (
                      <div className={styles.field} key={name}>
                        <label htmlFor={name}>
                          {label}
                          {!required && ' (opcional)'}
                        </label>
                        {name === 'telefone' && String(organization.telefone ?? '').replace(/\D/g, '').length <= 11 ? (
                          <PhoneInput
                            {...props}
                            id={name}
                            name={name}
                            required={required}
                            value={values[name] ?? ''}
                            onValueChange={value => change(name, value)}
                            aria-invalid={Boolean(errors[name])}
                            aria-describedby={[`${name}-hint`, errors[name] ? `${name}-error` : '']
                              .filter(Boolean)
                              .join(' ')}
                          />
                        ) : (
                          <input
                            {...props}
                            id={name}
                            name={name}
                            required={required}
                            value={values[name] ?? ''}
                            onChange={event => change(name, event.target.value)}
                            aria-invalid={Boolean(errors[name])}
                            aria-describedby={
                              [hint ? `${name}-hint` : '', errors[name] ? `${name}-error` : '']
                                .filter(Boolean)
                                .join(' ') || undefined
                            }
                          />
                        )}
                        {hint && <small id={`${name}-hint`}>{hint}</small>}
                        {errors[name] && (
                          <span className={styles.error} id={`${name}-error`}>
                            {errors[name]}
                          </span>
                        )}
                      </div>
                    )
                  })}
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
                    rows={4}
                    maxLength={5000}
                    value={values.descricao ?? ''}
                    onChange={event => change('descricao', event.target.value)}
                    aria-invalid={Boolean(errors.descricao)}
                    aria-describedby={errors.descricao ? 'descricao-error' : undefined}
                  />
                  {errors.descricao && (
                    <span className={styles.error} id="descricao-error">
                      {errors.descricao}
                    </span>
                  )}
                </div>
                <fieldset>
                  <legend>Canais públicos (opcional)</legend>
                  <p>Estes canais serão exibidos para qualquer visitante. Os contatos reservados acima não são copiados para cá.</p>
                  <div className={styles.grid}>
                    {[
                      ['site', 'Site', 'url', 2000],
                      ['instagram', 'Instagram', 'url', 2000],
                      ['email_publico', 'E-mail público', 'email', 254],
                      ['telefone_publico', 'Telefone público', 'tel', 20],
                    ].map(([name, label, type, maxLength]) => <div className={styles.field} key={name}>
                      <label htmlFor={name}>{label}</label>
                      {name === 'telefone_publico' ? <PhoneInput id={name} name={name} value={values[name] ?? ''} onValueChange={value => change(name, value)} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? `${name}-error` : undefined} />
                        : <input id={name} name={name} type={type} maxLength={maxLength} value={values[name] ?? ''} onChange={event => change(name, event.target.value)} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? `${name}-error` : undefined} />}
                      {errors[name] && <span className={styles.error} id={`${name}-error`}>{errors[name]}</span>}
                    </div>)}
                  </div>
                </fieldset>
                <OrganizationMediaFields value={values} onChange={change} disabled={pending} onPendingChange={setUploading} />
                {message && (
                  <p role="alert" className={styles.error}>
                    {message}
                  </p>
                )}
                <button type="submit" className={styles.submit}>
                  {pending ? 'Salvando…' : 'Salvar alterações'}
                </button>
              </fieldset>
            </form>
            {saved && <p role="status">Perfil atualizado com sucesso.</p>}
            {pending && <p role="status">Salvando perfil…</p>}
          </>
        )}
      </section>
    </main>
  )
}
