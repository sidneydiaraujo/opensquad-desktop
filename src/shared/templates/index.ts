// A biblioteca de templates (F5), na ordem do docs/discovery/espaco-planejamento/04-experiencia.md 4.2.
import { arquitetura } from './arquitetura'
import { brainstorm } from './brainstorm'
import { fluxo } from './fluxo'
import { historias } from './historias'
import { jornada } from './jornada'
import { kanban } from './kanban'
import { mapaMental } from './mapaMental'
import { matriz } from './matriz'
import { planoFeature } from './planoFeature'
import { retro } from './retro'
import { roadmap } from './roadmap'
import { status } from './status'
import type { Template } from './tipo'

export const TEMPLATES: readonly Template[] = [
  kanban,
  fluxo,
  brainstorm,
  jornada,
  retro,
  roadmap,
  matriz,
  historias,
  arquitetura,
  mapaMental,
  planoFeature,
  status,
]

export function templatePorId(id: string): Template | undefined {
  return TEMPLATES.find((t) => t.id === id)
}
