import { describe, expect, it } from 'vitest'
import type { EstadoCompartilhado, EstadoSalvo, Perfil } from '../../shared/model'
import { ESTADO_PADRAO, type Armazem } from '../estado/armazem'
import type { SaidaGit } from '../copias/git'
import type { GitDaCopia } from './git'
import { limparFrase, RITMO_MS, ServicoCompartilhado } from './servico'

const HOME = 'C:\\Users\\ana'
const PASTA = 'C:\\Users\\ana\\Maozinha\\compartilhado\\empresa'
const URL_OK = 'https://dev.azure.com/org/proj/_git/conhecimento'
const BASE: Omit<Perfil, 'id' | 'nome'> = { provedor: 'claude', cor: '#333', configDir: 'x', ehPadrao: false, raizes: [] }

/** Git de mentira: responde pelo primeiro argumento e guarda as chamadas. */
function gitFalso(respostas: Record<string, Partial<SaidaGit>> = {}) {
  const chamadas: { args: string[]; interativo: boolean }[] = []
  const git: GitDaCopia = async (_cwd, args, interativo) => {
    chamadas.push({ args, interativo })
    const r = respostas[args[0] ?? ''] ?? {}
    return { codigo: r.codigo ?? 0, saida: r.saida ?? '## main...origin/main\n', erro: r.erro ?? '' }
  }
  return { git, chamadas, respostas }
}

function montar(respostas: Record<string, Partial<SaidaGit>> = {}) {
  let estado: EstadoSalvo = structuredClone(ESTADO_PADRAO)
  const armazem: Armazem = { carregar: () => structuredClone(estado), salvar: (novo) => void (estado = structuredClone(novo)) } as Armazem
  const pastas = new Map<string, 'nao-existe' | 'vazia' | 'com-arquivos'>()
  const avisos: EstadoCompartilhado[] = []
  const falso = gitFalso(respostas)
  const relogio: { fn: (() => void) | null; ms: number } = { fn: null, ms: 0 }
  const perfis = (): Perfil[] =>
    ['empresa', 'principal'].map((id) => ({ ...BASE, id, nome: id, ...(estado.perfis[id]?.compartilhado ? { compartilhado: estado.perfis[id]?.compartilhado } : {}) }))
  const servico = new ServicoCompartilhado({
    armazem,
    perfis: {
      detectados: perfis,
      obter: (id) => {
        const p = perfis().find((x) => x.id === id)
        if (!p) throw new Error('Conta não encontrada')
        return p
      },
    },
    gitDa: () => falso.git,
    home: HOME,
    dados: `${HOME}\\AppData\\Roaming\\lousa-ia`,
    situacaoDaPasta: (c) => pastas.get(c) ?? 'nao-existe',
    criarPasta: () => undefined,
    novoId: () => 'r1',
    agora: () => 1000,
    avisar: (e) => avisos.push(e),
    relogio: { repetir: (fn, ms) => ((relogio.fn = fn), (relogio.ms = ms), () => (relogio.fn = null)) },
  })
  return { servico, estado: () => estado, pastas, avisos, falso, relogio }
}

/** Conta "empresa" ligada; a pasta passa a existir logo depois do clone comecar. */
async function ligado() {
  const m = montar()
  const promessa = m.servico.conectar('empresa', URL_OK, null)
  m.pastas.set(PASTA, 'com-arquivos')
  await promessa
  return m
}

