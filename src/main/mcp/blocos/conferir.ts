// As recusas do `criar_blocos` (F6, T42.2), antes de qualquer op. Puro. Cada mensagem diz ao agente como acertar.
import type { Bloco, DocumentoBlocos } from '../../../shared/blocos'
import { dentroDoFrame } from '../../../shared/blocos/geometria'
import { templatePorId } from '../../../shared/templates'
import { ehDoQuadro } from './alcance'
import type { PedidoCriar } from './criar'

export const LIMITES_CRIAR = { blocos: 40, conectores: 60 } as const

function conferirTamanho(pedido: PedidoCriar): string | null {
  if (pedido.blocos.length > LIMITES_CRIAR.blocos) return `No máximo ${LIMITES_CRIAR.blocos} blocos por chamada; divida em mais chamadas com o mesmo frame.`
  if (pedido.conectores.length > LIMITES_CRIAR.conectores) return `No máximo ${LIMITES_CRIAR.conectores} conectores por chamada.`
  return null
}

/** Sem "organizar" o agente da os lugares; com ele, o app da, e frame dentro do desenho nao tem como ser arrumado. */
function conferirLugares(pedido: PedidoCriar): string | null {
  if (pedido.organizar) {
    return pedido.blocos.some((p) => p.tipo === 'frame') ? 'Com "organizar", não mande frames em blocos: faça uma chamada por frame.' : null
  }
  const sem = pedido.blocos.find((p) => p.x === undefined || p.y === undefined)
  return sem ? `O bloco "${sem.ref}" está sem x e y. Mande os dois ou use "organizar" (direita, baixo ou mapa) para o app calcular os lugares.` : null
}

function conferirTemplate(pedido: PedidoCriar): string | null {
  if (pedido.template === undefined) return pedido.blocos.length === 0 ? 'Nada para criar: mande ao menos um bloco ou um template.' : null
  if (!templatePorId(pedido.template)) return `Template "${pedido.template}" não existe.`
  const sobra = pedido.frame !== undefined || pedido.blocos.length > 0 || pedido.conectores.length > 0
  return sobra ? 'Com template, mande só o template (e o perto, se quiser); para mudar os textos dele, use atualizar_blocos depois.' : null
}

function conferirLugar(doc: DocumentoBlocos, quadroId: string, alcance: ReadonlySet<string>, pedido: PedidoCriar): string | null {
  if (pedido.perto !== undefined && !alcance.has(pedido.perto)) return `O bloco ${pedido.perto} (perto) não existe ou está fora do seu alcance.`
  if (pedido.frame === undefined) return null
  const f = doc.blocos.find((b) => b.id === pedido.frame)
  if (f === undefined || f.tipo !== 'frame') return `O frame ${pedido.frame} não existe; sem "frame", crio um novo.`
  if (ehDoQuadro(f, quadroId) || frameDoUsuarioLivre(doc, quadroId, alcance, f)) return null
  return `O frame ${pedido.frame} não é seu nem um frame vazio que o usuário ligou a você; sem "frame", crio um novo.`
}

/**
 * Frame do usuario que ele ligou ao quadro e onde so ha o que este agente criou (vazio, na primeira vez): o agente
 * desenha nele (D81, resposta do Sidney em 06/12). Frame de outro agente, fora do alcance ou com algo de outro dono, nao.
 */
function frameDoUsuarioLivre(doc: DocumentoBlocos, quadroId: string, alcance: ReadonlySet<string>, f: Bloco): boolean {
  if (f.origem.de !== 'usuario' || !alcance.has(f.id)) return false
  const dentro = new Set(dentroDoFrame(f, doc.blocos))
  return doc.blocos.every((b) => !dentro.has(b.id) || ehDoQuadro(b, quadroId))
}

function conferirRefs(alcance: ReadonlySet<string>, pedido: PedidoCriar): string | null {
  const refs = new Set<string>()
  for (const p of pedido.blocos) {
    if (refs.has(p.ref)) return `A ref "${p.ref}" aparece duas vezes.`
    refs.add(p.ref)
  }
  for (const c of pedido.conectores) {
    const solta = [c.de, c.para].find((ponta) => !refs.has(ponta) && !alcance.has(ponta))
    if (solta !== undefined) return `Conector com ponta "${solta}": não é uma ref desta chamada nem um bloco do seu alcance.`
    if (c.de === c.para) return `Conector de "${c.de}" para ele mesmo.`
  }
  return null
}

/** A primeira recusa do pedido, ou null se ele pode virar ops. */
export function conferir(doc: DocumentoBlocos, quadroId: string, alcance: ReadonlySet<string>, pedido: PedidoCriar): string | null {
  return conferirTamanho(pedido) ?? conferirTemplate(pedido) ?? conferirLugares(pedido) ?? conferirLugar(doc, quadroId, alcance, pedido) ?? conferirRefs(alcance, pedido)
}
