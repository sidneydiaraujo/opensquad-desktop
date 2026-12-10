import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { EstadoSalvo, Perfil, StatusConta } from '../../shared/model'
import { ESTADO_PADRAO, type Armazem } from '../estado/armazem'
import { ServicoPerfis } from './servico'

const base = { provedor: 'claude' as const, ehPadrao: false, raizes: [] as string[] }
const PERFIS: Perfil[] = [
  { ...base, id: 'principal', nome: 'Principal', cor: '#111111', configDir: 'C:\\a', ehPadrao: true },
  { ...base, id: 'pessoal', nome: 'Pessoal', cor: '#222222', configDir: 'C:\\b' },
]

const HOME = join('C:', 'Users', 'teste')

/** Como o detectar real: conta marcada `criada` aparece mesmo com a pasta vazia. */
function criadas(ajustes: EstadoSalvo['perfis']): Perfil[] {
  return Object.entries(ajustes)
    .filter(([, a]) => a.criada)
    .map(([id, a]) => ({ ...base, id, provedor: a.provedor ?? 'claude', nome: id, cor: '#333333', configDir: id }))
}

function montar() {
  let estado: EstadoSalvo = structuredClone(ESTADO_PADRAO)
  const armazem: Armazem = {
    carregar: () => structuredClone(estado),
    salvar: (novo) => {
      estado = structuredClone(novo)
    },
  }
  const leituras: string[] = []
  const pastas: string[] = []
  const servico = new ServicoPerfis({
    armazem,
    // o detectar falso aplica o nome ajustado, como o real
    detectar: (ajustes) =>
      [...PERFIS, ...criadas(ajustes)].map((p) => ({
        ...p,
        nome: ajustes[p.id]?.nome ?? p.nome,
        ...(ajustes[p.id]?.tipoPlano ? { tipoPlano: ajustes[p.id]?.tipoPlano } : {}),
      })),
    lerConta: async (perfil): Promise<StatusConta> => {
      leituras.push(perfil.id)
      return { logado: true, email: `${perfil.id}@exemplo.com`, plano: 'pro', erro: null }
    },
    home: HOME,
    criarPasta: (caminho) => pastas.push(caminho),
  })
  return { servico, armazem, leituras, pastas, estado: () => estado }
}

