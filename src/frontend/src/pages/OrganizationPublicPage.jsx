import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getPublicOrganization } from '../services/organizationService'
import { formatPhone } from '../utils/accountFields'
import styles from './OrganizationSignup.module.css'

const data = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'America/Sao_Paulo' })

export default function OrganizationPublicPage() {
  const { id } = useParams()
  const [tentativa, setTentativa] = useState(0)
  const [resposta, setResposta] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    getPublicOrganization(id, controller.signal).then(organization => {
      if (!controller.signal.aborted) setResposta({ id, tentativa, organization })
    }).catch(failure => {
      if (!controller.signal.aborted) setResposta({ id, tentativa, status: failure.response?.status })
    })
    return () => controller.abort()
  }, [id, tentativa])
  const carregando = resposta?.id !== id || resposta?.tentativa !== tentativa
  const organization = !carregando && resposta?.organization
  const indisponivel = [404, 422].includes(resposta?.status)

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link to="/">VolunJá</Link>
        <Link to="/vagas">Explorar vagas</Link>
      </header>
      <article className={styles.card}>
        {carregando ? <p role="status">Carregando organização…</p> : !organization ? <>
          <h1>{indisponivel ? 'Organização não encontrada' : 'Não foi possível carregar a organização'}</h1>
          <p>{indisponivel ? 'Este perfil não está disponível para consulta pública.' : 'Confira sua conexão e tente novamente.'}</p>
          {!indisponivel && <button className={styles.submit} onClick={() => setTentativa(value => value + 1)}>Tentar novamente</button>}
        </> : <>
          {organization.capa_url && <img className={styles.cover} src={organization.capa_url} alt={`Capa de ${organization.nome}`} />}
          <header className={styles.identity}>
            {organization.logo_url && <img className={styles.logo} src={organization.logo_url} alt={`Logo de ${organization.nome}`} />}
            <div>
              <h1>{organization.nome}</h1>
              <p>{organization.tipo === 'ONG' ? 'ONG' : 'Projeto social'}{organization.cidade && ` · ${[organization.cidade, organization.estado].filter(Boolean).join(' / ')}`}</p>
            </div>
          </header>
          <section className={styles.profileSection} aria-labelledby="sobre-organizacao">
            <h2 id="sobre-organizacao">Sobre a organização</h2>
            <p className={styles.description}>{organization.descricao || 'Esta organização ainda não publicou uma descrição.'}</p>
            {organization.causas?.length ? <ul className={styles.causes} aria-label="Áreas de atuação">{organization.causas.map(causa => <li key={causa.id}>{causa.nome}</li>)}</ul> : organization.area_atuacao && <p>Área de atuação: {organization.area_atuacao}</p>}
          </section>
          <section className={styles.profileSection} aria-labelledby="contatos-institucionais">
            <h2 id="contatos-institucionais">Contatos institucionais</h2>
            {!organization.site && !organization.instagram && !organization.email_publico && !organization.telefone_publico && <p>Nenhum canal público informado.</p>}
            <ul className={styles.contacts}>
              {organization.site && <li><a href={organization.site} target="_blank" rel="noopener noreferrer">Site da organização</a></li>}
              {organization.instagram && <li><a href={organization.instagram} target="_blank" rel="noopener noreferrer">Instagram</a></li>}
              {organization.email_publico && <li><a href={`mailto:${organization.email_publico}`}>{organization.email_publico}</a></li>}
              {organization.telefone_publico && <li><a href={`tel:+55${organization.telefone_publico}`}>{formatPhone(organization.telefone_publico)}</a></li>}
            </ul>
          </section>
          {organization.galeria?.length > 0 && <section className={styles.profileSection} aria-labelledby="galeria-organizacao">
            <h2 id="galeria-organizacao">Galeria</h2>
            <ul className={styles.gallery}>{organization.galeria.map((url, i) => <li key={url}><img src={url} alt={`${organization.nome}, imagem ${i + 1}`} loading="lazy" /></li>)}</ul>
          </section>}
          <section className={styles.profileSection} aria-labelledby="cadastro-organizacao">
            <h2 id="cadastro-organizacao">Cadastro</h2>
            {organization.criado_em && <p>No VolunJá desde {data.format(new Date(organization.criado_em))}.</p>}
            <p>{organization.origem_homologacao === 'AUTOMATICA' ? 'Cadastro aprovado automaticamente.' : organization.origem_homologacao === 'ADMIN' ? 'Cadastro aprovado pela administração.' : 'Cadastro aprovado.'}</p>
            {organization.homologada_em ? <p>Aprovação em {data.format(new Date(organization.homologada_em))}.</p> : <p>Data de aprovação indisponível para este cadastro.</p>}
          </section>
        </>}
      </article>
    </main>
  )
}
