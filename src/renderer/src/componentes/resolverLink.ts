// O que o main ja respondeu sobre cada texto citado no terminal (R1.6, Fatia 50). A resposta guardada sai NA HORA: o
// agente redesenha a tela o tempo todo e, a cada redesenho, o xterm esquece o link e pergunta de novo; com a resposta
// demorada, o clique caia no intervalo e se perdia. Resposta velha continua valendo enquanto a nova nao chega.
import { MAXIMO_DE_CITADOS, type AchadoCitado } from '../../../shared/citado'

/** Achado muda pouco; quem nao existe pode nascer a qualquer momento (o agente acabou de criar). */
export const VALIDADE_ACHADO_MS = 60_000
export const VALIDADE_NAO_ACHADO_MS = 5_000
const MAXIMO = 3_000

export type Perguntar = (repoIds: string[], textos: string[], pastas: string[]) => Promise<Array<AchadoCitado | null>>

export interface Pergunta {
  repoIds: string[]
  pastas: string[]
}

export class MemoriaDeLinks {
  private readonly guardado = new Map<string, { valor: AchadoCitado | null; ate: number }>()
  private readonly pedindo = new Map<string, Promise<void>>()

  constructor(
    private readonly perguntar: Perguntar,
    private readonly agora: () => number = Date.now,
  ) {}

  /** O que ja se sabe, na hora (mesmo velho); undefined = ainda nao perguntou. */
  sabe(p: Pergunta, texto: string): AchadoCitado | null | undefined {
    return this.guardado.get(this.chave(p, texto))?.valor
  }

  /** Pergunta ao main, num lote so, o que falta ou venceu; termina quando tudo tem resposta. Nunca falha. */
  async pedir(p: Pergunta, textos: string[]): Promise<void> {
    const novos = [...new Set(textos)].filter((t) => {
      const chave = this.chave(p, t)
      return !this.pedindo.has(chave) && (this.guardado.get(chave)?.ate ?? 0) <= this.agora()
    })
    for (let i = 0; i < novos.length; i += MAXIMO_DE_CITADOS) this.lote(p, novos.slice(i, i + MAXIMO_DE_CITADOS))
    await Promise.all(textos.map((t) => this.pedindo.get(this.chave(p, t))))
  }

  private lote(p: Pergunta, textos: string[]): void {
    const pedido = this.perguntar(p.repoIds, textos, p.pastas)
      .catch(() => textos.map(() => null))
      .then((respostas) => {
        if (this.guardado.size > MAXIMO) this.guardado.clear()
        textos.forEach((t, i) => {
          const valor = respostas[i] ?? null
          const ate = this.agora() + (valor ? VALIDADE_ACHADO_MS : VALIDADE_NAO_ACHADO_MS)
          this.guardado.set(this.chave(p, t), { valor, ate })
          this.pedindo.delete(this.chave(p, t))
        })
      })
    for (const t of textos) this.pedindo.set(this.chave(p, t), pedido)
  }

  /** As pastas citadas so mudam a resposta de quem nao e caminho inteiro. */
  private chave(p: Pergunta, texto: string): string {
    const pastas = /^([A-Za-z]:|[\\/~])/.test(texto) ? '' : p.pastas.join('|')
    return `${p.repoIds.join(',')}\n${pastas}\n${texto}`
  }
}

/** Uma so para a tela inteira: quadros da mesma pasta aproveitam a mesma resposta. */
export const memoriaDeLinks = new MemoriaDeLinks((repoIds, textos, pastas) =>
  window.lousa.arquivos.resolver(repoIds, textos, pastas),
)
