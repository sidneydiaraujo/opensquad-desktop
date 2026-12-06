import type { Cor } from '../blocos'
import { cartao, frame, texto } from './desenho'
import type { BlocoModelo, Template } from './tipo'

const em = 'status'
/** Selo sempre com o texto, nunca so a cor (acessibilidade). */
const SELOS: ReadonlyArray<{ texto: string; cor: Cor }> = [
  { texto: '● No prazo', cor: 'verde' },
  { texto: '● Atenção', cor: 'amarelo' },
  { texto: '● Atrasado', cor: 'vermelho' },
]

const blocos: BlocoModelo[] = [
  frame(em, 'Status do projeto', 'cinza', { x: 0, y: 0, l: 1060, a: 470 }),
  cartao('objetivo', 'Objetivo: o que queremos até o fim do mês', 'giz', { x: 40, y: 40, l: 980, a: 90, em }),
]
SELOS.forEach((s, i) => {
  const x = 40 + i * 330
  blocos.push(cartao(`resultado${i}`, `Resultado ${i + 1} · 0%`, 'cinza', { x, y: 170, l: 320, a: 110, em }))
  blocos.push(cartao(`selo${i}`, s.texto, s.cor, { x, y: 295, l: 160, a: 44, em }))
})
blocos.push(texto('decisoes', 'Próximas decisões', 'g', { x: 40, y: 370, l: 980, a: 60, em }))

export const status: Template = {
  id: 'status',
  nome: 'Painel de status',
  categoria: 'paineis',
  resumo: '3 resultados · 3 selos',
  perguntas: ['Atualize o status lendo o ESTADO.md e os testes do repo.', 'O que está em risco esta semana?'],
  blocos,
  ligacoes: [],
}
