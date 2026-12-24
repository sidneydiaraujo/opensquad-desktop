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

export type AcaoTecla =
  | 'desfazer' | 'refazer' | 'apagar' | 'copiar' | 'colar' | 'duplicar' | 'alternarModo'
  // Fatia 53
  | 'escolherTudo' | 'negrito' | 'procurar' | 'agrupar' | 'desagrupar' | 'travar' | 'copiarVisual' | 'colarVisual'
  | 'armarSticky' | 'armarTexto' | 'armarForma' | 'armarSeta' | 'armarFrame' | 'ajuda' | null

interface Tecla {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
  altKey: boolean
}

type Mapa = Record<string, Exclude<AcaoTecla, null>>
const COM_CTRL: Mapa = { z: 'desfazer', y: 'refazer', c: 'copiar', v: 'colar', d: 'duplicar', a: 'escolherTudo', b: 'negrito', f: 'procurar', g: 'agrupar' }
const COM_CTRL_SHIFT: Mapa = { z: 'refazer', g: 'desagrupar', l: 'travar' }
const COM_CTRL_ALT: Mapa = { c: 'copiarVisual', v: 'colarVisual' }
/** Uma letra so, com o foco na lousa (nunca num terminal nem num campo). */
const SOZINHA: Mapa = { delete: 'apagar', backspace: 'apagar', v: 'alternarModo', n: 'armarSticky', t: 'armarTexto', s: 'armarForma', l: 'armarSeta', f: 'armarFrame' }

/** Tecla + modificadores -> acao. A lista inteira que o usuario ve esta em config/atalhos.ts. */
export function acaoDaTecla(e: Tecla): AcaoTecla {
  const k = e.key.toLowerCase()
  const ctrl = e.ctrlKey || e.metaKey
  if (e.altKey) return ctrl && !e.shiftKey ? (COM_CTRL_ALT[k] ?? null) : null
  if (ctrl) return (e.shiftKey ? COM_CTRL_SHIFT : COM_CTRL)[k] ?? null
  if (k === '?') return 'ajuda'
  // Shift+Delete e Shift+Backspace sempre apagaram; letra com Shift nao e atalho
  if (e.shiftKey && k.length === 1) return null
  return SOZINHA[k] ?? null
}
