import { describe, expect, it } from 'vitest'
import type { AvisoAgente, Quadro } from '../../shared/model'
import { compactar, GUARDAR_CAIXA, mostraMenuDoCompact, mostraMenuDoCompactCodex, TEXTO_SEM_MENU, type DepsCompactar } from './compactar'

function deps(
  tipo: Quadro['tipo'],
  aviso: AvisoAgente | null,
  { aberto = true, pronto = false, claude = true, menu = true, codex = false } = {},
): DepsCompactar & { escrito: string[] } {
  const escrito: string[] = []
  return {
    escrito,
    quadro: (id): Quadro => ({ id, repoId: 'r', perfilId: 'p', tipo, titulo: 'x', caixa: { x: 0, y: 0, largura: 400, altura: 300 } }),
    aberto: () => aberto,
    aviso: () => aviso,
    pronto: () => pronto,
    temClaude: async () => claude,
    ehCodex: () => codex,
    aoCompactarCodex: (id) => escrito.push(`[avisou a vigia ${id}]`),
    escrever: (_id, dados) => escrito.push(dados),
    esperar: async () => {},
    // marca quando a Lousa passou a olhar a saida: tem de ser antes de digitar o /compact
    aguardarSaida: async () => {
      escrito.push('[olhando]')
      return menu
    },
  }
}

/** Ctrl+S guarda a caixa (A28), a Lousa olha a saida, digita o comando e, com o menu, o Enter. */
const ENVIOU = [GUARDAR_CAIXA, '[olhando]', '/compact', '\r']

describe('compactar', () => {
  it('agente parado: guarda a caixa, /compact e depois o Enter, separados', async () => {
    const d = deps('agente', { estado: 'parado' })
    await compactar(d, 'q1')
    expect(d.escrito).toEqual(ENVIOU)
  })

  it('agente que terminou tambem pode', async () => {
    const d = deps('agente', { estado: 'terminou' })
    await compactar(d, 'q1')
    expect(d.escrito).toEqual(ENVIOU)
  })

  it('recem-aberto, sem estado mas com a linha de status: pode (D49)', async () => {
    const d = deps('agente', null, { pronto: true })
    await compactar(d, 'q1')
    expect(d.escrito).toEqual(ENVIOU)
  })

  it('A28: sem o menu do comando, apaga o que digitou, devolve a caixa e nao aperta Enter', async () => {
    const d = deps('agente', { estado: 'parado' }, { menu: false })
    await expect(compactar(d, 'q1')).rejects.toThrow(TEXTO_SEM_MENU)
    expect(d.escrito).toEqual([GUARDAR_CAIXA, '[olhando]', '/compact', '\x7f'.repeat(8), GUARDAR_CAIXA])
    expect(d.escrito).not.toContain('\r')
  })

  it('parado mas o Claude ja saiu: recusa, nada cai no PowerShell (D39)', async () => {
    const d = deps('agente', { estado: 'parado' }, { claude: false })
    await expect(compactar(d, 'q1')).rejects.toThrow('não está rodando')
    expect(d.escrito).toEqual([])
  })

  it('trabalhando, esperando ou sem estado e sem linha de status: recusa e nao escreve nada', async () => {
    for (const aviso of [{ estado: 'trabalhando' }, { estado: 'esperando' }, null] as const) {
      const d = deps('agente', aviso)
      await expect(compactar(d, 'q1')).rejects.toThrow('Espere o agente parar')
      expect(d.escrito).toEqual([])
    }
  })

  it('terminal comum ou terminal fechado: recusa', async () => {
    await expect(compactar(deps('terminal', { estado: 'parado' }), 'q1')).rejects.toThrow('Só um agente')
    await expect(compactar(deps('agente', { estado: 'parado' }, { aberto: false }), 'q1')).rejects.toThrow('não está aberto')
  })
})

describe('compactar no Codex (T48.8)', () => {
  it('parado: o /compact do proprio Codex, a vigia avisada antes do Enter, sem Ctrl+S e sem procurar o claude.exe', async () => {
    const d = deps('agente', { estado: 'terminou' }, { codex: true, claude: false })
    await compactar(d, 'q1')
    expect(d.escrito).toEqual(['[olhando]', '/compact', '[avisou a vigia q1]', '\r'])
  })

  /** O Codex de mentira: responde na ordem, com a saida que cada espera ve. */
  const comSaidas = (...saidas: string[]) => {
    const d = deps('agente', { estado: 'parado' }, { codex: true })
    d.aguardarSaida = async (_id, achou) => achou(saidas.shift() ?? '')
    return d
  }
  const MENU = 'summarize conversation to prevent'
  const [CTRL_C, CIMA, APAGA] = ['\x03', '\x1b[A', '\x7f'.repeat(8)]

  it('com rascunho: guarda, compacta e devolve o rascunho (D108)', async () => {
    const d = comSaidas('rascunho/compact', 'Ask Codex to do anything', MENU, '› /compact')
    await compactar(d, 'q1')
    expect(d.escrito).toEqual(['/compact', APAGA, CTRL_C, '/compact', '[avisou a vigia q1]', '\r', CIMA, CIMA])
  })

  it('se o historico ja traz o rascunho na primeira, para nele', async () => {
    const d = comSaidas('', '', MENU, '› meu rascunho')
    await compactar(d, 'q1')
    expect(d.escrito.slice(-2)).toEqual(['\r', CIMA])
  })

  it('guardou e o menu ainda nao veio: devolve o rascunho, sem Enter', async () => {
    const d = comSaidas('', '', '')
    await expect(compactar(d, 'q1')).rejects.toThrow(TEXTO_SEM_MENU)
    expect(d.escrito).toEqual(['/compact', APAGA, CTRL_C, '/compact', APAGA, CIMA])
  })

  it('caixa vazia ou PowerShell no lugar do Codex: um Ctrl+C so, nada mais', async () => {
    for (const saida of ['ctrl + c again to quit', '^C\r\nPS C:\\projeto> ']) {
      const d = comSaidas('', saida)
      await expect(compactar(d, 'q1')).rejects.toThrow(TEXTO_SEM_MENU)
      expect(d.escrito).toEqual(['/compact', APAGA, CTRL_C])
    }
  })

  it('trabalhando: recusa e nao escreve nada', async () => {
    const d = deps('agente', { estado: 'trabalhando' }, { codex: true })
    await expect(compactar(d, 'q1')).rejects.toThrow('Espere o agente parar')
    expect(d.escrito).toEqual([])
  })

  it('acha a descricao do /compact do Codex, mesmo cortada pelo quadro estreito', () => {
    const esc = String.fromCharCode(27)
    expect(mostraMenuDoCompactCodex(`${esc}[1m/compact${esc}[0m   ${esc}[2msummarize conversation to prev…`)).toBe(true)
    expect(mostraMenuDoCompactCodex('rascunho/compact')).toBe(false)
  })
})

describe('mostraMenuDoCompact (A28)', () => {
  const esc = String.fromCharCode(27)
  it('acha a descricao do /compact no meio das sequencias do terminal (como no claude.exe 2.1.317)', () => {
    expect(mostraMenuDoCompact(`${esc}[2m❯ /compact${esc}[3CFree${esc}[1Cup context by summarizing`)).toBe(true)
  })

  it('rascunho antigo na frente do comando: o menu nao abre', () => {
    expect(mostraMenuDoCompact(`${esc}]0;titulo${String.fromCharCode(7)}rascunho antigo/compact`)).toBe(false)
  })
})
