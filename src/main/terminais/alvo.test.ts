import { LEMBRETE_DO_KANBAN } from '../kanban/kanban'
import { describe, expect, it } from 'vitest'
import type { Perfil, Quadro, Repo } from '../../shared/model'
import { resolverAlvo, type DepsAlvo } from './alvo'

const perfil = (id: string, provedor: Perfil['provedor']): Perfil => ({
  id,
  provedor,
  nome: id,
  cor: '#000',
  configDir: `C:\\${id}`,
  ehPadrao: false,
  raizes: [],
})
const perfis = [perfil('principal', 'claude'), perfil('pessoal', 'claude'), perfil('cx:x', 'codex')]
const caixa = { x: 0, y: 0, largura: 1, altura: 1 }
const SESSAO = '6d6af6e2-54e2-4c60-905c-497cd36f8073'
const NOVA = '00000000-54e2-4c60-905c-497cd36f8073'
const repos: Repo[] = [{ id: 'r1', nome: 'app', caminho: 'C:\\empresa\\app', perfilPadraoId: 'principal' }]
const quadros: Quadro[] = [
  { id: 'q1', repoId: 'r1', perfilId: 'principal', tipo: 'agente', titulo: 'Claude 1', caixa },
  { id: 'q2', repoId: 'r1', perfilId: 'pessoal', tipo: 'agente', titulo: 'Claude 2', caixa },
  { id: 'q3', repoId: 'r1', perfilId: 'cx:x', tipo: 'agente', titulo: 'Codex 1', caixa },
  { id: 'q4', repoId: 'r1', perfilId: 'pessoal', tipo: 'terminal', titulo: 'Terminal 1', caixa },
  { id: 'q5', repoId: 'r1', perfilId: 'pessoal', tipo: 'agente', titulo: 'app', caixa, sessaoId: SESSAO },
  { id: 'q6', repoId: 'r1', perfilId: 'principal', tipo: 'agente', titulo: 'app 2', caixa, sessaoId: SESSAO },
  { id: 'q7', repoId: 'r1', perfilId: 'pessoal', tipo: 'agente', titulo: 'app 3', caixa, sessaoId: NOVA },
  // T19.1: modelo e esforco escolhidos no quadro
  { id: 'q8', repoId: 'r1', perfilId: 'pessoal', tipo: 'agente', titulo: 'app 4', caixa, sessaoId: SESSAO, modelo: 'sonnet', esforco: 'high' },
  { id: 'q9', repoId: 'r1', perfilId: 'principal', tipo: 'agente', titulo: 'app 5', caixa, esforco: 'max' },
  { id: 'q10', repoId: 'r1', perfilId: 'cx:x', tipo: 'agente', titulo: 'Codex 2', caixa, modelo: 'opus' },
  // A33: o celular ligado no quadro
  { id: 'q11', repoId: 'r1', perfilId: 'pessoal', tipo: 'agente', titulo: 'app 6', caixa, celular: true, papel: 'Revisor' },
  { id: 'q12', repoId: 'r1', perfilId: 'principal', tipo: 'agente', titulo: 'Claude 3', caixa, celular: true },
  { id: 'q13', repoId: 'r1', perfilId: 'cx:x', tipo: 'agente', titulo: 'Codex 3', caixa, celular: true },
  // T48.3: conversa do Codex que a vigia achou
  { id: 'q14', repoId: 'r1', perfilId: 'cx:x', tipo: 'agente', titulo: 'Codex 4', caixa, sessaoId: SESSAO },
]

const achar = <T extends { id: string }>(lista: T[], id: string, erro: string): T => {
  const item = lista.find((x) => x.id === id)
  if (!item) throw new Error(erro)
  return item
}
const deps: DepsAlvo = {
  home: 'C:\\Users\\x',
  obterPerfil: (id) => achar(perfis, id, 'Conta não encontrada'),
  obterQuadro: (id) => achar(quadros, id, 'Quadro não encontrado'),
  obterRepo: (id) => achar(repos, id, 'Repositório não encontrado'),
  existeSessao: (configDir, id) => configDir === 'C:\\pessoal' && id === SESSAO,
}

