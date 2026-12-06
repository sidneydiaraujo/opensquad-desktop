import { cartao, elipse, frame, seta } from './desenho'
import type { Template } from './tipo'

const em = 'fronteira'

export const arquitetura: Template = {
  id: 'arquitetura',
  nome: 'Arquitetura simples',
  categoria: 'fluxos',
  resumo: '4 peças · 3 ligações',
  perguntas: [
    'Confira este desenho com o código do repo e aponte o que está diferente.',
    'Liste os riscos de cada ligação.',
  ],
  blocos: [
    frame(em, 'Fronteira do sistema', 'cinza', { x: 0, y: 0, l: 840, a: 200 }),
    cartao('tela', 'Tela (front)', 'azul', { x: 40, y: 50, l: 200, a: 100, em }),
    cartao('servidor', 'Servidor (API)', 'roxo', { x: 320, y: 50, l: 200, a: 100, em }),
    elipse('banco', 'Banco de dados', 'verde', { x: 600, y: 50, l: 200, a: 100, em }),
    cartao('externo', 'Serviço externo', 'laranja', { x: 320, y: 280, l: 200, a: 100 }),
  ],
  ligacoes: [seta('tela', 'servidor', 'HTTP'), seta('servidor', 'banco', 'SQL'), seta('servidor', 'externo', 'webhook')],
}
