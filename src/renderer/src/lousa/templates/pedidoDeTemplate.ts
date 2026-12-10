// Pedido de "insira este template" (F14b): o convite da lousa vazia escolhe um cartao e quem sabe o lugar na
// vista (useTemplates) faz a insercao de sempre. Mesmo molde do `pedirTemplates` de ../foco.ts, que abre o painel.
import type { Template } from '../../../../shared/templates/tipo'

const ouvintes = new Set<(template: Template) => void>()

export function pedirTemplate(template: Template): void {
  for (const ouvinte of ouvintes) ouvinte(template)
}

export function aoPedirTemplate(cb: (template: Template) => void): () => void {
  ouvintes.add(cb)
  return () => ouvintes.delete(cb)
}