describe('resolverAlvo: login', () => {
  it('monta id e pasta; o login roda como -Command, sem nada digitado (T6.4)', () => {
    const r = resolverAlvo({ tipo: 'login', perfilId: 'principal' }, deps)
    expect(r).toMatchObject({ terminalId: 'login:principal', cwd: 'C:\\Users\\x' })
    expect(r.comandoInicial).toBeUndefined()
    expect(r.shell?.arquivo).toBe('powershell.exe')
    expect(r.shell?.args.slice(0, 3)).toEqual(['-NoLogo', '-NoProfile', '-Command'])
    expect(r.shell?.args.at(-1)).toContain('claude auth login; exit $LASTEXITCODE')
  })

  it('conta Codex usa o comando do Codex', () => {
    expect(resolverAlvo({ tipo: 'login', perfilId: 'cx:x' }, deps).shell?.args.at(-1)).toContain(
      'codex login; exit $LASTEXITCODE',
    )
  })

  it('conta inexistente propaga o erro', () => {
    expect(() => resolverAlvo({ tipo: 'login', perfilId: 'nada' }, deps)).toThrow('Conta não encontrada')
  })
})

describe('resolverAlvo: quadro', () => {
  it('pasta vem do repo e conta vem do quadro', () => {
    const r = resolverAlvo({ tipo: 'quadro', quadroId: 'q1' }, deps)
    expect(r).toMatchObject({ terminalId: 'q1', cwd: 'C:\\empresa\\app', comandoInicial: 'claude\r' })
    expect(r.perfil.id).toBe('principal')
  })

  it('dois quadros do mesmo repo com contas diferentes: perfis diferentes, mesma pasta', () => {
    const a = resolverAlvo({ tipo: 'quadro', quadroId: 'q1' }, deps)
    const b = resolverAlvo({ tipo: 'quadro', quadroId: 'q2' }, deps)
    expect([a.perfil.id, b.perfil.id]).toEqual(['principal', 'pessoal'])
    expect(a.cwd).toBe(b.cwd)
  })

  it('agente Codex digita codex; terminal nao digita nada', () => {
    expect(resolverAlvo({ tipo: 'quadro', quadroId: 'q3' }, deps).comandoInicial).toBe('codex --disable tui_workspace -c check_for_update_on_startup=false\r')
    expect(resolverAlvo({ tipo: 'quadro', quadroId: 'q4' }, deps).comandoInicial).toBeUndefined()
  })

  it('Codex com conversa guardada retoma so se ela ainda esta na conta (T48.3); a vigia recebe a pasta da conta', () => {
    const comArquivo: DepsAlvo = { ...deps, sessaoCodex: (home, id) => (home === 'C:\\cx:x' && id === SESSAO ? id : null) }
    const r = resolverAlvo({ tipo: 'quadro', quadroId: 'q14' }, comArquivo)
    expect(r.comandoInicial).toBe(`codex resume --disable tui_workspace -c check_for_update_on_startup=false ${SESSAO}\r`)
    expect(r.codex).toEqual({ home: 'C:\\cx:x', sessaoId: SESSAO })
    const semArquivo = resolverAlvo({ tipo: 'quadro', quadroId: 'q14' }, deps)
    expect(semArquivo.comandoInicial).toBe('codex --disable tui_workspace -c check_for_update_on_startup=false\r')
    expect(semArquivo.codex).toEqual({ home: 'C:\\cx:x' })
    expect(resolverAlvo({ tipo: 'quadro', quadroId: 'q1' }, deps).codex).toBeUndefined()
  })

  it('quadro inexistente falha', () => {
    expect(() => resolverAlvo({ tipo: 'quadro', quadroId: 'nada' }, deps)).toThrow('Quadro não encontrado')
  })
})

