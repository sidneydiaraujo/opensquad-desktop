import { describe, expect, it } from 'vitest'
import { ATUALIZAR_BLOCOS, CRIAR_BLOCOS, LER } from './blocos/definicoes'
import { CRIAR as FERRAMENTA, ESPERAR, type Ferramentas, type PedidoColega } from './ferramentas'
import { conferirPedido, responderRpc } from './protocolo'

const pedidos: PedidoColega[][] = []
const paralelos: boolean[] = []
let esperas = 0
const blocos: Array<[string, unknown]> = []
const anotar = (nome: string) => async (args: unknown) => {
  blocos.push([nome, args])
  return { texto: `fiz ${nome}` }
}
const chamar: Ferramentas = {
  ler: anotar(LER),
  criarBlocos: anotar(CRIAR_BLOCOS),
  atualizarBlocos: anotar(ATUALIZAR_BLOCOS),
  criar: async (c, paralelo) => {
    pedidos.push(c)
    paralelos.push(paralelo)
    return { texto: 'criados' }
  },
  esperar: async () => {
    esperas++
    return { texto: 'terminaram' }
  },
}
const rpc = (method: string, params?: unknown, id: unknown = 1) => responderRpc({ jsonrpc: '2.0', id, method, params }, chamar, '0.4.6')

describe('responderRpc: ferramenta que lanca (R1.3)', () => {
  const quebrada: Ferramentas = {
    ...chamar,
    criar: async () => {
      throw new Error('disco cheio')
    },
    esperar: async () => {
      throw new Error('fila sumiu')
    },
  }
  const chamarQuebrada = (name: string, args?: unknown) =>
    responderRpc({ jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name, arguments: args } }, quebrada, '0.4.6')

  it('responde erro JSON-RPC na hora, com o motivo, nas duas ferramentas', async () => {
    const args = { colegas: [{ papel: 'Testador', tarefa: 'testar' }] }
    expect(await chamarQuebrada(FERRAMENTA, args)).toEqual({
      jsonrpc: '2.0',
      id: 7,
      error: { code: -32603, message: 'Erro no Mãozinha: disco cheio' },
    })
    expect(await chamarQuebrada(ESPERAR)).toMatchObject({ error: { message: 'Erro no Mãozinha: fila sumiu' } })
  })
})

describe('responderRpc (A19)', () => {
  it('initialize devolve a versao pedida, a ferramenta e o nome; notificacao nao tem resposta', async () => {
    expect(await rpc('initialize', { protocolVersion: '2025-03-26' })).toEqual({
      jsonrpc: '2.0',
      id: 1,
      result: { protocolVersion: '2025-03-26', capabilities: { tools: {} }, serverInfo: { name: 'maozinha', version: '0.4.6' } },
    })
    expect(await responderRpc({ jsonrpc: '2.0', method: 'notifications/initialized' }, chamar, 'x')).toBeNull()
  })

  it('tools/list: criar_colegas (no maximo 4), esperar_colegas e as 3 da lousa', async () => {
    const r = (await rpc('tools/list')) as { result: { tools: Array<{ name: string; inputSchema: { properties: { colegas: { maxItems: number } } } }> } }
    expect(r.result.tools.map((t) => t.name)).toEqual([FERRAMENTA, ESPERAR, LER, CRIAR_BLOCOS, ATUALIZAR_BLOCOS])
    expect(r.result.tools[0]?.inputSchema.properties.colegas.maxItems).toBe(4)
  })

  it('tools/call valido chama com papel e tarefa limpos e devolve o texto', async () => {
    pedidos.length = 0
    const r = await rpc('tools/call', { name: FERRAMENTA, arguments: { colegas: [{ papel: ' Testador ', tarefa: 'testar o login' }] } })
    expect(pedidos).toEqual([[{ papel: 'Testador', tarefa: 'testar o login' }]])
    expect(r).toEqual({ jsonrpc: '2.0', id: 1, result: { content: [{ type: 'text', text: 'criados' }], isError: false } })
  })

  it('paralelo vai junto (sem ele, falso); esperar_colegas chama a espera', async () => {
    paralelos.length = 0
    await rpc('tools/call', { name: FERRAMENTA, arguments: { colegas: [{ papel: 'a', tarefa: 'b' }], paralelo: true } })
    await rpc('tools/call', { name: FERRAMENTA, arguments: { colegas: [{ papel: 'a', tarefa: 'b' }] } })
    expect(paralelos).toEqual([true, false])
    const r = await rpc('tools/call', { name: ESPERAR, arguments: {} })
    expect(esperas).toBe(1)
    expect(r).toMatchObject({ result: { content: [{ text: 'terminaram' }] } })
  })

  it('mais de 4, papel vazio ou ferramenta desconhecida: recusa sem chamar', async () => {
    pedidos.length = 0
    const cinco = Array.from({ length: 5 }, () => ({ papel: 'a', tarefa: 'b' }))
    const r = (await rpc('tools/call', { name: FERRAMENTA, arguments: { colegas: cinco } })) as { result: { isError: boolean } }
    expect(r.result.isError).toBe(true)
    await rpc('tools/call', { name: FERRAMENTA, arguments: { colegas: [{ papel: '  ', tarefa: 'b' }] } })
    expect(await rpc('tools/call', { name: 'apagar_tudo', arguments: {} })).toMatchObject({ error: { code: -32602 } })
    expect(await rpc('resources/list')).toMatchObject({ error: { code: -32601 } })
    expect(pedidos).toEqual([])
  })

  it('lixo ou lote: pedido invalido', async () => {
    expect(await responderRpc([{ id: 1, method: 'ping' }], chamar, 'x')).toMatchObject({ error: { code: -32600 } })
    expect(await responderRpc('oi', chamar, 'x')).toMatchObject({ error: { code: -32600 } })
  })
})