describe('ServicoPerfis', () => {
  it('listar junta cada perfil com a sua conta', async () => {
    const { servico } = montar()
    const lista = await servico.listar()
    expect(lista.map((p) => [p.id, p.conta.email])).toEqual([
      ['principal', 'principal@exemplo.com'],
      ['pessoal', 'pessoal@exemplo.com'],
    ])
  })

  it('segunda listagem usa o cache e nao le a conta de novo', async () => {
    const { servico, leituras } = montar()
    await servico.listar()
    await servico.listar()
    expect(leituras).toEqual(['principal', 'pessoal'])
  })

  it('renomear persiste no armazem e nao rele a conta', async () => {
    const { servico, leituras, estado } = montar()
    await servico.listar()
    const renomeada = await servico.renomear('principal', '  Empresa ')
    expect(renomeada.nome).toBe('Empresa')
    expect(estado().perfis['principal']?.nome).toBe('Empresa')
    expect(leituras).toEqual(['principal', 'pessoal'])
    expect((await servico.listar())[0]?.nome).toBe('Empresa')
  })

  it('renomear mantem os outros ajustes da conta', async () => {
    const { servico, armazem, estado } = montar()
    armazem.salvar({ ...estado(), perfis: { principal: { cor: '#abcdef' } } })
    await servico.renomear('principal', 'Empresa')
    expect(estado().perfis['principal']).toEqual({ cor: '#abcdef', nome: 'Empresa' })
  })

  it('atualizarConta le de novo e guarda o resultado', async () => {
    const { servico, leituras } = montar()
    await servico.listar()
    const status = await servico.atualizarConta('pessoal')
    expect(status.email).toBe('pessoal@exemplo.com')
    expect(leituras).toEqual(['principal', 'pessoal', 'pessoal'])
  })

  it('id inexistente lanca Conta não encontrada', async () => {
    const { servico } = montar()
    expect(() => servico.obter('nada')).toThrow('Conta não encontrada')
    await expect(servico.renomear('nada', 'X')).rejects.toThrow('Conta não encontrada')
    await expect(servico.atualizarConta('nada')).rejects.toThrow('Conta não encontrada')
  })

  it('criar (T1.8) faz a pasta vazia, marca criada e devolve a conta', async () => {
    const { servico, pastas, estado } = montar()
    const nova = await servico.criar('claude', ' Trabalho Dev ')
    expect(pastas).toEqual([join(HOME, '.claude-trabalho-dev')])
    expect(estado().perfis['trabalho-dev']).toEqual({ nome: 'Trabalho Dev', provedor: 'claude', criada: true })
    expect(nova).toMatchObject({ id: 'trabalho-dev', nome: 'Trabalho Dev' })
  })

  it('criar Codex usa .codex-<slug> e o id cx:<slug>', async () => {
    const { servico, pastas } = montar()
    const nova = await servico.criar('codex', 'Trabalho')
    expect(pastas).toEqual([join(HOME, '.codex-trabalho')])
    expect(nova.id).toBe('cx:trabalho')
  })

  it('criar OpenCode usa .opencode-<slug>, o id oc:<slug> (D92)', async () => {
    const { servico, pastas, estado } = montar()
    const nova = await servico.criar('opencode', 'Gratis', 'gratis')
    expect(pastas).toEqual([join(HOME, '.opencode-gratis')])
    expect(nova.id).toBe('oc:gratis')
    expect(estado().perfis['oc:gratis']).toEqual({ nome: 'Gratis', provedor: 'opencode', criada: true, tipoPlano: 'gratis' })
    await expect(servico.criar('opencode', 'Padrão')).rejects.toThrow('Nome reservado')
  })

  it('criar recusa nome vazio, reservado e repetido, sem criar pasta', async () => {
    const { servico, pastas } = montar()
    await expect(servico.criar('claude', '!!!')).rejects.toThrow('Nome inválido')
    await expect(servico.criar('claude', 'Principal')).rejects.toThrow('Nome reservado')
    await expect(servico.criar('codex', 'Padrão')).rejects.toThrow('Nome reservado')
    await expect(servico.criar('claude', 'PESSOAL')).rejects.toThrow('Já existe uma conta com esse nome')
    expect(pastas).toEqual([])
  })

  it('definirGit guarda o git limpo, mantem o nome ajustado e null apaga (D42)', async () => {
    const { servico, estado } = montar()
    await servico.renomear('pessoal', 'Casa')
    await servico.definirGit('pessoal', { nome: ' Ana ', email: 'ana@x.com', githubProprio: true })
    expect(estado().perfis.pessoal).toEqual({ nome: 'Casa', git: { nome: 'Ana', email: 'ana@x.com', githubProprio: true } })
    await servico.definirGit('pessoal', { nome: '', email: '', githubProprio: false })
    expect(estado().perfis.pessoal).toEqual({ nome: 'Casa' })
    await servico.definirGit('pessoal', { nome: 'Ana', email: null, githubProprio: false })
    await servico.definirGit('pessoal', null)
    expect(estado().perfis.pessoal).toEqual({ nome: 'Casa' })
  })

  it('definirPastaLivre guarda a pasta do quadro livre e null tira, mantendo o resto (D65)', async () => {
    const { servico, estado } = montar()
    await servico.renomear('pessoal', 'Casa')
    await servico.definirPastaLivre('pessoal', 'C:\\Users\\x\\pessoal')
    expect(estado().perfis.pessoal).toEqual({ nome: 'Casa', pastaLivre: 'C:\\Users\\x\\pessoal' })
    await servico.definirPastaLivre('pessoal', null)
    expect(estado().perfis.pessoal).toEqual({ nome: 'Casa' })
    await expect(servico.definirPastaLivre('nada', null)).rejects.toThrow('Conta não encontrada')
  })

  it('definirPlano guarda o plano, mantem o resto e null apaga (D90)', async () => {
    const { servico, estado } = montar()
    await servico.renomear('pessoal', 'Casa')
    const grat = await servico.definirPlano('pessoal', 'gratis')
    expect(grat.tipoPlano).toBe('gratis')
    expect(estado().perfis.pessoal).toEqual({ nome: 'Casa', tipoPlano: 'gratis' })
    await servico.definirPlano('pessoal', 'pago')
    expect(estado().perfis.pessoal).toEqual({ nome: 'Casa', tipoPlano: 'pago' })
    const sem = await servico.definirPlano('pessoal', null)
    expect(sem.tipoPlano).toBeUndefined()
    expect(estado().perfis.pessoal).toEqual({ nome: 'Casa' })
    await expect(servico.definirPlano('nada', 'pago')).rejects.toThrow('Conta não encontrada')
  })

  it('criar com plano grava o tipoPlano; sem plano nao grava o campo (D90)', async () => {
    const { servico, estado } = montar()
    await servico.criar('codex', 'Gratis', 'gratis')
    expect(estado().perfis['cx:gratis']).toEqual({ nome: 'Gratis', provedor: 'codex', criada: true, tipoPlano: 'gratis' })
    await servico.criar('codex', 'Outra')
    expect(estado().perfis['cx:outra']).toEqual({ nome: 'Outra', provedor: 'codex', criada: true })
  })

  it('definirGit recusa conta desconhecida e e-mail invalido sem gravar', async () => {
    const { servico, estado } = montar()
    await expect(servico.definirGit('nada', null)).rejects.toThrow('Conta não encontrada')
    await expect(servico.definirGit('pessoal', { nome: null, email: 'sem-arroba', githubProprio: false })).rejects.toThrow(
      'E-mail inválido',
    )
    expect(estado().perfis).toEqual({})
  })
})
