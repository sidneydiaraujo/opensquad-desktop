// Repositorio compartilhado de cada conta (D68): liga, mantem a copia em dia (ao abrir e a cada
// 15 min, so com a copia limpa) e envia so pelo clique do Sidney. O estado da copia vive na memoria;
// salvos ficam so o endereco e a pasta (na conta) e a pasta na lista da lateral (Repo.compartilhadoDe).
import type { EstadoCompartilhado, Perfil, PerfilId, Repo } from '../../shared/model'
import type { Armazem } from '../estado/armazem'
import { atualizar, clonar, enviar, ErroDaCopia, ler, type GitDaCopia } from './git'
import { pastaPadrao, validarPasta, validarUrl } from './validar'

export const RITMO_MS = 15 * 60_000

export interface DepsCompartilhado {
  armazem: Armazem
  perfis: { obter(id: PerfilId): Perfil; detectados(): Perfil[] }
  /** O git com o ambiente da conta (login na gaveta dela, D42). */
  gitDa(perfil: Perfil): GitDaCopia
  home: string
  dados: string
  /** 'nao-existe', 'vazia' ou 'com-arquivos' */
  situacaoDaPasta(caminho: string): 'nao-existe' | 'vazia' | 'com-arquivos'
  criarPasta(caminho: string): void
  novoId(): string
  agora(): number
  avisar(estado: EstadoCompartilhado): void
  relogio?: { repetir(fn: () => void, ms: number): () => void }
}

const SEM_REPO = 'Esta conta não tem repositório compartilhado'

function separar(pasta: string): { pai: string; nome: string } {
  const i = Math.max(pasta.lastIndexOf('\\'), pasta.lastIndexOf('/'))
  return { pai: pasta.slice(0, i), nome: pasta.slice(i + 1) }
}

/** Frase do commit: uma linha, sem caractere de controle, ate 200 caracteres. Puro. */
export function limparFrase(frase: string): string {
  // eslint-disable-next-line no-control-regex
  const limpa = frase.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 200)
  if (limpa === '') throw new Error('Escreva em poucas palavras o que mudou')
  return limpa
}

export class ServicoCompartilhado {
  private readonly estados = new Map<PerfilId, EstadoCompartilhado>()
  private pararRelogio: (() => void) | null = null

  constructor(private readonly deps: DepsCompartilhado) {}

  private ligados(): Perfil[] {
    return this.deps.perfis.detectados().filter((p) => p.compartilhado)
  }

  private repoDa(perfilId: PerfilId): Repo | undefined {
    return this.deps.armazem.carregar().repos.find((r) => r.compartilhadoDe === perfilId)
  }

  private estado(perfilId: PerfilId): EstadoCompartilhado {
    const guardado = this.estados.get(perfilId)
    if (guardado) return guardado
    const novo: EstadoCompartilhado = {
      perfilId,
      repoId: this.repoDa(perfilId)?.id ?? null,
      situacao: 'em-dia',
      alteracoes: [],
      atras: 0,
      aFrente: 0,
      ultimaAtualizacao: null,
      mensagem: null,
      ocupado: false,
    }
    this.estados.set(perfilId, novo)
    return novo
  }

  private mudar(perfilId: PerfilId, parte: Partial<EstadoCompartilhado>): EstadoCompartilhado {
    const novo = { ...this.estado(perfilId), ...parte }
    this.estados.set(perfilId, novo)
    this.deps.avisar(novo)
    return novo
  }

  /** O estado de cada conta ligada. */
  listar(): EstadoCompartilhado[] {
    return this.ligados().map((p) => this.estado(p.id))
  }

  private perfilLigado(perfilId: PerfilId): Perfil & { compartilhado: NonNullable<Perfil['compartilhado']> } {
    const perfil = this.deps.perfis.obter(perfilId)
    if (!perfil.compartilhado) throw new Error(SEM_REPO)
    return perfil as Perfil & { compartilhado: NonNullable<Perfil['compartilhado']> }
  }

  /** Roda uma conversa com o git marcando `ocupado`; a falha vira a mensagem do estado. */
  private async comGit(perfilId: PerfilId, clique: boolean, fazer: () => Promise<Partial<EstadoCompartilhado>>): Promise<EstadoCompartilhado> {
    if (this.estado(perfilId).ocupado) {
      if (clique) throw new Error('Aguarde: o repositório já está sendo atualizado')
      return this.estado(perfilId)
    }
    this.mudar(perfilId, { ocupado: true })
    try {
      return this.mudar(perfilId, { ocupado: false, situacao: 'em-dia', mensagem: null, ...(await fazer()) })
    } catch (erro) {
      const e = erro instanceof ErroDaCopia ? erro : null
      const mensagem = erro instanceof Error ? erro.message : String(erro)
      const final = this.mudar(perfilId, { ocupado: false, situacao: e?.falha === 'sem-conexao' ? 'sem-conexao' : 'erro', mensagem })
      if (clique) throw new Error(mensagem, { cause: erro })
      return final
    }
  }

  /** Le a copia sem falar com o servidor (rapido): alteracoes, atras e a frente. */
  private async leitura(perfil: Perfil): Promise<Partial<EstadoCompartilhado>> {
    const pasta = perfil.compartilhado?.pasta ?? ''
    if (this.deps.situacaoDaPasta(pasta) === 'nao-existe') {
      throw new ErroDaCopia('erro', 'A pasta da cópia sumiu: ligue o repositório de novo no cartão da conta')
    }
    const { alteracoes, atras, aFrente } = await ler(this.deps.gitDa(perfil), pasta)
    return { alteracoes, atras, aFrente }
  }

