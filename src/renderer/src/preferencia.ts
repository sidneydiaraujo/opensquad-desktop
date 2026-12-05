// Escolha liga/desliga da tela que fica neste PC (localStorage): lateral recolhida (A32), minimapa
// minimizado (A34). Se o navegador nao deixar ler ou gravar, vale o padrao e nada quebra.

export type Guardar = Pick<Storage, 'getItem' | 'setItem'>

export function armazemPadrao(): Guardar | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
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