describe('resolverAlvo: conversa do quadro (T6.1)', () => {
  const comando = (quadroId: string): string | undefined =>
    resolverAlvo({ tipo: 'quadro', quadroId }, deps).comandoInicial

  it('conversa ja gravada na pasta da conta: retoma', () => {
    expect(comando('q5')).toBe(`claude --resume ${SESSAO}\r`)
  })

  it('mesma conversa, mas a conta do quadro nao tem o arquivo: abre com o id escolhido', () => {
    expect(comando('q6')).toBe(`claude --session-id ${SESSAO}\r`)
    expect(comando('q7')).toBe(`claude --session-id ${NOVA}\r`)
  })

  it('quadro antigo sem conversa: claude puro', () => {
    expect(comando('q1')).toBe('claude\r')
  })
})

describe('resolverAlvo: linha de status do agente (T17.2)', () => {
  const pedidos: string[] = []
  const comPainel: DepsAlvo = {
    ...deps,
    settingsDoAgente: (quadroId) => {
      pedidos.push(quadroId)
      return quadroId === 'q1' ? null : `C:\\Users\\O'Neil\\lousa\\agentes\\${quadroId}.settings.json`
    },
  }
  const comando = (quadroId: string): string | undefined =>
    resolverAlvo({ tipo: 'quadro', quadroId }, comPainel).comandoInicial

  it('o agente Claude abre com --settings em texto literal do PowerShell, junto com --resume', () => {
    expect(comando('q5')).toBe(
      `claude --settings 'C:\\Users\\O''Neil\\lousa\\agentes\\q5.settings.json' --resume ${SESSAO}\r`,
    )
    expect(comando('q7')).toBe(
      `claude --settings 'C:\\Users\\O''Neil\\lousa\\agentes\\q7.settings.json' --session-id ${NOVA}\r`,
    )
  })

  it('sem settings (caminho que nao serve): abre como antes', () => {
    expect(comando('q1')).toBe('claude\r')
  })

  it('Codex e terminal comum nao pedem settings', () => {
    pedidos.length = 0
    expect(comando('q3')).toBe('codex --disable tui_workspace -c check_for_update_on_startup=false\r')
    expect(comando('q4')).toBeUndefined()
    expect(pedidos).toEqual([])
  })

  it('modelo e esforco do quadro vao junto com --settings e --resume (T19.1)', () => {
    expect(comando('q8')).toBe(
      `claude --settings 'C:\\Users\\O''Neil\\lousa\\agentes\\q8.settings.json' --model sonnet --effort high --resume ${SESSAO}\r`,
    )
  })
})

describe('resolverAlvo: modelo e esforco (T19.1)', () => {
  const comando = (quadroId: string): string | undefined =>
    resolverAlvo({ tipo: 'quadro', quadroId }, deps).comandoInicial

  it('so o esforco: --effort, sem --model', () => {
    expect(comando('q9')).toBe('claude --effort max\r')
  })

  it('sem escolha: como antes', () => {
    expect(comando('q5')).toBe(`claude --resume ${SESSAO}\r`)
  })

  it('Codex ignora o modelo do quadro', () => {
    expect(comando('q10')).toBe('codex --disable tui_workspace -c check_for_update_on_startup=false\r')
  })
})

describe('resolverAlvo: celular (A33)', () => {
  const comando = (quadroId: string): string | undefined =>
    resolverAlvo({ tipo: 'quadro', quadroId }, deps).comandoInicial

  it('no celular, a pasta e o papel do agente; sem papel, o titulo', () => {
    expect(comando('q11')).toBe("claude --remote-control 'app · Revisor'\r")
    expect(comando('q12')).toBe("claude --remote-control 'app · Claude 3'\r")
  })

  it('o Codex nao liga; quadro sem a escolha abre como antes', () => {
    expect(comando('q13')).toBe('codex --disable tui_workspace -c check_for_update_on_startup=false\r')
    expect(comando('q9')).toBe('claude --effort max\r')
  })
})

