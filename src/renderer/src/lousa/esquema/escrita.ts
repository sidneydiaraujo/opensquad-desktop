// Quem esta escrevendo e quem vai escrever (Fatia 53). O bloco que nasce pelo teclado leva um instante ate o campo dele
// abrir: as letras digitadas nesse meio-tempo ficam guardadas e entram nele, em vez de virarem atalhos da lousa.
const doTeclado = new Set<string>()
export const marcarDoTeclado = (id: string): void => void doTeclado.add(id)
export const nasceuDoTeclado = (id: string): boolean => doTeclado.has(id)
export const terminarCadeia = (id: string): void => void doTeclado.delete(id)

const ouvintes = new Map<string, () => void>()
/** O campo do bloco se inscreve; `pedirEscrita` abre a edicao dele de fora. */
export function aoPedirEscrita(id: string, abrir: () => void): () => void {
  ouvintes.set(id, abrir)
  return () => {
    if (ouvintes.get(id) === abrir) ouvintes.delete(id)
  }
}
export const pedirEscrita = (id: string): void => ouvintes.get(id)?.()

const PRAZO_MS = 2500
let espera: { id: string; letras: string; parar(): void } | null = null

/** Uma tecla enquanto se espera: letra entra na fila; Backspace tira a ultima. null = a tecla nao e de escrever. */
export function naFila(letras: string, e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'altKey' | 'metaKey'>): string | null {
  if ((e.ctrlKey && !e.altKey) || e.metaKey) return null
  // o Enter e o Tab de quem digita rapido nao criam outro bloco no meio do caminho
  if (e.key === 'Enter' || e.key === 'Tab') return letras
  if (e.key === 'Backspace') return letras.slice(0, -1)
  return [...e.key].length === 1 ? letras + e.key : null
}

export function esperarCampo(id: string): void {
  espera?.parar()
  const tecla = (e: KeyboardEvent): void => {
    if (!espera) return
    const letras = naFila(espera.letras, e)
    if (letras === null) return
    espera.letras = letras
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  const prazo = window.setTimeout(() => espera?.parar(), PRAZO_MS)
  const parar = (): void => {
    window.removeEventListener('keydown', tecla, true)
    window.clearTimeout(prazo)
    espera = null
  }
  window.addEventListener('keydown', tecla, true)
  espera = { id, letras: '', parar }
}

/** O campo abriu: devolve o que foi digitado enquanto ele nao existia. */
export function letrasGuardadas(id: string): string {
  if (espera?.id !== id) return ''
  const { letras, parar } = espera
  parar()
  return letras
}
