// Disco e gravador do blocos.json (T37.2). O gravador agrupa: no maximo uma gravacao a cada 300 ms, uma por
// vez, e fora do caminho sincrono (a thread principal tambem repassa a saida de todos os terminais).
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

export interface DiscoBlocos {
  /** null = o arquivo nao existe. */
  ler(): Promise<string | null>
  gravar(texto: string): Promise<void>
  /** Guarda o arquivo estragado ao lado (`.corrompido-<ms>`) para o app comecar vazio sem perder nada. */
  isolar(): Promise<void>
}

/** Arquivo de verdade: grava em `.tmp` e troca (atomico, como o armazem do estado). */
export function discoReal(caminho: string): DiscoBlocos {
  return {
    async ler() {
      try {
        return await readFile(caminho, 'utf8')
      } catch (erro) {
        if ((erro as NodeJS.ErrnoException).code === 'ENOENT') return null
        throw erro
      }
    },
    async gravar(texto) {
      await mkdir(dirname(caminho), { recursive: true })
      await writeFile(`${caminho}.tmp`, texto, 'utf8')
      await rename(`${caminho}.tmp`, caminho)
    },
    async isolar() {
      await rename(caminho, `${caminho}.corrompido-${Date.now()}`)
    },
  }
}

export interface OpcoesGravador {
  disco: DiscoBlocos
  esperaMs?: number
  agora?: () => number
  agendar?: (f: () => void, ms: number) => unknown
  /** Cancela o que `agendar` devolveu (o padrao e o clearTimeout). */
  cancelar?: (id: unknown) => void
  aoGravar?: (ms: number, bytes: number) => void
  aoErro?: (erro: unknown) => void
}

export interface Gravador {
  /** O texto e pedido so na hora de gravar: marcar 100 vezes custa uma conversao. */
  marcar(texto: () => string): void
  /** Grava o que esta pendente agora (usado no before-quit). */
  despejar(): Promise<void>
  /** Tem texto esperando para gravar ou uma gravacao em curso. */
  temPendencia(): boolean
}

export const ESPERA_PADRAO_MS = 300

export function criarGravador(o: OpcoesGravador): Gravador {
  const espera = o.esperaMs ?? ESPERA_PADRAO_MS
  const agora = o.agora ?? Date.now
  const agendar = o.agendar ?? ((f, ms) => setTimeout(f, ms))
  const cancelar = o.cancelar ?? ((id) => clearTimeout(id as ReturnType<typeof setTimeout>))
  let pendente: (() => string) | null = null
  let relogio: unknown = null
  let gravando: Promise<void> | null = null

  async function gravarAgora(): Promise<void> {
    const fazer = pendente
    pendente = null
    if (!fazer) return
    const inicio = agora()
    try {
      const texto = fazer()
      await o.disco.gravar(texto)
      o.aoGravar?.(agora() - inicio, Buffer.byteLength(texto, 'utf8'))
    } catch (erro) {
      pendente ??= fazer // nao perde o que nao gravou: a proxima marca ou o despejar tentam de novo
      o.aoErro?.(erro)
    }
  }

  function rodar(): Promise<void> {
    gravando = gravarAgora().finally(() => {
      gravando = null
      if (pendente && relogio === null) relogio = agendar(disparar, espera) // mudou durante a gravacao
    })
    return gravando
  }

  function disparar(): void {
    relogio = null
    if (gravando) return // a gravacao em curso reagenda ao terminar
    void rodar()
  }

  return {
    marcar(texto) {
      pendente = texto
      if (relogio === null && !gravando) relogio = agendar(disparar, espera)
    },
    temPendencia: () => pendente !== null || gravando !== null,
    async despejar() {
      if (relogio !== null) {
        cancelar(relogio)
        relogio = null
      }
      while (gravando || pendente) {
        if (gravando) await gravando
        else if (pendente) {
          const antes = pendente
          await rodar()
          if (pendente === antes) break // falhou e voltou para a fila: nao gira em falso
        }
      }
    },
  }
}
