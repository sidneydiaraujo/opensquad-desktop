// O que esta aberto por cima da lousa (Fatia 53): busca, lista, imagem, apresentacao, atalhos, e o aviso com botoes.
// Quem pede (tecla, barra, Ctrl+K) nao conhece quem desenha: os dois se encontram aqui.
import { useSyncExternalStore } from 'react'

export type Janela = { qual: 'buscar' | 'atalhos' } | { qual: 'lista'; texto?: string } | { qual: 'imagem' | 'apresentar'; frameId?: string }
/** Um aviso que pergunta: some sozinho se ninguem escolher. */
export interface Escolha {
  texto: string
  botoes: ReadonlyArray<{ nome: string; fazer(): void }>
}

function guarda<T>(inicial: T): { ler(): T; por(v: T): void; useValor(): T } {
  let valor = inicial
  const ouvintes = new Set<() => void>()
  const assinar = (f: () => void): (() => void) => {
    ouvintes.add(f)
    return () => ouvintes.delete(f)
  }
  const ler = (): T => valor
  return {
    ler,
    por: (v) => {
      valor = v
      ouvintes.forEach((f) => f())
    },
    useValor: () => useSyncExternalStore(assinar, ler),
  }
}

export const janela = guarda<Janela | null>(null)
/** Uma seta acabou de ser solta no vazio (Fatia 55): onde, na tela, oferecer um bloco para a ponta dela. */
export const pontaSolta = guarda<{ conectorId: string; x: number; y: number } | null>(null)
export const escolha = guarda<Escolha | null>(null)
/** O grupo em que se entrou com dois cliques. */
export const grupoAberto = guarda<string | null>(null)
/** O bloco de onde o pincel copiou o visual, enquanto ele esta na mao. */
export const pincel = guarda<boolean>(false)
