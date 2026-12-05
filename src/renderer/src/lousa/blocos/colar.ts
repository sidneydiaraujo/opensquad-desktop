// Copiar, colar, duplicar e ordem dos blocos (T38.4). Puro: quem manda ao main e o useSelecaoBlocos.
import { novoIdBloco, type Bloco, type Conector, type DocumentoBlocos } from '../../../../shared/blocos'
import type { Op } from '../../../../shared/blocos/ops'

/** Quanto cada colagem desloca a copia (em x e em y). */
export const DESLOCA = 24

/** Copias dos blocos com ids novos, deslocadas (+24, +24) por vez, em cima de tudo (z a partir de zAcima),
 * rev 0, origem usuario. Conectores entre blocos copiados viram conectores entre as copias (os outros nao). */
export function copiarBlocos(
  blocos: Bloco[],
  conectores: Conector[],
  { vez, zAcima }: { vez: number; zAcima: number },
  novoId: () => string = novoIdBloco,
): { blocos: Bloco[]; conectores: Conector[] } {
  const d = DESLOCA * vez
  const ids = new Map<string, string>()
  // a ordem relativa entre as copias segue a dos originais
  const porZ = [...blocos].sort((a, b) => a.z - b.z)
  const copias = porZ.map((b, i): Bloco => {
    const id = novoId()
    ids.set(b.id, id)
    return { ...b, id, caixa: { ...b.caixa, x: b.caixa.x + d, y: b.caixa.y + d }, z: zAcima + i, rev: 0, origem: { de: 'usuario' } }
  })
  const ligacoes = conectores
    .filter((c) => c.de.tipo === 'bloco' && c.para.tipo === 'bloco' && ids.has(c.de.id) && ids.has(c.para.id))
    .map((c): Conector => ({
      ...c,
      id: novoId(),
      de: { ...c.de, id: ids.get(c.de.id)! },
      para: { ...c.para, id: ids.get(c.para.id)! },
      origem: { de: 'usuario' },
    }))
  return { blocos: copias, conectores: ligacoes }
}

/** As ops que criam as copias (blocos antes dos conectores). */
export function opsCriar(copia: { blocos: Bloco[]; conectores: Conector[] }): Op[] {
  return [
    ...copia.blocos.map((bloco): Op => ({ op: 'criar', bloco })),
    ...copia.conectores.map((conector): Op => ({ op: 'ligar', conector })),
  ]
}

/** Ops de "trazer para frente" / "mandar para tras": z acima do maior / abaixo do menor, mantendo a ordem relativa. */
export function opsOrdem(doc: DocumentoBlocos, ids: string[], para: 'frente' | 'tras'): Op | null {
  const alvo = new Set(ids)
  const escolhidos = doc.blocos.filter((b) => alvo.has(b.id)).sort((a, b) => a.z - b.z)
  if (escolhidos.length === 0) return null
  const outros = doc.blocos.filter((b) => !alvo.has(b.id)).map((b) => b.z)
  if (outros.length === 0) return null
  const n = escolhidos.length
  const inicio = para === 'frente' ? Math.max(...outros) + 1 : Math.min(...outros) - n
  return { op: 'ordem', zs: escolhidos.map((b, i) => ({ id: b.id, z: inicio + i })) }
}

/** O que o Delete faz com a selecao: apaga so os blocos; terminal nunca e fechado por ele (o aviso diz). */
export function planoApagar(selecionados: Array<{ id: string; type?: string }>): { ids: string[]; aviso: string } | null {
  const ids = selecionados.filter((n) => n.type === 'bloco').map((n) => n.id)
  if (ids.length === 0) return null
  const quantos = ids.length === 1 ? '1 bloco apagado' : `${ids.length} blocos apagados`
  const comTerminal = selecionados.some((n) => n.type === 'quadro')
  return { ids, aviso: `${quantos} · Ctrl+Z desfaz${comTerminal ? ' · Terminais não são fechados pelo Delete' : ''}` }
}
