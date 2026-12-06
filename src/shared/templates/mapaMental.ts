import type { Cor } from '../blocos'
import { cartao, elipse, seta } from './desenho'
import type { Template } from './tipo'

const RAMOS: ReadonlyArray<{ texto: string; cor: Cor; x: number; y: number }> = [
  { texto: 'Quem usa', cor: 'amarelo', x: 180, y: 40 },
  { texto: 'Problema', cor: 'azul', x: 640, y: 40 },
  { texto: 'Ideias', cor: 'laranja', x: 40, y: 250 },
  { texto: 'Riscos', cor: 'roxo', x: 780, y: 250 },
  { texto: 'Perguntas', cor: 'rosa', x: 180, y: 460 },
  { texto: 'Próximo passo', cor: 'cinza', x: 640, y: 460 },
]

export const mapaMental: Template = {
  id: 'mapaMental',
  nome: 'Mapa mental',
  categoria: 'fluxos',
  resumo: '1 tema · 6 ramos',
  perguntas: ['Expanda o ramo selecionado em 5 sub-ramos.', 'Resuma este mapa em um parágrafo.'],
  blocos: [
    elipse('tema', 'Tema', 'verde', { x: 380, y: 230, l: 220, a: 120 }),
    ...RAMOS.map((r, i) => cartao(`ramo${i}`, r.texto, r.cor, { x: r.x, y: r.y, l: 200, a: 80 })),
  ],
  ligacoes: RAMOS.map((_, i) => seta('tema', `ramo${i}`, undefined, 'curvo')),
}
