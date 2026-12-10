import { describe, expect, it } from 'vitest'
import type { Bloco, DocumentoBlocos } from '../../shared/blocos'
import { contextoDaSelecao } from '../../shared/blocos/contexto'
import type { Quadro } from '../../shared/model'
import {
  AVISO_CLAUDE_FECHADO,
  AVISO_CODEX_FECHADO,
  AVISO_SEM_AGENTE,
  AVISO_VAZIO,
  avisoGrande,
  enviarBlocos,
  juntarAvisos,
  type DepsEnviar,
} from './enviar'

const sticky = (id: string, texto: string, x = 0): Bloco => ({
  id, tipo: 'sticky', texto, cor: 'amarelo', z: 0, rev: 0, origem: { de: 'usuario' },
  caixa: { x, y: 0, largura: 200, altura: 120 },
})
const DOC: DocumentoBlocos = { versao: 1, blocos: [sticky('b_a', 'Ideia'), sticky('b_b', 'Outra', 300)], conectores: [] }
const quadro = (id: string, perfilId: string, tipo: Quadro['tipo'] = 'agente'): Quadro => ({
  id, repoId: 'r1', perfilId, tipo, titulo: id, caixa: { x: 0, y: 0, largura: 600, altura: 400 },
})
const QUADROS = [quadro('q_c1', 'pessoal'), quadro('q_c2', 'pessoal'), quadro('q_x', 'codex'), quadro('q_o', 'opencode'), quadro('q_t', 'pessoal', 'terminal')]

function falsas(abertos: string[] = [], doc: DocumentoBlocos = DOC) {
  const fila: [string, string][] = []
  const digitados: [string, string][] = []
  const deps: DepsEnviar = {
    doc: () => doc,
    quadro: (id) => QUADROS.find((q) => q.id === id) ?? null,
    provedor: (p) => (p === 'pessoal' ? 'claude' : p === 'codex' ? 'codex' : p === 'opencode' ? 'opencode' : null),
    aberto: (id) => abertos.includes(id),
    enfileirar: async (id, texto) => void fila.push([id, texto]),
    digitar: async (id, texto) => (digitados.push([id, texto]), true),
  }
  return { deps, fila, digitados }
}

const esperado = (pedido?: string): string => {
  const c = contextoDaSelecao(DOC, ['b_a'], pedido)
  if (!c.ok) throw new Error('o contexto devia dar certo')
  return c.texto
}

