import { cartao, frame, sticky, texto } from './desenho'
import type { BlocoModelo, Template } from './tipo'

const em = 'historias'
const ATIVIDADES = ['Encontrar', 'Escolher', 'Concluir']
const VERSOES = [
  { nome: 'Versão 1', y: 150 },
  { nome: 'Versão 2', y: 360 },
]

const blocos: BlocoModelo[] = [frame(em, 'Mapa de histórias', 'cinza', { x: 0, y: 0, l: 820, a: 580 })]
ATIVIDADES.forEach((a, i) => blocos.push(cartao(`ativ${i}`, a, 'roxo', { x: 40 + i * 260, y: 40, l: 220, a: 80, em })))
VERSOES.forEach((v, j) => {
  blocos.push(texto(`versao${j}`, v.nome, 'm', { x: 40, y: v.y, l: 740, a: 40, em }))
  ATIVIDADES.forEach((_, i) =>
    blocos.push(sticky(`h${j}_${i}`, 'Como usuário, quero… para…', 'amarelo', { x: 40 + i * 260, y: v.y + 50, l: 220, a: 130, em })),
  )
})

export const historias: Template = {
  id: 'historias',
  nome: 'Mapa de histórias',
  categoria: 'planejar',
  resumo: '3 atividades · 2 versões · 6 histórias',
  perguntas: ['Escreva 3 histórias para cada atividade.', 'Recorte a menor Versão 1 que já entrega valor.'],
  blocos,
  ligacoes: [],
}
