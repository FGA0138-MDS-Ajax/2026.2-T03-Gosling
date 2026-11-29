import { causaPorNome, useCausas } from '../hooks/useCausas'
import styles from '../pages/OrganizationSignup.module.css'

export default function OrganizationCauseField({ ids, legado, onChange, error, disabled }) {
  const catalogo = useCausas()
  const disponiveis = catalogo.itens.filter(causa => causa.ativo)
  const id = ids?.[0] ?? causaPorNome(catalogo.itens, legado)?.id
  const causaAtual = disponiveis.find(causa => causa.id === id)

  return (
    <div className={styles.field}>
      <label htmlFor="area_atuacao">Área de atuação</label>
      <select
        id="area_atuacao"
        name="area_atuacao"
        value={id ?? ''}
        disabled={disabled || catalogo.carregando || Boolean(catalogo.erro)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'area_atuacao-error' : undefined}
        onChange={event => {
          const causa = disponiveis.find(item => item.id === Number(event.target.value))
          if (causa) onChange([causa.id], causa.nome)
        }}
      >
        <option value="" disabled>{legado && !id ? `Área atual: ${legado}` : 'Selecione uma área de atuação'}</option>
        {id && !causaAtual && <option value={id}>{legado || 'Área salva anteriormente'}</option>}
        {disponiveis.map(causa => <option key={causa.id} value={causa.id}>{causa.nome}</option>)}
      </select>
      {catalogo.carregando && <small role="status">Carregando áreas de atuação…</small>}
      {catalogo.erro && (
        <>
          <small role="alert">{catalogo.erro}</small>
          <button className={styles.mediaAction} type="button" onClick={catalogo.recarregar}>Tentar carregar as áreas</button>
        </>
      )}
      {error && <span className={styles.error} id="area_atuacao-error">{error}</span>}
    </div>
  )
}
