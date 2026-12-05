// Lateral recolhida (A32): mais espaco para a lousa. A escolha fica neste PC (ver preferencia.ts); se o
// navegador nao deixar ler ou gravar, a lateral so volta aberta. O Ctrl+K tambem alterna.
import { armazemPadrao, gravarLigada, lerLigada, type Guardar } from '../preferencia'

const CHAVE = 'lousa.lateralRecolhida'

export function lerRecolhida(armazem: Guardar | null = armazemPadrao()): boolean {
  return lerLigada(CHAVE, armazem)
}

export function gravarRecolhida(recolhida: boolean, armazem: Guardar | null = armazemPadrao()): void {
  gravarLigada(CHAVE, recolhida, armazem)
}

const ouvintes = new Set<() => void>()

/** O Ctrl+K pede para alternar; a Lateral escuta. */
export function alternarLateral(): void {
  for (const ouvinte of ouvintes) ouvinte()
}

export function aoAlternarLateral(cb: () => void): () => void {
  ouvintes.add(cb)
  return () => ouvintes.delete(cb)
}
