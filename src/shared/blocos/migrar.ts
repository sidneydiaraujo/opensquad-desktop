// Notas viram blocos de texto (T38.7): a nota solta da lousa (T26) sai da tela e o texto dela entra no documento
// de blocos uma vez so. Puro: o main le as notas do estado e grava o documento.
import type { BlocoTexto, DocumentoBlocos } from '../blocos'
import type { Nota } from '../model'

/** Menor caixa do bloco de texto (a mesma do redimensionar, 04-experiencia 2.4). */
const MINIMO_TEXTO = { largura: 120, altura: 40 } as const

/** Cada nota vira bloco `texto` com o mesmo id, caixa e texto, tamanho 'm', rev 0, origem usuario, z em sequencia. */
export function notasParaBlocos(notas: Nota[], zInicial: number): BlocoTexto[] {
  return notas.map((n, i) => ({
    id: n.id,
    tipo: 'texto',
    texto: n.texto,
    tamanho: 'm',
    caixa: {
      x: n.caixa.x,
      y: n.caixa.y,
      largura: Math.max(MINIMO_TEXTO.largura, n.caixa.largura),
      altura: Math.max(MINIMO_TEXTO.altura, n.caixa.altura),
    },
    z: zInicial + i,
    rev: 0,
    origem: { de: 'usuario' },
  }))
}

/** Junta as notas ao documento se ainda nao foram (`notasMigradas`); id que ja existe nao duplica. */
export function migrarNotas(doc: DocumentoBlocos, notas: Nota[]): { doc: DocumentoBlocos; mudou: boolean } {
  if (doc.notasMigradas) return { doc, mudou: false }
  const ids = new Set(doc.blocos.map((b) => b.id))
  const novas = notas.filter((n) => !ids.has(n.id))
  const zInicial = doc.blocos.reduce((m, b) => Math.max(m, b.z), -1) + 1
  return {
    doc: { ...doc, blocos: [...doc.blocos, ...notasParaBlocos(novas, zInicial)], notasMigradas: true },
    mudou: true,
  }
}
