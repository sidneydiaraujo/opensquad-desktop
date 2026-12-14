// Etiqueta aberta e modo (minimo, normal, maximo) de cada quadro, na preferencia `lousa.kanbanVivo` (Fatia 47, D97):
// um JSON `{ [quadroId]: { aberta, modo } }` guardado pelo main em preferencias.json, nunca no localStorage.
// So o que difere do padrao (fechada, normal) e gravado, para o arquivo nao crescer com quadro que ja fechou.
import { MODOS, type Modo } from './modelo'

export const CHAVE_KANBAN_VIVO = 'lousa.kanbanVivo'

export interface EstadoKanban {
  aberta: boolean
  modo: Modo
}

export const ESTADO_PADRAO: EstadoKanban = { aberta: false, modo: 'normal' }

const ehModo = (v: unknown): v is Modo => MODOS.some((m) => m === v)

/** Le o JSON guardado; texto estragado ou de formato errado vira "nada guardado". Valor ruim cai so no proprio quadro. */
export function lerEstados(texto: string | null): Record<string, EstadoKanban> {
  if (texto === null) return {}
  let bruto: unknown
  try {
    bruto = JSON.parse(texto)
  } catch {
    return {}
  }
  if (bruto === null || typeof bruto !== 'object' || Array.isArray(bruto)) return {}
  const saida: Record<string, EstadoKanban> = {}
  for (const [id, valor] of Object.entries(bruto)) {
    if (valor === null || typeof valor !== 'object') continue
    const { aberta, modo } = valor as Record<string, unknown>
    saida[id] = {
      aberta: aberta === true,
      modo: ehModo(modo) ? modo : ESTADO_PADRAO.modo,
    }
  }
  return saida
}

export function estadoDoQuadro(texto: string | null, quadroId: string): EstadoKanban {
  return lerEstados(texto)[quadroId] ?? ESTADO_PADRAO
}

const ehPadrao = (e: EstadoKanban): boolean => e.aberta === ESTADO_PADRAO.aberta && e.modo === ESTADO_PADRAO.modo

/** O texto a guardar depois de mudar o estado de um quadro (os outros ficam como estavam). */
export function textoComEstado(texto: string | null, quadroId: string, estado: EstadoKanban): string {
  const todos = lerEstados(texto)
  if (ehPadrao(estado)) delete todos[quadroId]
  else todos[quadroId] = estado
  return JSON.stringify(todos)
}
