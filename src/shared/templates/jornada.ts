import type { Cor } from '../blocos'
import { cartao, frame, sticky, texto } from './desenho'
import type { BlocoModelo, Template } from './tipo'

const em = 'jornada'
const ETAPAS = ['Descobrir', 'Avaliar', 'Começar', 'Usar', 'Voltar']
const FAIXAS: ReadonlyArray<{ nome: string; cor: Cor; textos: string[] }> = [
  { nome: 'O que faz', cor: 'azul', textos: ['Procura no Google', 'Compara opções', 'Cria a conta', 'Usa no dia a dia', 'Volta quando precisa'] },
  { nome: 'O que sente', cor: 'amarelo', textos: ['Curioso', 'Desconfiado', 'Animado', 'Confiante', 'Satisfeito'] },
  { nome: 'Dores', cor: 'laranja', textos: ['Não acha o preço', 'Muita informação', 'Cadastro longo', 'Não sabe o próximo passo', 'Esquece de voltar'] },
  { nome: 'Oportunidades', cor: 'verde', textos: ['Ideia', 'Ideia', 'Ideia', 'Ideia', 'Ideia'] },
]

const blocos: BlocoModelo[] = [frame(em, 'Jornada', 'cinza', { x: 0, y: 0, l: 1240, a: 760 })]
ETAPAS.forEach((e, i) => blocos.push(cartao(`etapa${i}`, e, 'roxo', { x: 220 + i * 200, y: 40, l: 180, a: 70, em })))
FAIXAS.forEach((f, j) => {
  const y = 140 + j * 150
  blocos.push(texto(`faixa${j}`, f.nome, 'm', { x: 40, y: y + 35, l: 160, a: 60, em }))
  f.textos.forEach((t, i) => blocos.push(sticky(`s${j}_${i}`, t, f.cor, { x: 220 + i * 200, y, l: 180, a: 130, em })))
})

export const jornada: Template = {
  id: 'jornada',
  nome: 'Mapa de jornada',
  categoria: 'fluxos',
  resumo: '5 etapas · 4 faixas · 20 stickies',
  perguntas: [
    'Pesquise dores reais de quem passa por estas etapas e cite as fontes.',
    'Proponha uma oportunidade para cada dor.',
  ],
  blocos,
  ligacoes: [],
}