  /** Liga o repositorio na conta: baixa a copia (ou reaproveita a que ja esta na pasta) e poe na lateral. */
  async conectar(perfilId: PerfilId, url: string, pastaEscolhida: string | null): Promise<EstadoCompartilhado> {
    const perfil = this.deps.perfis.obter(perfilId)
    const endereco = validarUrl(url)
    const pasta = validarPasta(pastaEscolhida ?? pastaPadrao(this.deps.home, perfilId), this.deps.home, this.deps.dados)
    const outra = this.ligados().find((p) => p.id !== perfilId && p.compartilhado?.pasta.toLowerCase() === pasta.toLowerCase())
    if (outra) throw new Error(`Esta pasta já é o repositório compartilhado da conta ${outra.nome}`)
    if (this.repoDa(perfilId)) throw new Error('Desligue o repositório atual antes de ligar outro')
    const situacao = this.deps.situacaoDaPasta(pasta)
    if (situacao === 'com-arquivos') throw new Error('A pasta já tem arquivos: escolha uma pasta vazia')
    return this.comGit(perfilId, true, async () => {
      const { pai, nome } = separar(pasta)
      this.deps.criarPasta(pai)
      await clonar(this.deps.gitDa(perfil), endereco, pai, nome)
      const repo = this.salvarLigacao(perfilId, endereco, pasta)
      const lido = await this.leitura(this.deps.perfis.obter(perfilId))
      return { ...lido, repoId: repo.id, ultimaAtualizacao: this.deps.agora() }
    })
  }

  private salvarLigacao(perfilId: PerfilId, url: string, pasta: string): Repo {
    const estado = this.deps.armazem.carregar()
    estado.perfis[perfilId] = { ...estado.perfis[perfilId], compartilhado: { url, pasta } }
    const nome = separar(pasta).nome
    const repo: Repo = { id: this.deps.novoId(), nome, caminho: pasta, perfilPadraoId: perfilId, compartilhadoDe: perfilId }
    estado.repos.push(repo)
    this.deps.armazem.salvar(estado)
    return repo
  }

  /**
   * Tira o repositorio da conta e da lateral. Os arquivos ficam no disco (a tela avisa onde).
   * Os quadros abertos na pasta saem junto pelo `removerRepo` (o mesmo de fechar uma pasta).
   */
  async desconectar(perfilId: PerfilId, removerRepo: (repoId: string) => Promise<unknown>): Promise<void> {
    this.perfilLigado(perfilId)
    if (this.estado(perfilId).ocupado) throw new Error('Aguarde: o repositório está sendo atualizado')
    const repo = this.repoDa(perfilId)
    if (repo) await removerRepo(repo.id)
    const estado = this.deps.armazem.carregar()
    const { compartilhado: _antigo, ...resto } = estado.perfis[perfilId] ?? {}
    estado.perfis[perfilId] = resto
    this.deps.armazem.salvar(estado)
    this.estados.delete(perfilId)
  }

  /** So le a pasta (depois de o Sidney mexer nela): nada de rede. */
  async ler(perfilId: PerfilId): Promise<EstadoCompartilhado> {
    const perfil = this.perfilLigado(perfilId)
    if (this.estado(perfilId).ocupado) return this.estado(perfilId)
    try {
      return this.mudar(perfilId, await this.leitura(perfil))
    } catch (erro) {
      return this.mudar(perfilId, { situacao: 'erro', mensagem: erro instanceof Error ? erro.message : String(erro) })
    }
  }

  /** Busca e traz as novidades. `clique` = o botao Atualizar: pode abrir o login e lanca o erro. */
  async atualizar(perfilId: PerfilId, clique: boolean): Promise<EstadoCompartilhado> {
    const perfil = this.perfilLigado(perfilId)
    return this.comGit(perfilId, clique, async () => {
      const lido = await this.leitura(perfil)
      const aviso = await atualizar(this.deps.gitDa(perfil), perfil.compartilhado?.pasta ?? '', clique)
      return { ...lido, ...(await this.leitura(perfil)), mensagem: aviso, ultimaAtualizacao: this.deps.agora() }
    })
  }

  /** So o clique do Sidney chega aqui (D68): commit com a frase dele e push, nunca --force. */
  async enviar(perfilId: PerfilId, frase: string): Promise<EstadoCompartilhado> {
    const perfil = this.perfilLigado(perfilId)
    const limpa = limparFrase(frase)
    return this.comGit(perfilId, true, async () => {
      await enviar(this.deps.gitDa(perfil), perfil.compartilhado?.pasta ?? '', limpa)
      return { ...(await this.leitura(perfil)), ultimaAtualizacao: this.deps.agora() }
    })
  }

  /** Ao abrir o app e a cada 15 min, sem janela de login. */
  iniciar(): void {
    const rodada = (): void => {
      for (const p of this.ligados()) void this.atualizar(p.id, false)
    }
    rodada()
    const relogio = this.deps.relogio ?? {
      repetir: (fn: () => void, ms: number) => {
        const id = setInterval(fn, ms)
        return () => clearInterval(id)
      },
    }
    this.pararRelogio = relogio.repetir(rodada, RITMO_MS)
  }

  parar(): void {
    this.pararRelogio?.()
    this.pararRelogio = null
  }
}
