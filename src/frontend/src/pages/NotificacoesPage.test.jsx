import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { useAuth } from '../hooks/useAuth'
import { getProfile } from '../services/authService'
import http from '../services/http'
import { contarNaoLidas, NOTIFICACOES_ALTERADAS } from '../services/notificacoesService'

vi.mock('../hooks/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('../services/authService', () => ({ getProfile: vi.fn() }))
vi.mock('../services/organizationService', () => ({ listOrganizationVagas: async () => ({ itens: [], total_paginas: 0 }) }))

const ong = { id: 1, nome: 'ONG Teste', perfil: 'ORGANIZACAO', tipo: 'ONG' }
const voluntario = { id: 2, nome: 'Ana', perfil: 'VOLUNTARIO' }

function aviso(id, campos = {}) {
  return {
    id,
    tipo: 'NOVA_CANDIDATURA',
    titulo: 'Nova candidatura recebida',
    mensagem: `Uma pessoa voluntária se candidatou à vaga “Vaga ${id}”.`,
    link: '/organizacao/vagas',
    lida: false,
    lida_em: null,
    criado_em: '2026-11-29T13:30:00Z',
    ...campos,
  }
}

function lista(itens, { total = itens.length, naoLidas, temMais = false } = {}) {
  return {
    data: {
      itens,
      total,
      total_nao_lidas: naoLidas ?? itens.filter((item) => !item.lida).length,
      tem_mais: temMais,
      por_pagina: 20,
    },
  }
}

function resposta(itens) {
  return { data: { itens, pagina: 1, total_paginas: 1 } }
}

function abrir(caminho, usuario = ong) {
  useAuth.mockReturnValue({ usuario, loading: false })
  return render(
    <MemoryRouter initialEntries={[caminho]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.restoreAllMocks()
  getProfile.mockResolvedValue({})
  contarNaoLidas.mockResolvedValue(0)
})

describe('notificações', () => {
  it('lista os avisos da organização, com data de Brasília e link interno', async () => {
    const get = vi.spyOn(http, 'get').mockResolvedValue(lista([aviso(2), aviso(1, { lida: true })]))
    abrir('/organizacao/notificacoes')

    const itens = await screen.findAllByRole('listitem')
    expect(get).toHaveBeenCalledWith('/notificacoes/me', expect.objectContaining({ params: { por_pagina: 20 } }))
    expect(screen.getByRole('status')).toHaveTextContent('1 aviso não lido.')
    expect(itens).toHaveLength(2)
    expect(within(itens[0]).getByText('Não lido')).toBeInTheDocument()
    expect(within(itens[0]).getByText('29/11/2026, 10:30')).toBeInTheDocument()
    expect(within(itens[0]).getByRole('link', { name: 'Abrir' })).toHaveAttribute('href', '/organizacao/vagas')
    expect(within(itens[1]).queryByText('Não lido')).not.toBeInTheDocument()
    expect(within(itens[1]).queryByRole('button', { name: 'Marcar como lido' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Notificações' })).toHaveAttribute('href', '/organizacao/notificacoes')
  })

  it('marca um aviso e depois todos como lidos', async () => {
    const user = userEvent.setup()
    vi.spyOn(http, 'get').mockResolvedValue(lista([aviso(3), aviso(2)]))
    const post = vi.spyOn(http, 'post').mockImplementation(async (url) => (
      url === '/notificacoes/3/leitura'
        ? { data: aviso(3, { lida: true, lida_em: '2026-11-29T14:00:00Z' }) }
        : { data: { marcadas: 1 } }
    ))
    abrir('/organizacao/notificacoes')

    const [primeiro] = await screen.findAllByRole('listitem')
    await user.click(within(primeiro).getByRole('button', { name: 'Marcar como lido' }))
    expect(post).toHaveBeenCalledWith('/notificacoes/3/leitura')
    expect(within(primeiro).queryByText('Não lido')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('1 aviso não lido.')

    await user.click(screen.getByRole('button', { name: 'Marcar todos como lidos' }))
    expect(post).toHaveBeenCalledWith('/notificacoes/me/leitura')
    expect(screen.queryByText('Não lido')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Nenhum aviso pendente.')
    expect(screen.queryByRole('button', { name: 'Marcar todos como lidos' })).not.toBeInTheDocument()
  })

  it('mantém o aviso como não lido quando a marcação falha', async () => {
    const user = userEvent.setup()
    vi.spyOn(http, 'get').mockResolvedValue(lista([aviso(1)]))
    vi.spyOn(http, 'post').mockRejectedValue(new Error('rede'))
    abrir('/organizacao/notificacoes')

    const [item] = await screen.findAllByRole('listitem')
    await user.click(within(item).getByRole('button', { name: 'Marcar como lido' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível marcar o aviso como lido')
    expect(within(item).getByText('Não lido')).toBeInTheDocument()
  })

  it('mostra a falha de carregamento e permite tentar novamente', async () => {
    const user = userEvent.setup()
    const get = vi.spyOn(http, 'get')
      .mockRejectedValueOnce(new Error('rede'))
      .mockResolvedValueOnce(lista([aviso(1)]))
    abrir('/organizacao/notificacoes')

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar seus avisos.')
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findAllByRole('listitem')).toHaveLength(1)
    expect(get).toHaveBeenCalledTimes(2)
  })

  it('carrega a próxima página a partir do último aviso exibido', async () => {
    const user = userEvent.setup()
    const primeiros = Array.from({ length: 20 }, (_, indice) => aviso(30 - indice))
    const get = vi.spyOn(http, 'get')
      .mockResolvedValueOnce(lista(primeiros, { total: 21, temMais: true }))
      .mockResolvedValueOnce(lista([aviso(10)], { total: 21, naoLidas: 21 }))
    abrir('/organizacao/notificacoes')

    expect(await screen.findAllByRole('listitem')).toHaveLength(20)
    await user.click(screen.getByRole('button', { name: 'Carregar mais' }))
    expect(await screen.findByText(/Vaga 10/)).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(21)
    expect(get).toHaveBeenLastCalledWith('/notificacoes/me', expect.objectContaining({ params: { antes_de: 11, por_pagina: 20 } }))
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).not.toBeInTheDocument()
  })

  it('não repete avisos quando um novo chega entre as páginas', async () => {
    const user = userEvent.setup()
    const primeiros = Array.from({ length: 20 }, (_, indice) => aviso(30 - indice))
    // O aviso 31 chegou depois da primeira consulta e eleva o total para 22.
    // Mesmo que o servidor devolvesse de novo o aviso 11, ele aparece uma vez só.
    vi.spyOn(http, 'get')
      .mockResolvedValueOnce(lista(primeiros, { total: 21, temMais: true }))
      .mockResolvedValueOnce(lista([aviso(11), aviso(10)], { total: 22, naoLidas: 22 }))
    abrir('/organizacao/notificacoes')

    expect(await screen.findAllByRole('listitem')).toHaveLength(20)
    await user.click(screen.getByRole('button', { name: 'Carregar mais' }))
    expect(await screen.findByText(/Vaga 10/)).toBeInTheDocument()
    const ids = screen.getAllByRole('listitem').map((item) => item.getAttribute('aria-labelledby'))
    expect(ids).toHaveLength(21)
    expect(new Set(ids).size).toBe(21)
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).not.toBeInTheDocument()
  })

  it('não transforma link externo em atalho', async () => {
    vi.spyOn(http, 'get').mockResolvedValue(lista([
      aviso(1, { link: 'https://exemplo.com' }),
      aviso(2, { link: '//exemplo.com' }),
    ]))
    abrir('/organizacao/notificacoes')

    expect(await screen.findAllByRole('listitem')).toHaveLength(2)
    expect(screen.queryByRole('link', { name: 'Abrir' })).not.toBeInTheDocument()
  })

  it('substitui a página provisória do voluntário pela lista real', async () => {
    vi.spyOn(http, 'get').mockResolvedValue(lista([]))
    abrir('/voluntario/notificacoes', voluntario)

    expect(await screen.findByText('Você ainda não recebeu avisos.')).toBeInTheDocument()
    expect(screen.queryByText('Este recurso ainda está em desenvolvimento.')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Notificações' })).toHaveAttribute('href', '/voluntario/notificacoes')
    expect(screen.getByRole('navigation', { name: 'Navegação do voluntário' })).toBeInTheDocument()
  })

  it('leva da área da organização até as notificações', async () => {
    const user = userEvent.setup()
    vi.spyOn(http, 'get').mockResolvedValue(lista([]))
    abrir('/organizacao')

    const painel = await screen.findByRole('region', { name: 'Sua organização' })
    await user.click(within(painel).getByRole('link', { name: 'Notificações' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Notificações' })).toBeInTheDocument()
  })
})

describe('abrir um aviso', () => {
  function respostasPorRota(avisos) {
    return async (url) => (url === '/notificacoes/me' ? lista(avisos) : resposta([]))
  }

  it('marca como lido ao abrir e leva ao destino', async () => {
    const user = userEvent.setup()
    vi.spyOn(http, 'get').mockImplementation(respostasPorRota([aviso(7)]))
    const post = vi.spyOn(http, 'post').mockResolvedValue({ data: aviso(7, { lida: true }) })
    abrir('/organizacao/notificacoes')

    await user.click(await screen.findByRole('link', { name: 'Abrir' }))
    expect(post).toHaveBeenCalledWith('/notificacoes/7/leitura')
    expect(await screen.findByRole('heading', { level: 1, name: 'Suas vagas' })).toBeInTheDocument()
  })

  it('não repete a marcação de um aviso já lido', async () => {
    const user = userEvent.setup()
    vi.spyOn(http, 'get').mockImplementation(respostasPorRota([aviso(7, { lida: true })]))
    const post = vi.spyOn(http, 'post')
    abrir('/organizacao/notificacoes')

    await user.click(await screen.findByRole('link', { name: 'Abrir' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Suas vagas' })).toBeInTheDocument()
    expect(post).not.toHaveBeenCalled()
  })

  it('abre o destino mesmo se a marcação falhar e pede nova contagem ao sino', async () => {
    const user = userEvent.setup()
    vi.spyOn(http, 'get').mockImplementation(respostasPorRota([aviso(7)]))
    vi.spyOn(http, 'post').mockRejectedValue(new Error('rede'))
    const eventos = []
    const registrar = (evento) => eventos.push(evento.detail)
    window.addEventListener(NOTIFICACOES_ALTERADAS, registrar)
    try {
      abrir('/organizacao/notificacoes')
      await user.click(await screen.findByRole('link', { name: 'Abrir' }))
      expect(await screen.findByRole('heading', { level: 1, name: 'Suas vagas' })).toBeInTheDocument()
      // Primeiro desconta na hora; depois da falha, pede a contagem real ao servidor.
      await vi.waitFor(() => expect(eventos.at(-1)).toBeNull())
      expect(eventos).toContainEqual({ naoLidas: 0 })
    } finally {
      window.removeEventListener(NOTIFICACOES_ALTERADAS, registrar)
    }
  })
})

// O painel da organização também tem um link "Notificações"; o sino fica no cabeçalho.
const cabecalho = () => within(screen.getByRole('banner'))

describe('sino do cabeçalho', () => {
  it('mostra a quantidade de avisos não lidos e limita a exibição em 9+', async () => {
    vi.spyOn(http, 'get').mockResolvedValue(resposta([]))
    contarNaoLidas.mockResolvedValue(3)
    const { unmount } = abrir('/organizacao')

    const sino = await cabecalho().findByRole('link', { name: 'Notificações, 3 não lidas' })
    expect(sino).toHaveAttribute('href', '/organizacao/notificacoes')
    expect(sino).toHaveTextContent('3')
    unmount()

    contarNaoLidas.mockResolvedValue(12)
    abrir('/organizacao')
    expect(await cabecalho().findByRole('link', { name: 'Notificações, 12 não lidas' })).toHaveTextContent('9+')
  })

  it('não mostra contador quando tudo foi lido', async () => {
    vi.spyOn(http, 'get').mockResolvedValue(resposta([]))
    contarNaoLidas.mockResolvedValue(0)
    abrir('/organizacao')

    const sino = await cabecalho().findByRole('link', { name: 'Notificações' })
    await act(async () => {})
    expect(sino).toHaveTextContent('')
  })

  it('zera o contador quando a página marca todos como lidos', async () => {
    const user = userEvent.setup()
    vi.spyOn(http, 'get').mockResolvedValue(lista([aviso(2), aviso(1)]))
    vi.spyOn(http, 'post').mockResolvedValue({ data: { marcadas: 2 } })
    contarNaoLidas.mockResolvedValue(2)
    abrir('/organizacao/notificacoes')

    expect(await cabecalho().findByRole('link', { name: 'Notificações, 2 não lidas' })).toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: 'Marcar todos como lidos' }))
    expect(await cabecalho().findByRole('link', { name: 'Notificações' })).toHaveTextContent('')
  })

  it('não deixa uma contagem antiga desfazer a leitura de todos', async () => {
    const user = userEvent.setup()
    vi.spyOn(http, 'get').mockResolvedValue(lista([aviso(2), aviso(1)]))
    vi.spyOn(http, 'post').mockResolvedValue({ data: { marcadas: 2 } })
    contarNaoLidas.mockResolvedValue(2)
    abrir('/organizacao/notificacoes')
    expect(await cabecalho().findByRole('link', { name: 'Notificações, 2 não lidas' })).toBeInTheDocument()

    // Uma consulta do sino fica pendente enquanto o titular marca tudo como lido.
    let responderAntiga
    contarNaoLidas.mockImplementationOnce(() => new Promise((resolver) => { responderAntiga = resolver }))
    fireEvent.focus(window)
    expect(responderAntiga).toBeTypeOf('function')
    await user.click(await screen.findByRole('button', { name: 'Marcar todos como lidos' }))
    expect(await cabecalho().findByRole('link', { name: 'Notificações' })).toHaveTextContent('')

    await act(async () => responderAntiga(2))
    expect(cabecalho().getByRole('link', { name: 'Notificações' })).toHaveTextContent('')
  })

  it('consulta de novo ao voltar para a janela', async () => {
    vi.spyOn(http, 'get').mockResolvedValue(resposta([]))
    contarNaoLidas.mockResolvedValue(0)
    abrir('/organizacao')
    await cabecalho().findByRole('link', { name: 'Notificações' })

    contarNaoLidas.mockResolvedValue(1)
    fireEvent.focus(window)
    expect(await cabecalho().findByRole('link', { name: 'Notificações, 1 não lida' })).toHaveTextContent('1')
  })

  it('não consulta avisos para o administrador', async () => {
    vi.spyOn(http, 'get').mockResolvedValue({ data: { itens: [], total: 0 } })
    abrir('/vagas', { id: 9, nome: 'Admin', perfil: 'ADMINISTRADOR' })

    await cabecalho().findByRole('link', { name: 'Buscar vagas' })
    expect(screen.queryByRole('link', { name: /Notificações/ })).not.toBeInTheDocument()
    expect(contarNaoLidas).not.toHaveBeenCalled()
  })
})
