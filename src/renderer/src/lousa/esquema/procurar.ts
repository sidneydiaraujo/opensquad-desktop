// Procurar na lousa e a ordem das paginas da apresentacao (Fatia 53). Puro.
import { NOME_ETIQUETA, type Bloco, type DocumentoBlocos } from '../../../../shared/blocos'
import { aplicarOps, type Op } from '../../../../shared/blocos/ops'
import { guardadosPor } from '../../../../shared/blocos/ramos'

/** Sem acento e sem maiuscula. */
export const plano = (t: string): string => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const textoDe = (b: Bloco): string => (b.tipo === 'frame' ? b.titulo : [b.texto, ...(b.etiquetas ?? []).map((e) => NOME_ETIQUETA[e])].join(' '))

/** Os blocos com o termo (texto, titulo ou etiqueta), na ordem de leitura. */
export function procurar(doc: DocumentoBlocos, termo: string): string[] {
  const t = plano(termo.trim())
  if (!t) return []
  return doc.blocos.filter((b) => plano(textoDe(b)).includes(t)).sort((a, b) => a.caixa.y - b.caixa.y || a.caixa.x - b.caixa.x).map((b) => b.id)
}

/** O que abrir para o bloco sair de dentro de um ramo guardado. */
export function opsMostrar(doc: DocumentoBlocos, id: string): Op[] {
  const ops: Op[] = []
  for (let atual = doc, vez = 0; vez < 50; vez++) {
    const dono = [...guardadosPor(atual)].find(([, ids]) => ids.includes(id))?.[0]
    const b = atual.blocos.find((x) => x.id === dono)
    if (!b) break
    const op: Op = { op: 'atualizar', id: b.id, revBase: b.rev, campos: { recolhido: false } }
    ops.push(op)
    atual = aplicarOps(atual, [op]).doc
  }
  return ops
}

/** Os frames como paginas: linha por linha (os que comecam quase na mesma altura contam como a mesma linha). */
export function paginas(doc: DocumentoBlocos): Array<Extract<Bloco, { tipo: 'frame' }>> {
  const frames = doc.blocos.filter((b): b is Extract<Bloco, { tipo: 'frame' }> => b.tipo === 'frame').sort((a, b) => a.caixa.y - b.caixa.y)
  const linhas: Array<typeof frames> = []
  for (const f of frames) {
    const linha = linhas[linhas.length - 1]
    if (linha && f.caixa.y - linha[0]!.caixa.y < Math.min(200, linha[0]!.caixa.altura / 2)) linha.push(f)
    else linhas.push([f])
  }
  return linhas.flatMap((l) => l.sort((a, b) => a.caixa.x - b.caixa.x))
}
