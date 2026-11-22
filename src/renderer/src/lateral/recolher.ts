// Lateral recolhida (A32): mais espaco para a lousa. A escolha fica neste PC (localStorage); se o
// navegador nao deixar ler ou gravar, a lateral so volta aberta. O Ctrl+K tambem alterna.

const CHAVE = 'lousa.lateralRecolhida'

type Guardar = Pick<Storage, 'getItem' | 'setItem'>

function guardado(): Guardar | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function lerRecolhida(armazem: Guardar | null = guardado()): boolean {
  try {
    return armazem?.getItem(CHAVE) === '1'
  } catch {
    return false
  }
}

export function gravarRecolhida(recolhida: boolean, armazem: Guardar | null = guardado()): void {
  try {
    armazem?.setItem(CHAVE, recolhida ? '1' : '0')
  } catch {
    // sem armazenamento: vale so ate fechar o app
  }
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