describe('ServicoCompartilhado', () => {
  it('conectar baixa a copia na pasta padrao, salva na conta e poe na lateral', async () => {
    const m = await ligado()
    expect(m.falso.chamadas[0]).toEqual({ args: ['clone', '--', URL_OK, 'empresa'], interativo: true })
    expect(m.estado().perfis.empresa?.compartilhado).toEqual({ url: URL_OK, pasta: PASTA })
    expect(m.estado().repos).toEqual([{ id: 'r1', nome: 'empresa', caminho: PASTA, perfilPadraoId: 'empresa', compartilhadoDe: 'empresa' }])
    expect(m.servico.listar()).toEqual([expect.objectContaining({ perfilId: 'empresa', repoId: 'r1', situacao: 'em-dia', ultimaAtualizacao: 1000, ocupado: false })])
    expect(m.avisos[0]?.ocupado).toBe(true)
  })

  it('recusa endereco com senha, pasta com arquivos e segundo repositorio', async () => {
    const m = montar()
    await expect(m.servico.conectar('empresa', 'https://u:token@dev.azure.com/o/p/_git/r', null)).rejects.toThrow(/token/)
    m.pastas.set('D:\\cheia', 'com-arquivos')
    await expect(m.servico.conectar('empresa', URL_OK, 'D:\\cheia')).rejects.toThrow(/pasta vazia/)
    const l = await ligado()
    await expect(l.servico.conectar('empresa', URL_OK, 'D:\\outra')).rejects.toThrow(/Desligue/)
    await expect(l.servico.conectar('principal', URL_OK, PASTA)).rejects.toThrow(/conta empresa/)
  })

  it('sem VPN: o clone falha, nada fica salvo e a mensagem diz o motivo', async () => {
    const m = montar({ clone: { codigo: 128, erro: 'fatal: unable to access: Could not resolve host: dev.azure.com' } })
    await expect(m.servico.conectar('empresa', URL_OK, null)).rejects.toThrow(/VPN/)
    expect(m.estado().repos).toEqual([])
    expect(m.estado().perfis.empresa?.compartilhado).toBeUndefined()
  })

  it('atualizar automatico nao abre login e guarda "sem conexão" sem lancar', async () => {
    const m = await ligado()
    m.falso.respostas.fetch = { codigo: 128, erro: 'fatal: unable to access: Failed to connect to dev.azure.com' }
    const e = await m.servico.atualizar('empresa', false)
    expect(e).toMatchObject({ situacao: 'sem-conexao', mensagem: expect.stringMatching(/VPN/), ultimaAtualizacao: 1000 })
    expect(m.falso.chamadas.find((c) => c.args[0] === 'fetch')?.interativo).toBe(false)
    await expect(m.servico.atualizar('empresa', true)).rejects.toThrow(/VPN/)
  })

  it('atualizar conta as alteracoes e as novidades', async () => {
    const m = await ligado()
    m.falso.respostas.status = { saida: '## main...origin/main [behind 2]\n M skills/a.md\n' }
    const e = await m.servico.atualizar('empresa', true)
    expect(e).toMatchObject({ situacao: 'em-dia', alteracoes: ['skills/a.md'], atras: 2, mensagem: expect.stringMatching(/envie/) })
  })

  it('enviar limpa a frase, faz commit e push e recusa frase vazia', async () => {
    const m = await ligado()
    m.falso.respostas.status = { saida: '## main...origin/main\n?? novo.md\n' }
    await m.servico.enviar('empresa', '  docs: novo\narquivo ')
    expect(m.falso.chamadas.map((c) => c.args[0])).toEqual(expect.arrayContaining(['add', 'commit', 'push']))
    expect(m.falso.chamadas.find((c) => c.args[0] === 'commit')?.args).toEqual(['commit', '--quiet', '-m', 'docs: novo arquivo'])
    expect(m.falso.chamadas.find((c) => c.args[0] === 'push')?.args).toEqual(['push', 'origin', 'HEAD:refs/heads/main'])
    await expect(m.servico.enviar('empresa', '  ')).rejects.toThrow(/poucas palavras/)
  })

  it('so a conta ligada usa os botoes; desligar tira da conta e da lateral', async () => {
    const m = await ligado()
    await expect(m.servico.atualizar('principal', true)).rejects.toThrow(/não tem repositório/)
    const removidos: string[] = []
    await m.servico.desconectar('empresa', async (id) => removidos.push(id))
    expect(removidos).toEqual(['r1'])
    expect(m.estado().perfis.empresa?.compartilhado).toBeUndefined()
    expect(m.servico.listar()).toEqual([])
  })

  it('iniciar atualiza na hora e a cada 15 min; parar desliga', async () => {
    const m = await ligado()
    const antes = m.falso.chamadas.length
    m.servico.iniciar()
    expect(m.relogio.ms).toBe(RITMO_MS)
    await new Promise((r) => setTimeout(r, 0))
    expect(m.falso.chamadas.slice(antes).some((c) => c.args[0] === 'fetch')).toBe(true)
    m.servico.parar()
    expect(m.relogio.fn).toBeNull()
  })

  it('pasta sumida vira aviso para ligar de novo', async () => {
    const m = await ligado()
    m.pastas.set(PASTA, 'nao-existe')
    expect(await m.servico.ler('empresa')).toMatchObject({ situacao: 'erro', mensagem: expect.stringMatching(/sumiu/) })
  })
})

describe('limparFrase', () => {
  it('uma linha so, ate 200 caracteres', () => {
    expect(limparFrase('a\r\nb\tc')).toBe('a b c')
    expect(limparFrase('x'.repeat(300))).toHaveLength(200)
  })
})
