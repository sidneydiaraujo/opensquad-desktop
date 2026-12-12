// Escolha liga/desliga da tela que fica neste PC: lateral recolhida (A32), minimapa minimizado (A34). Moram no
// preferencias.json do main (Fatia 46); o armazem padrao e a copia na memoria da tela (preferencias/loja.ts).
import { lojaDePreferencias } from './preferencias/loja'

export type Guardar = Pick<Storage, 'getItem' | 'setItem'>

export function armazemPadrao(): Guardar | null {
  return lojaDePreferencias
}

/** Ligada so se foi gravada ligada; erro ou nada gravado = desligada. */
export function lerLigada(chave: string, armazem: Guardar | null = armazemPadrao()): boolean {
  try {
    return armazem?.getItem(chave) === '1'
  } catch {
    return false
  }
}

export function gravarLigada(chave: string, ligada: boolean, armazem: Guardar | null = armazemPadrao()): void {
  try {
    armazem?.setItem(chave, ligada ? '1' : '0')
  } catch {
    // sem armazenamento: vale so ate fechar o app
  }
}
