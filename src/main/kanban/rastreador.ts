// Segue cada KANBAN.md em uso (Fatia 47, D97): relê quando ele muda, atualiza o historico (historico.ts) e grava em
// <userData>\kanban-vivo\<chave>.json. Nunca escreve em pasta de projeto nem em ~/.claude* / ~/.codex*.
// `fs.watchFile` (1 s) em vez de `fs.watch`: o watch perde a troca de arquivo por renomeacao no Windows.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, unwatchFile, watchFile, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { CardVivo } from '../../shared/ipcKanban'
import { log } from '../log'
import { normalizarCaminho } from '../repos/sugerir'
import { lerCards } from './cards'
import { atualizarHistorico, lerHistoricoGravado, painelDoHistorico, type Historico } from './historico'

export const INTERVALO_MS = 1000

/** A chave do kanban: 16 letras do sha1 do caminho (sem diferenciar maiuscula nem barra). */
export function chaveDoKanban(arquivo: string): string {
  return createHash('sha1').update(normalizarCaminho(arquivo)).digest('hex').slice(0, 16)
}

/** O que o rastreador usa do disco; em teste, uma memoria. */
export interface DiscoRastreador {
  /** O texto do arquivo, ou null se nao existe (ou nao deu para ler). */
  ler(caminho: string): string | null
  /** Grava (cria a pasta se preciso); pode lancar. */
  gravar(caminho: string, texto: string): void
  /** Chama `aoMudar` quando o arquivo muda; devolve o que para de olhar. */
  olhar(caminho: string, aoMudar: () => void): () => void
}

export const discoRastreador: DiscoRastreador = {
  ler: (c) => {
    try {
      return readFileSync(c, 'utf8')
    } catch {
      return null
    }
  },
  gravar: (c, t) => {
    mkdirSync(dirname(c), { recursive: true })
    writeFileSync(`${c}.tmp`, t, 'utf8')
    renameSync(`${c}.tmp`, c)
  },
  olhar: (c, aoMudar) => {
    // persistent: false = o relogio do watchFile nao segura o app aberto
    watchFile(c, { interval: INTERVALO_MS, persistent: false }, (atual, anterior) => {
      if (atual.mtimeMs !== anterior.mtimeMs || atual.size !== anterior.size) aoMudar()
    })
    return () => unwatchFile(c)
  },
}

export interface LeituraDoKanban {
  chave: string
  ativos: CardVivo[]
  concluidos: CardVivo[]
}

interface Seguido {
  chave: string
  historico: Historico | null
  parar: () => void
}

export class Rastreador {
  private readonly seguidos = new Map<string, Seguido>()

  /**
   * `pasta` = <userData>\kanban-vivo. `mudou(chave)`: o historico daquele kanban mudou (a tela pede de novo).
   * Tudo que a tela mostra passa por aqui: ela nunca ve o caminho.
   */
  constructor(
    private readonly pasta: string,
    private readonly mudou: (chave: string) => void,
    private readonly disco: DiscoRastreador = discoRastreador,
    private readonly agora: () => number = Date.now,
  ) {}

  /** Comeca a seguir o arquivo; repetir e inofensivo. Ja le o arquivo uma vez (sem avisar a tela). */
  seguir = (arquivo: string): void => {
    this.entrada(arquivo)
  }

  /** O painel do arquivo, ja com o que ele tem agora; passa a seguir o arquivo. */
  ler(arquivo: string): LeituraDoKanban {
    const e = this.entrada(arquivo)
    this.atualizar(arquivo, e, true)
    return { chave: e.chave, ...painelDoHistorico(e.historico ?? { proximo: 1, registros: [] }) }
  }

  /** Para de olhar tudo (o app esta saindo). */
  parar(): void {
    for (const s of this.seguidos.values()) s.parar()
    this.seguidos.clear()
  }

  private entrada(arquivo: string): Seguido {
    const id = normalizarCaminho(arquivo)
    const ja = this.seguidos.get(id)
    if (ja) return ja
    const e: Seguido = { chave: chaveDoKanban(arquivo), historico: null, parar: () => undefined }
    this.seguidos.set(id, e)
    const gravado = this.disco.ler(this.arquivoDoHistorico(e.chave))
    e.historico = gravado === null ? null : lerHistoricoGravado(gravado)
    this.atualizar(arquivo, e, false)
    try {
      e.parar = this.disco.olhar(arquivo, () => this.atualizar(arquivo, e, true))
    } catch (erro) {
      log('warn', 'kanban: não deu para seguir o arquivo', erro) // sem relogio, o painel ainda le a cada pedido
    }
    return e
  }

  private arquivoDoHistorico(chave: string): string {
    return join(this.pasta, `${chave}.json`)
  }

  /** Relê o arquivo e atualiza o historico; `avisar`: se mudou, a tela e avisada. Arquivo sumido: fica como esta. */
  private atualizar(arquivo: string, e: Seguido, avisar: boolean): void {
    const texto = this.disco.ler(arquivo)
    if (texto === null) return
    const antes = e.historico
    const depois = atualizarHistorico(antes, lerCards(texto), this.agora())
    const mudou = antes === null || JSON.stringify(antes) !== JSON.stringify(depois)
    e.historico = depois
    if (!mudou) return
    try {
      this.disco.gravar(this.arquivoDoHistorico(e.chave), JSON.stringify(depois))
    } catch (erro) {
      log('warn', 'kanban: não deu para gravar o histórico (segue só na memória)', erro)
    }
    if (avisar && antes !== null) this.mudou(e.chave)
  }
}
