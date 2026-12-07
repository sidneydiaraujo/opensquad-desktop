import { cartao, frame, texto } from './desenho'
import type { BlocoModelo, Template } from './tipo'

const COLUNAS = ['Agora', 'Próximo', 'Depois', 'Talvez']
/** Cartao de cada faixa por coluna (null = vazio), como no desenho do 04-experiencia.md 4.2. */
const PRODUTO = ['Primeira versão do recurso', 'Ajustes pelo uso', 'Segundo recurso pedido', null]
const TECNICO = ['Medir desempenho', 'Pagar dívida de testes', null, 'Trocar a biblioteca de gráficos']

const blocos: BlocoModelo[] = [
  frame('roadmap', 'Roadmap', 'cinza', { x: 0, y: 0, l: 1260, a: 420 }),
  texto('produto', 'Produto', 'm', { x: 40, y: 130, l: 140, a: 60, em: 'roadmap' }),
  texto('tecnico', 'Técnico', 'm', { x: 40, y: 270, l: 140, a: 60, em: 'roadmap' }),
]
COLUNAS.forEach((nome, i) => {
  const x = 200 + i * 260
  const em = `col${i}`
  blocos.push(frame(em, nome, 'giz', { x, y: 60, l: 240, a: 320, em: 'roadmap' }))
  const p = PRODUTO[i]
  const t = TECNICO[i]
  if (p) blocos.push(cartao(`p${i}`, p, 'azul', { x: x + 20, y: 110, l: 200, a: 100, em }))
  if (t) blocos.push(cartao(`t${i}`, t, 'roxo', { x: x + 20, y: 250, l: 200, a: 100, em }))
})

export const roadmap: Template = {
  id: 'roadmap',
  nome: 'Roadmap',
  categoria: 'planejar',
  resumo: '4 colunas · 2 faixas · 6 cartões',
  perguntas: [
    'Estime cada cartão em dias e aponte dependências.',
    "O que do 'Agora' já está no código? Confira o repo.",
  ],
  blocos,
  ligacoes: [],
}
