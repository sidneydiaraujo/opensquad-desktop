import { cartao, elipse, frame, losango, seta, sticky } from './desenho'
import type { Template } from './tipo'

const em = 'mapeamento'

export const fluxo: Template = {
  id: 'fluxo',
  nome: 'Fluxo (Mapeamento)',
  categoria: 'fluxos',
  resumo: '6 etapas · 6 setas · 1 dúvida',
  perguntas: [
    'Aponte as etapas sem saída ou sem dono neste fluxo.',
    'Transforme este fluxo em tarefas para o código do repo.',
  ],
  blocos: [
    frame(em, 'Mapeamento', 'cinza', { x: 0, y: 0, l: 1200, a: 420 }),
    elipse('inicio', 'O usuário chega', 'verde', { x: 40, y: 80, l: 160, a: 90, em }),
    cartao('etapa1', 'Entende o problema', 'azul', { x: 260, y: 80, l: 180, a: 90, em }),
    cartao('etapa2', 'Tenta resolver sozinho', 'roxo', { x: 500, y: 80, l: 180, a: 90, em }),
    losango('decisao', 'Deu certo?', 'laranja', { x: 740, y: 65, l: 180, a: 120, em }),
    elipse('fim', 'Resolvido', 'verde', { x: 1000, y: 80, l: 160, a: 90, em }),
    cartao('etapa3', 'Pede ajuda', 'azul', { x: 740, y: 270, l: 180, a: 90, em }),
    sticky('duvida', 'Dúvida: onde ele desiste?', 'amarelo', { x: 480, y: 240, l: 180, a: 140, em }),
  ],
  ligacoes: [
    seta('inicio', 'etapa1'),
    seta('etapa1', 'etapa2'),
    seta('etapa2', 'decisao'),
    seta('decisao', 'fim', 'sim'),
    seta('decisao', 'etapa3', 'não'),
    seta('etapa3', 'fim'),
  ],
}