describe('resolverAlvo: regra do kanban (D52)', () => {
  const pedidos: string[] = []
  const comKanban: DepsAlvo = {
    ...deps,
    kanbanDoQuadro: (quadro) => {
      pedidos.push(quadro.id)
      return quadro.id === 'q9' ? null : `Use o C:\\p\\O'Neil\\KANBAN.md.\r\nSeu nome: ${quadro.titulo}.`
    },
  }
  const comando = (quadroId: string): string | undefined =>
    resolverAlvo({ tipo: 'quadro', quadroId }, comKanban).comandoInicial

  it('o Claude abre com a regra em texto literal, numa linha so, antes do --resume', () => {
    expect(comando('q5')).toBe(
      `claude --append-system-prompt 'Use o C:\\p\\O''Neil\\KANBAN.md.  Seu nome: app.' --resume ${SESSAO}\r`,
    )
  })

  it('aspas duplas viram tipograficas: o PowerShell 5.1 cortava a regra nelas (A25)', () => {
    const c = resolverAlvo({ tipo: 'quadro', quadroId: 'q5' }, {
      ...comKanban,
      kanbanDoQuadro: () => 'no formato "- **Claude 2** · tarefa" e mova para "Feito".',
    }).comandoInicial
    expect(c).toBe(
      `claude --append-system-prompt 'no formato “- **Claude 2** · tarefa” e mova para “Feito”.' --resume ${SESSAO}\r`,
    )
    expect(c).not.toContain('"')
  })

  it('R1.1: aspas simples curvas viram a reta dobrada; o texto nao fecha no meio', () => {
    const c = resolverAlvo({ tipo: 'quadro', quadroId: 'q5' }, {
      ...comKanban,
      kanbanDoQuadro: () => 'Seu nome: x’;calc;‘ ‚y‛.',
    }).comandoInicial
    expect(c).toBe(`claude --append-system-prompt 'Seu nome: x'';calc;'' ''y''.' --resume ${SESSAO}\r`)
    expect(c).not.toMatch(/[‘’‚‛]/)
  })

  it('o Enter so existe no fim do comando, mesmo com \\r\\n na regra', () => {
    expect(comando('q8')?.split('\r')).toHaveLength(2)
  })

  it('o Codex garante o kanban e recebe a regra nas instrucoes (T48.2); terminal comum nem garante', () => {
    pedidos.length = 0
    expect(comando('q3')).toBe("codex --disable tui_workspace -c check_for_update_on_startup=false -c 'developer_instructions=Use o C:\\p\\O''Neil\\KANBAN.md. Seu nome: Codex 1.'\r")
    expect(comando('q4')).toBeUndefined()
    expect(pedidos).toEqual(['q3'])
  })

  it('sem kanban (falhou o disco): abre como antes', () => {
    expect(comando('q9')).toBe('claude --effort max\r')
  })
})

describe('resolverAlvo: lembrete do kanban (D99)', () => {
  const lembretes: Array<string | undefined> = []
  const comLembrete: DepsAlvo = {
    ...deps,
    kanbanDoQuadro: (quadro) => (quadro.id === 'q9' ? null : 'Use o KANBAN.md.'),
    settingsDoAgente: (_id, _leitura, lembrete) => (lembretes.push(lembrete), 'C:\\s.json'),
  }

  it('com kanban, o settings leva o lembrete; sem kanban, nao', () => {
    resolverAlvo({ tipo: 'quadro', quadroId: 'q5' }, comLembrete)
    expect(lembretes.at(-1)).toBe(LEMBRETE_DO_KANBAN)
    resolverAlvo({ tipo: 'quadro', quadroId: 'q9' }, comLembrete)
    expect(lembretes.at(-1)).toBeUndefined()
  })
})

