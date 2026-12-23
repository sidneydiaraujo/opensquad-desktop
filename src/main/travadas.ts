// Vigia de travadas (Fatia 50). No Electron o mouse e o teclado passam pelo processo main: enquanto ele esta ocupado, a
// janela inteira para e o Windows a pinta de branco. Aqui fica anotado no registro do dia quanto durou cada parada e o
// que rodava. So nomes de canal e tempos: nunca conteudo.
import { log } from './log'

/** Parada menor que isto ninguem percebe. */
export const TRAVADA_MS = 200
const BATIDA_MS = 100
/** No maximo um aviso por canal neste tempo: um dia ruim nao enche o registro. */
const REPETIR_MS = 60_000

const avisados = new Map<string, number>()

function avisar(quem: string, ms: number, agora: number): void {
  if (agora - (avisados.get(quem) ?? -REPETIR_MS) < REPETIR_MS) return
  avisados.set(quem, agora)
  log('warn', `travada: ${quem} segurou o app por ${Math.round(ms)} ms`)
}

let ultimoLento: { quem: string; ate: number } | null = null

/** Roda `fazer` e anota se a parte que nao espera nada (sincrona) demorou. Devolve o que ele devolver. */
export function cronometrar<T>(quem: string, fazer: () => T, agora: () => number = Date.now): T {
  const inicio = agora()
  try {
    return fazer()
  } finally {
    const fim = agora()
    if (fim - inicio >= TRAVADA_MS) {
      ultimoLento = { quem, ate: fim }
      avisar(quem, fim - inicio, fim)
    }
  }
}

/** Quanto a batida atrasou; 0 se veio na hora. `pausa` enorme = o PC dormiu, nao e travada. Puro. */
export function atraso(desde: number, agora: number): number {
  const passou = agora - desde - BATIDA_MS
  return passou >= TRAVADA_MS && passou < 60_000 ? passou : 0
}

/** Bate sempre no main: batida atrasada = algo o segurou. O que nao veio de um canal sai como "tarefa interna". */
export function vigiarTravadas(): () => void {
  let desde = Date.now()
  const relogio = setInterval(() => {
    const agora = Date.now()
    const parado = atraso(desde, agora)
    const jaDito = ultimoLento !== null && ultimoLento.ate >= desde
    if (parado > 0 && !jaDito) avisar('tarefa interna', parado, agora)
    desde = agora
  }, BATIDA_MS)
  relogio.unref()
  return () => clearInterval(relogio)
}
