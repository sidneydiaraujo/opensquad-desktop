import type { Cor } from '../blocos'
import { frame, sticky } from './desenho'
import type { BlocoModelo, Template } from './tipo'

const AREAS: ReadonlyArray<{ chave: string; titulo: string; cor: Cor; x: number; y: number; stickies: [string, string] }> = [
  { chave: 'vento', titulo: 'Vento (o que nos empurrou)', cor: 'verde', x: 40, y: 60, stickies: ['Testes rodando rápido', 'Pedido claro desde o começo'] },
  { chave: 'ilha', titulo: 'Ilha (aonde queremos chegar)', cor: 'azul', x: 560, y: 60, stickies: ['Versão estável no fim do mês', 'Menos retrabalho'] },
  { chave: 'ancora', titulo: 'Âncora (o que nos segurou)', cor: 'laranja', x: 40, y: 320, stickies: ['Tarefas grandes demais', 'Esperar revisão'] },
  { chave: 'rochas', titulo: 'Rochas (riscos à frente)', cor: 'amarelo', x: 560, y: 320, stickies: ['Dependência sem teste', 'Prazo apertado'] },
]

const blocos: BlocoModelo[] = [frame('retro', 'Retrospectiva', 'cinza', { x: 0, y: 0, l: 1080, a: 580 })]
for (const a of AREAS) {
  blocos.push(frame(a.chave, a.titulo, a.cor, { x: a.x, y: a.y, l: 480, a: 220, em: 'retro' }))
  a.stickies.forEach((t, i) =>
    blocos.push(sticky(`${a.chave}${i}`, t, a.cor, { x: a.x + 30 + i * 220, y: a.y + 40, l: 200, a: 140, em: a.chave })),
  )
}

export const retro: Template = {
  id: 'retro',
  nome: 'Retrospectiva Barco',
  categoria: 'retros',
  resumo: '4 áreas · 8 stickies',
  perguntas: [
    'Transforme cada âncora em uma tarefa concreta.',
    'Leia o diário do mês e preencha o vento e a âncora.',
  ],
  blocos,
  ligacoes: [],
}
