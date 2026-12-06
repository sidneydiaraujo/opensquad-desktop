import type { Cor } from '../blocos'
import { frame, sticky, texto } from './desenho'
import type { BlocoModelo, Template } from './tipo'

const QUADRANTES: ReadonlyArray<{ chave: string; titulo: string; cor: Cor; x: number; y: number }> = [
  { chave: 'facaJa', titulo: 'Faça já · pouco esforço, muito impacto', cor: 'verde', x: 80, y: 80 },
  { chave: 'planeje', titulo: 'Planeje · muito esforço, muito impacto', cor: 'azul', x: 500, y: 80 },
  { chave: 'seSobrar', titulo: 'Se sobrar · pouco esforço, pouco impacto', cor: 'amarelo', x: 80, y: 380 },
  { chave: 'evite', titulo: 'Evite · muito esforço, pouco impacto', cor: 'laranja', x: 500, y: 380 },
]

const blocos: BlocoModelo[] = [
  frame('matriz', 'Priorizar', 'cinza', { x: 0, y: 0, l: 940, a: 700 }),
  texto('impacto', '↑ Mais impacto', 'p', { x: 80, y: 10, l: 240, a: 36, em: 'matriz' }),
  texto('esforco', 'Mais esforço →', 'p', { x: 660, y: 650, l: 240, a: 36, em: 'matriz' }),
  ...QUADRANTES.map((q) => frame(q.chave, q.titulo, q.cor, { x: q.x, y: q.y, l: 400, a: 260, em: 'matriz' })),
]
// soltos fora da matriz, para o usuario arrastar cada um para o quadrante dele
for (let i = 0; i < 6; i++) {
  blocos.push(sticky(`item${i + 1}`, `Item ${i + 1}`, 'giz', { x: 980 + (i % 2) * 200, y: 80 + Math.floor(i / 2) * 160, l: 180, a: 120 }))
}

export const matriz: Template = {
  id: 'matriz',
  nome: 'Matriz esforço x impacto',
  categoria: 'planejar',
  resumo: '4 quadrantes · 6 itens',
  perguntas: [
    'Ordene o backlog pela posição dos stickies.',
    'Sugira o quadrante de cada item e explique em uma linha.',
  ],
  blocos,
  ligacoes: [],
}