describe('resolverAlvo: regra dos colegas (A19)', () => {
  const comMcp: DepsAlvo = {
    ...deps,
    kanbanDoQuadro: (quadro) => (quadro.id === 'q9' ? null : 'Use o KANBAN.md.'),
    mcpDoQuadro: (id) => `C:\\dados\\agentes\\${id}.mcp.json`,
  }
  const comando = (quadroId: string): string =>
    resolverAlvo({ tipo: 'quadro', quadroId }, comMcp).comandoInicial ?? ''

  it('com a ferramenta, a regra diz para criar colegas por ela, depois da regra do kanban', () => {
    const c = comando('q5')
    expect(c).toContain(`--mcp-config 'C:\\dados\\agentes\\q5.mcp.json'`)
    expect(c).toMatch(/--append-system-prompt 'Use o KANBAN\.md\. Você roda dentro do Mãozinha.*mcp__maozinha__criar_colegas/)
    expect(c.split('\r')).toHaveLength(2)
  })

  it('sem kanban, a regra dos colegas vai sozinha', () => {
    expect(comando('q9')).toMatch(/--append-system-prompt 'Você roda dentro do Mãozinha/)
  })

  it('o Codex recebe a regra do kanban nas instrucoes, sem a dos colegas (T48.2)', () => {
    expect(comando('q3')).toBe("codex --disable tui_workspace -c check_for_update_on_startup=false -c 'developer_instructions=Use o KANBAN.md.'\r")
  })

  it('com o servidor, o Codex ganha a regra dos blocos e a chave so no ambiente (T48.2)', () => {
    const comCodex: DepsAlvo = { ...comMcp, mcpCodexDoQuadro: () => ({ url: 'http://127.0.0.1:5000/mcp', chave: 'a'.repeat(64) }) }
    const r = resolverAlvo({ tipo: 'quadro', quadroId: 'q3' }, comCodex)
    expect(r.comandoInicial).toContain("bearer_token_env_var=MAOZINHA_MCP_CHAVE")
    expect(r.comandoInicial).toMatch(/developer_instructions=Use o KANBAN\.md\. Na lousa do Mãozinha/)
    expect(r.comandoInicial).not.toContain('a'.repeat(64))
    expect(r.ambienteExtra).toEqual({ MAOZINHA_MCP_CHAVE: 'a'.repeat(64) })
  })
})

describe('resolverAlvo: repositorio compartilhado da conta (D68)', () => {
  const PASTA = 'C:\\Users\\x\\Maozinha\\compartilhado\\principal'
  const dona: Perfil = { ...perfil('principal', 'claude'), compartilhado: { url: 'https://dev.azure.com/o/p/_git/r', pasta: PASTA } }
  const reposD68: Repo[] = [...repos, { id: 'rc', nome: 'principal', caminho: PASTA, perfilPadraoId: 'principal', compartilhadoDe: 'principal' }]
  const quadrosD68: Quadro[] = [...quadros, { id: 'qc', repoId: 'rc', perfilId: 'principal', tipo: 'agente', titulo: 'Claude 9', caixa }]
  const somente: Array<string[] | undefined> = []
  const comD68: DepsAlvo = {
    ...deps,
    obterPerfil: (id) => (id === 'principal' ? dona : achar(perfis, id, 'Conta não encontrada')),
    obterRepo: (id) => achar(reposD68, id, 'Repositório não encontrado'),
    obterQuadro: (id) => achar(quadrosD68, id, 'Quadro não encontrado'),
    settingsDoAgente: (_id, leitura) => (somente.push(leitura), 'C:\\s.json'),
  }

  it('o agente da conta dona abre com --add-dir, a regra e a trava de edicao', () => {
    const comando = resolverAlvo({ tipo: 'quadro', quadroId: 'q1' }, comD68).comandoInicial ?? ''
    expect(comando).toContain(`--add-dir '${PASTA}'`)
    expect(comando).toContain('só para leitura')
    expect(somente.at(-1)).toEqual([PASTA])
  })

  it('outra conta nao recebe a pasta; aberto na propria pasta, edita normalmente', () => {
    expect(resolverAlvo({ tipo: 'quadro', quadroId: 'q2' }, comD68).comandoInicial).not.toContain('--add-dir')
    const naPasta = resolverAlvo({ tipo: 'quadro', quadroId: 'qc' }, comD68).comandoInicial ?? ''
    expect(naPasta).not.toContain('--add-dir')
    expect(somente.at(-1)).toEqual([])
  })
})
