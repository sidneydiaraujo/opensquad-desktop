import { frame, sticky, texto } from './desenho'
import type { BlocoModelo, Template } from './tipo'

const CORES = ['amarelo', 'verde', 'azul', 'laranja'] as const

const blocos: BlocoModelo[] = [
  sticky('pergunta', 'Como podemos… ?', 'giz', { x: 530, y: 0, l: 260, a: 140 }),
  frame('ideias', 'Ideias', 'cinza', { x: 0, y: 200, l: 860, a: 340 }),
  frame('grupos', 'Grupos', 'cinza', { x: 900, y: 200, l: 420, a: 340 }),
  texto('guia', "Selecione as ideias e peça 'Agrupar por tema'", 'p', { x: 930, y: 240, l: 360, a: 80, em: 'grupos' }),
]
for (let i = 0; i < 8; i++) {
  const x = 40 + (i % 4) * 200
  const y = 240 + Math.floor(i / 4) * 140
  const t = i === 0 ? 'Ideia: começar pelo caso mais simples' : 'Ideia'
  blocos.push(sticky(`ideia${i}`, t, CORES[i % 4]!, { x, y, l: 180, a: 120, em: 'ideias' }))
}

export const brainstorm: Template = {
  id: 'brainstorm',
  nome: 'Brainstorm',
  categoria: 'planejar',
  resumo: '8 ideias · 2 frames',
  perguntas: [
    'Agrupe estas ideias por tema e dê um nome a cada grupo.',
    'Complete com mais 10 ideias diferentes das que estão aqui.',
  ],
  blocos,
  ligacoes: [],
}
