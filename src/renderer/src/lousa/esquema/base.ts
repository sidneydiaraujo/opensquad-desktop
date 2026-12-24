// O que toda acao do esquema usa (Fatia 53): o documento, quem esta escolhido e o jeito de mandar ao main.
import type { ReactFlowInstance } from '@xyflow/react'
import type { Dispatch, RefObject, SetStateAction } from 'react'
import type { Bloco, Caixa, DocumentoBlocos } from '../../../../shared/blocos'
import type { Enviar } from '../blocos/useDesfazer'
import { caixaDoNo, type NoLousa } from '../nos'

export interface Base {
  docRef: RefObject<DocumentoBlocos>
  nosRef: RefObject<NoLousa[]>
  setNos: Dispatch<SetStateAction<NoLousa[]>>
  instancia: RefObject<ReactFlowInstance<NoLousa> | null>
  area: RefObject<HTMLElement | null>
  enviar: Enviar
  avisar(texto: string): void
  /** Estes ids ficam escolhidos quando chegarem do main. */
  escolherAoChegar(ids: string[]): void
}

export function escolhidosDe({ nosRef, docRef }: Pick<Base, 'nosRef' | 'docRef'>): Bloco[] {
  const ids = new Set(nosRef.current.filter((n) => n.selected && n.type === 'bloco').map((n) => n.id))
  return docRef.current.blocos.filter((b) => ids.has(b.id))
}

/** Terminais e sites: nenhum bloco nasce atras deles. */
export const quadrosDe = ({ nosRef }: Pick<Base, 'nosRef'>): Caixa[] => nosRef.current.filter((n) => n.type !== 'bloco').map(caixaDoNo)

export function escolher({ setNos }: Pick<Base, 'setNos'>, ids: Iterable<string>): void {
  const quer = new Set(ids)
  setNos((ns) => ns.map((n) => (!!n.selected === quer.has(n.id) ? n : { ...n, selected: quer.has(n.id) })))
}

const semMovimento = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Leva a vista ate a caixa. `soSeSumiu`: nao mexe se ela ja esta inteira na tela. */
export function mostrar(b: Pick<Base, 'instancia' | 'area'>, c: Caixa, { maximo, folga = 90, soSeSumiu = false }: { maximo?: number; folga?: number; soSeSumiu?: boolean } = {}): void {
  const [i, r] = [b.instancia.current, b.area.current?.getBoundingClientRect()]
  if (!i || !r) return
  const v = i.getViewport()
  const [x0, y0] = [c.x * v.zoom + v.x, c.y * v.zoom + v.y]
  // a barra vertical e o topo cobrem a beirada da lousa
  if (soSeSumiu && x0 > 70 && y0 > 64 && x0 + c.largura * v.zoom < r.width - 8 && y0 + c.altura * v.zoom < r.height - 8) return
  const cabe = Math.min((r.width - 90) / (c.largura + folga), (r.height - 80) / (c.altura + folga))
  const zoom = Math.max(0.2, Math.min(cabe, maximo ?? v.zoom))
  void i.setCenter(c.x + c.largura / 2 - 35 / zoom, c.y + c.altura / 2 - 25 / zoom, { zoom, duration: semMovimento() ? 0 : 350 })
}

const MUITOS_PARA_DESLIZAR = 150
/** Os blocos deslizam ate o lugar novo em vez de pular (so CSS; ver esquema.css). */
export function deslizar({ area }: Pick<Base, 'area'>, quantos: number): void {
  const el = area.current
  if (!el || quantos > MUITOS_PARA_DESLIZAR || semMovimento()) return
  el.dataset.deslizando = 'sim'
  window.setTimeout(() => delete el.dataset.deslizando, 480)
}
