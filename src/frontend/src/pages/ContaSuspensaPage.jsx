import { useEffect, useState } from 'react'
import { Header } from '../components/ui/Layout'
import { useAuth } from '../hooks/useAuth'
import { decisoesDaConta, erroModeracao, recorrerPelaConta } from '../services/moderacaoService'
import { Decisao } from './PortalRecursosPage'
import s from './Moderacao.module.css'

// RF25: a conta suspensa pela moderação só vê a medida, recorre ou sai da conta.
export default function ContaSuspensaPage() {
  const { usuario, logout, refreshSession } = useAuth()
  const [revisao, setRevisao] = useState(0)
  const [resultado, setResultado] = useState({ revisao: -1 })
  const [mensagem, setMensagem] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    decisoesDaConta({ pagina: 1, por_pagina: 20 }, controller.signal)
      .then(lista => { if (!controller.signal.aborted) setResultado({ revisao, lista }) })
      .catch(error => { if (!controller.signal.aborted) setResultado({ revisao, erro: erroModeracao(error) }) })
    return () => controller.abort()
  }, [revisao])
  const carregando = resultado.revisao !== revisao
  function atualizar() {
    setMensagem('Recurso enviado. A administração vai analisar e responder nesta página.')
    setRevisao(n => n + 1)
  }
  return <div className={s.page}>
    <Header><button type="button" className={s.secondary} onClick={() => logout()}>Sair da conta</button></Header>
    <main className={s.main}>
      <h1>Sua conta está suspensa</h1>
      <p>{usuario.nome}, uma decisão da moderação suspendeu o acesso à sua conta. Enquanto a medida estiver em vigor, as demais áreas do VolunJá ficam indisponíveis.</p>
      <p className={s.muted}>Leia a justificativa da administração. Se discordar, envie um recurso: a análise e a resposta aparecem aqui.</p>
      <p role="status" className={s.feedback}>{mensagem}</p>
      {carregando ? <p role="status">Carregando a decisão…</p>
        : resultado.erro ? <><p role="alert" className={s.error}>{resultado.erro}</p><button type="button" className={s.secondary} onClick={() => setRevisao(n => n + 1)}>Tentar novamente</button></>
          : resultado.lista.itens.map(d => <Decisao key={d.id} decisao={d} enviar={recorrerPelaConta} onSave={atualizar} />)}
      <div className={s.line}>
        <button type="button" className={s.secondary} onClick={() => refreshSession()}>Verificar minha conta novamente</button>
        <button type="button" className={s.primary} onClick={() => logout()}>Sair da conta</button>
      </div>
    </main>
  </div>
}