describe('enviarBlocos', () => {
  it('Claude aberto vai para a fila com o texto exato, sem aviso', async () => {
    const { deps, fila, digitados } = falsas(['q_c1'])
    const r = await enviarBlocos(deps, { blocoIds: ['b_a'], quadroIds: ['q_c1'], pedido: 'resuma' })
    expect(r).toEqual({ enviados: ['q_c1'], aviso: null })
    expect(fila).toEqual([['q_c1', esperado('resuma')]])
    expect(digitados).toEqual([])
  })

  it('Claude fechado entra na fila, mas o aviso diz que so chega quando abrir', async () => {
    const { deps, fila } = falsas()
    const r = await enviarBlocos(deps, { blocoIds: ['b_a'], quadroIds: ['q_c1'] })
    expect(r).toEqual({ enviados: ['q_c1'], aviso: AVISO_CLAUDE_FECHADO })
    expect(fila).toEqual([['q_c1', esperado()]])
  })

  it('dois Claude recebem o mesmo texto; id repetido conta uma vez', async () => {
    const { deps, fila } = falsas()
    const r = await enviarBlocos(deps, { blocoIds: ['b_a'], quadroIds: ['q_c1', 'q_c2', 'q_c1'] })
    expect(r.enviados).toEqual(['q_c1', 'q_c2'])
    expect(fila.map(([, t]) => t)).toEqual([esperado(), esperado()])
  })

  it('Codex aberto digita direto', async () => {
    const { deps, fila, digitados } = falsas(['q_x'])
    const r = await enviarBlocos(deps, { blocoIds: ['b_a'], quadroIds: ['q_x'] })
    expect(r).toEqual({ enviados: ['q_x'], aviso: null })
    expect(digitados).toEqual([['q_x', esperado()]])
    expect(fila).toEqual([])
  })

  it('Codex fechado fica fora com aviso; o Claude aberto junto recebe', async () => {
    const { deps, digitados } = falsas(['q_c1'])
    const r = await enviarBlocos(deps, { blocoIds: ['b_a'], quadroIds: ['q_x', 'q_c1'] })
    expect(r).toEqual({ enviados: ['q_c1'], aviso: AVISO_CODEX_FECHADO })
    expect(digitados).toEqual([])
  })

  it('OpenCode (D92) cai no mesmo caminho do Codex: aberto digita direto, fechado fica fora com o aviso dele', async () => {
    const aberto = falsas(['q_o'])
    expect(await enviarBlocos(aberto.deps, { blocoIds: ['b_a'], quadroIds: ['q_o'] })).toEqual({ enviados: ['q_o'], aviso: null })
    expect(aberto.digitados).toEqual([['q_o', esperado()]])
    expect(aberto.fila).toEqual([])
    const fechado = falsas()
    const r = await enviarBlocos(fechado.deps, { blocoIds: ['b_a'], quadroIds: ['q_o'] })
    expect(r).toEqual({ enviados: [], aviso: 'O agente OpenCode está fechado: abra o terminal dele e mande de novo.' })
    expect(fechado.digitados).toEqual([])
  })

  it('terminal comum e quadro inexistente sao ignorados; sem agente, o aviso pede um', async () => {
    const { deps, fila, digitados } = falsas(['q_t'])
    const r = await enviarBlocos(deps, { blocoIds: ['b_a'], quadroIds: ['q_t', 'q_nao'] })
    expect(r).toEqual({ enviados: [], aviso: AVISO_SEM_AGENTE })
    expect(fila).toEqual([])
    expect(digitados).toEqual([])
  })

  it('quadro inexistente junto de um Claude aberto: so o Claude recebe, sem aviso', async () => {
    const { deps } = falsas(['q_c2'])
    expect(await enviarBlocos(deps, { blocoIds: ['b_a'], quadroIds: ['q_nao', 'q_c2'] })).toEqual({ enviados: ['q_c2'], aviso: null })
  })

  it('grande nao chama nem a fila nem o digitar', async () => {
    const muitos = Array.from({ length: 61 }, (_, i) => sticky(`b_${i}`, `n${i}`, i * 10))
    const { deps, fila, digitados } = falsas(['q_x'], { versao: 1, blocos: muitos, conectores: [] })
    const r = await enviarBlocos(deps, { blocoIds: muitos.map((b) => b.id), quadroIds: ['q_c1', 'q_x'] })
    expect(r.enviados).toEqual([])
    expect(r.aviso).toMatch(/^Grande demais para mandar \(61 blocos, \d+ letras\): selecione menos\.$/)
    expect(fila).toEqual([])
    expect(digitados).toEqual([])
  })

  it('nenhum bloco existente = "Selecione um bloco."', async () => {
    const { deps, fila } = falsas()
    expect(await enviarBlocos(deps, { blocoIds: ['b_sumiu'], quadroIds: ['q_c1'] })).toEqual({ enviados: [], aviso: AVISO_VAZIO })
    expect(fila).toEqual([])
  })
})

describe('juntarAvisos', () => {
  it('nenhum = null; um = ele mesmo; dois = uma frase so', () => {
    expect(juntarAvisos([])).toBeNull()
    expect(juntarAvisos([AVISO_SEM_AGENTE, AVISO_SEM_AGENTE])).toBe(AVISO_SEM_AGENTE)
    expect(juntarAvisos(['Primeiro motivo.', 'Segundo motivo.'])).toBe('Primeiro motivo; segundo motivo.')
  })

  it('avisoGrande diz blocos e letras', () => {
    expect(avisoGrande(61, 900)).toBe('Grande demais para mandar (61 blocos, 900 letras): selecione menos.')
  })
})
