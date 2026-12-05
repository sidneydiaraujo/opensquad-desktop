// Teclas da lousa (T38.3): de quem e a tecla e qual acao ela pede. Puro: quem escuta e o useTeclasLousa.

export interface AlvoTecla {
  tag: string
  editavel: boolean
  dentroDeXterm: boolean
  janelaAberta: boolean
}

const CAMPOS = new Set(['INPUT', 'TEXTAREA', 'SELECT'])

/** A tecla e da lousa? Nao quando o foco esta num campo, num terminal ou com uma janela aberta. */
export function teclaDaLousa(alvo: AlvoTecla): boolean {
  return !alvo.editavel && !alvo.dentroDeXterm && !alvo.janelaAberta && !CAMPOS.has(alvo.tag.toUpperCase())
}

/** Monta o AlvoTecla a partir do foco atual do documento. */
export function alvoDoFoco(doc: Document): AlvoTecla {
  const el = doc.activeElement as HTMLElement | null
  const tag = el?.tagName ?? 'BODY'
  return {
    tag,
    editavel: !!el && (el.isContentEditable || CAMPOS.has(tag)),
    dentroDeXterm: !!el?.closest?.('.xterm'),
    janelaAberta: !!doc.querySelector('[role="dialog"]'),
  }
}

export type AcaoTecla = 'desfazer' | 'refazer' | 'apagar' | 'copiar' | 'colar' | 'duplicar' | 'alternarModo' | null

interface Tecla {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
  altKey: boolean
}

const COM_CTRL: Record<string, Exclude<AcaoTecla, null>> = { z: 'desfazer', y: 'refazer', c: 'copiar', v: 'colar', d: 'duplicar' }

/** Tecla + modificadores -> acao (Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z, Delete, Backspace, Ctrl+C, Ctrl+V, Ctrl+D, V). */
export function acaoDaTecla(e: Tecla): AcaoTecla {
  if (e.altKey) return null
  const k = e.key.toLowerCase()
  if (e.ctrlKey || e.metaKey) {
    if (k === 'z' && e.shiftKey) return 'refazer'
    return e.shiftKey ? null : (COM_CTRL[k] ?? null)
  }
  if (k === 'delete' || k === 'backspace') return 'apagar'
  if (k === 'v' && !e.shiftKey) return 'alternarModo'
  return null
}
