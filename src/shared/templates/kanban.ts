import { cartao, frame } from './desenho'
import type { BlocoModelo, Template } from './tipo'

const COLUNAS = [
  { chave: 'afazer', titulo: 'A fazer', cor: 'amarelo' as const, cartoes: ['Escrever o critério de pronto da tarefa', 'Revisar o pedido com a IA', 'Separar a tarefa em passos pequenos'] },
  { chave: 'fazendo', titulo: 'Fazendo', cor: 'azul' as const, cartoes: ['Implementar a primeira fatia', 'Escrever os testes da regra'] },
  { chave: 'feito', titulo: 'Feito', cor: 'verde' as const, cartoes: ['Ler o código atual'] },
]

const blocos: BlocoModelo[] = [frame('tarefas', 'Tarefas', 'cinza', { x: 0, y: 0, l: 920, a: 460 })]
COLUNAS.forEach((c, i) => {
  const x = 40 + i * 290
  blocos.push(frame(c.chave, c.titulo, 'giz', { x, y: 60, l: 260, a: 360, em: 'tarefas' }))
  c.cartoes.forEach((t, j) =>
    blocos.push(cartao(`${c.chave}${j}`, t, c.cor, { x: x + 20, y: 80 + j * 110, l: 220, a: 90, em: c.chave })),
  )
})

export const kanban: Template = {
  id: 'kanban',
  nome: 'Kanban',
  categoria: 'planejar',
  resumo: '3 colunas · 6 cartões',
  perguntas: [
    "Execute o primeiro cartão de 'A fazer' e me diga quando terminar.",
    'Quebre estes cartões em passos de no máximo 1 hora.',
  ],
  blocos,
  ligacoes: [],
}
