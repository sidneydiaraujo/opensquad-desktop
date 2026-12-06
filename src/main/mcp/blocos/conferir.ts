// As recusas do `criar_blocos` (F6, T42.2), antes de qualquer op. Puro. Cada mensagem diz ao agente como acertar.
import type { DocumentoBlocos } from '../../../shared/blocos'
import { templatePorId } from '../../../shared/templates'
import { ehDoQuadro } from './alcance'
import type { PedidoCriar } from './criar'

export const LIMITES_CRIAR = { blocos: 40, conectores: 60 } as const

function conferirTamanho(pedido: PedidoCriar): string | null {
  if (pedido.blocos.length > LIMITES_CRIAR.blocos) return `No máximo ${LIMITES_CRIAR.blocos} blocos por chamada; divida em mais chamadas com o mesmo frame.`
  if (pedido.conectores.length > LIMITES_CRIAR.conectores) return `No máximo ${LIMITES_CRIAR.conectores} conectores por chamada.`
  return null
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
  const meu = f !== undefined && f.tipo === 'frame' && ehDoQuadro(f, quadroId)
  return meu ? null : `O frame ${pedido.frame} não existe ou não foi criado por você; sem "frame", crio um novo.`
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
  return conferirTamanho(pedido) ?? conferirTemplate(pedido) ?? conferirLugar(doc, quadroId, alcance, pedido) ?? conferirRefs(alcance, pedido)
}