describe('responderRpc: ferramentas da lousa (T42.4)', () => {
  const chamarBloco = (name: string, args?: unknown) => rpc('tools/call', { name, arguments: args })

  it('cada uma chega com os argumentos ja conferidos (e os padroes do esquema)', async () => {
    blocos.length = 0
    await chamarBloco(LER, {})
    await chamarBloco(LER, { pagina: 3 })
    await chamarBloco(CRIAR_BLOCOS, { blocos: [{ ref: 'a', tipo: 'sticky', x: 0, y: 0, texto: 'oi' }] })
    const r = await chamarBloco(ATUALIZAR_BLOCOS, { blocos: [{ id: 'b_1', rev: 0, cor: 'azul' }] })
    expect(blocos).toEqual([
      [LER, 1],
      [LER, 3],
      [CRIAR_BLOCOS, { blocos: [{ ref: 'a', tipo: 'sticky', x: 0, y: 0, texto: 'oi' }], conectores: [] }],
      [ATUALIZAR_BLOCOS, [{ id: 'b_1', rev: 0, cor: 'azul' }]],
    ])
    expect(r).toMatchObject({ result: { content: [{ text: `fiz ${ATUALIZAR_BLOCOS}` }], isError: false } })
  })

  it('argumento fora do esquema: isError com a frase e o campo, sem chamar', async () => {
    blocos.length = 0
    const r = (await chamarBloco(ATUALIZAR_BLOCOS, { blocos: [] })) as { result: { isError: boolean; content: Array<{ text: string }> } }
    expect(r.result.isError).toBe(true)
    expect(r.result.content[0]?.text).toContain('cada um com id e rev')
    expect(r.result.content[0]?.text).toContain('campo blocos')
    const cor = (await chamarBloco(CRIAR_BLOCOS, { blocos: [{ ref: 'a', tipo: 'sticky', x: 0, y: 0, cor: 'roxo-neon' }] })) as { result: { isError: boolean } }
    expect(cor.result.isError).toBe(true)
    expect(((await chamarBloco(LER, { pagina: 0 })) as { result: { isError: boolean } }).result.isError).toBe(true)
    expect(blocos).toEqual([])
  })

  it('nome herdado do objeto nao vira ferramenta', async () => {
    expect(await chamarBloco('toString', {})).toMatchObject({ error: { code: -32602 } })
    expect(await chamarBloco('__proto__', {})).toMatchObject({ error: { code: -32602 } })
  })
})

describe('conferirPedido', () => {
  const CHAVE = 'a'.repeat(64)
  const dono = (c: string) => (c === CHAVE ? 'q1' : undefined)
  const base = { metodo: 'POST', caminho: '/mcp', host: '127.0.0.1:5000', origem: undefined, autorizacao: `Bearer ${CHAVE}` }

  it('POST /mcp do proprio PC com a chave do quadro: o quadro', () => {
    expect(conferirPedido(base, 5000, dono)).toEqual({ quadroId: 'q1' })
  })

  it('pagina da web (Origin), outro Host, sem chave ou chave de ninguem: recusa', () => {
    expect(conferirPedido({ ...base, origem: 'https://site.com' }, 5000, dono)).toEqual({ status: 403 })
    expect(conferirPedido({ ...base, host: 'malicioso.com:5000' }, 5000, dono)).toEqual({ status: 403 })
    expect(conferirPedido({ ...base, autorizacao: undefined }, 5000, dono)).toEqual({ status: 401 })
    expect(conferirPedido({ ...base, autorizacao: `Bearer ${'b'.repeat(64)}` }, 5000, dono)).toEqual({ status: 401 })
  })

  it('GET (fluxo SSE) e outro caminho: 405 e 404', () => {
    expect(conferirPedido({ ...base, metodo: 'GET' }, 5000, dono)).toEqual({ status: 405 })
    expect(conferirPedido({ ...base, caminho: '/' }, 5000, dono)).toEqual({ status: 404 })
  })
})
