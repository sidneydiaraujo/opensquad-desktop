// Copiar, colar, duplicar e ordem dos blocos (T38.4). Puro: quem manda ao main e o useSelecaoBlocos.
import { novoIdBloco, type Bloco, type Conector, type DocumentoBlocos, type Ponta } from '../../../../shared/blocos'
import type { Op } from '../../../../shared/blocos/ops'
import { andar } from './setaLivre'

/** Quanto cada colagem desloca a copia (em x e em y). */
export const DESLOCA = 24

/** Copias dos blocos com ids novos, deslocadas (+24, +24) por vez, em cima de tudo (z a partir de zAcima),
 * rev 0, origem usuario. Conectores entre blocos copiados viram conectores entre as copias (os outros nao). Seta com
 * uma ponta solta vai se o bloco da outra ponta foi; solta nas duas, so se ela mesma foi escolhida (`soltas`). */
export function copiarBlocos(
  blocos: Bloco[],
  conectores: Conector[],
  { vez, zAcima, soltas }: { vez: number; zAcima: number; soltas?: ReadonlySet<string> },
  novoId: () => string = novoIdBloco,
): { blocos: Bloco[]; conectores: Conector[] } {
  const d = DESLOCA * vez
  // o grupo da copia e outro: mexer nela nao leva o original
  const grupos = new Map<string, string>()
  const grupoNovo = (g: string): string => grupos.get(g) ?? grupos.set(g, novoId()).get(g)!
  const ids = new Map<string, string>()
  // a ordem relativa entre as copias segue a dos originais
  const porZ = [...blocos].sort((a, b) => a.z - b.z)
  const copias = porZ.map((b, i): Bloco => {
    const id = novoId()
    ids.set(b.id, id)
    const { travado: _t, ...livre } = b
    return { ...livre, ...(b.grupo ? { grupo: grupoNovo(b.grupo) } : {}), id, caixa: { ...b.caixa, x: b.caixa.x + d, y: b.caixa.y + d }, z: zAcima + i, rev: 0, origem: { de: 'usuario' } }
  })
  const ponta = (p: Ponta): Ponta | null => {
    if (p.tipo === 'livre') return andar(p, d, d)
    const id = p.tipo === 'bloco' ? ids.get(p.id) : undefined
    return id ? { ...p, id } : null
  }
  const ligacoes = conectores.flatMap((c): Conector[] => {
    const [de, para] = [ponta(c.de), ponta(c.para)]
    if (!de || !para) return []
    if (de.tipo === 'livre' && para.tipo === 'livre' && !soltas?.has(c.id)) return []
    return [{ ...c, id: novoId(), de, para, origem: { de: 'usuario' } }]
  })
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

type Selecionado = { id: string; type?: string }

const contar = (n: number, um: string, varios: string): string => (n === 1 ? `1 ${um}` : `${n} ${varios}`)

/**
 * Delete com a selecao (T38.4, T39.5): blocos e linhas de conector selecionados saem; terminais e a linha do time
 * nao. `null` quando nao ha o que apagar.
 */
export function planoApagar(
  nos: Selecionado[],
  arestas: Selecionado[] = [],
): { ids: string[]; conectores: string[]; aviso: string } | null {
  const ids = nos.filter((n) => n.type === 'bloco').map((n) => n.id)
  const conectores = arestas.filter((a) => a.type === 'conector').map((a) => a.id)
  if (ids.length === 0 && conectores.length === 0) return null
  const partes = [ids.length > 0 && contar(ids.length, 'bloco', 'blocos'), conectores.length > 0 && contar(conectores.length, 'linha', 'linhas')]
  const juntas = partes.filter(Boolean).join(' e ')
  // so linhas: feminino; com bloco: masculino
  const genero = ids.length === 0 ? 'apagada' : 'apagado'
  const apagados = ids.length + conectores.length === 1 ? genero : genero + 's'
  const comTerminal = nos.some((n) => n.type === 'quadro')
  return { ids, conectores, aviso: `${juntas} ${apagados} · Ctrl+Z desfaz${comTerminal ? ' · Terminais não são fechados pelo Delete' : ''}` }
}

/** As ops do Delete, num `enviar` so (um Ctrl+Z devolve tudo). As linhas saem antes: o `remover` de um bloco ja
 * leva as linhas dele, e um `desligar` depois seria recusado. */
export function opsApagar(plano: { ids: string[]; conectores: string[] }): Op[] {
  const ops: Op[] = []
  if (plano.conectores.length > 0) ops.push({ op: 'desligar', ids: plano.conectores })
  if (plano.ids.length > 0) ops.push({ op: 'remover', ids: plano.ids })
  return ops
}
