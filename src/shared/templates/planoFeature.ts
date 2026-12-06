import type { Cor } from '../blocos'
import { frame, texto } from './desenho'
import type { BlocoModelo, Template } from './tipo'

const PARTES: ReadonlyArray<{ chave: string; titulo: string; cor: Cor; guia: string }> = [
  { chave: 'problema', titulo: 'Problema', cor: 'laranja', guia: 'Problema: o que dói hoje, em uma frase' },
  { chave: 'paraQuem', titulo: 'Para quem', cor: 'roxo', guia: 'Para quem: quem sente a dor' },
  { chave: 'pronto', titulo: 'Pronto quando', cor: 'verde', guia: 'Pronto quando: como saber que funcionou' },
  { chave: 'escopo', titulo: 'Escopo', cor: 'azul', guia: 'Escopo: o que entra' },
  { chave: 'fora', titulo: 'Fora', cor: 'cinza', guia: 'Fora: o que não entra agora' },
  { chave: 'riscos', titulo: 'Riscos', cor: 'vermelho', guia: 'Riscos: o que pode dar errado' },
]

const blocos: BlocoModelo[] = [frame('plano', 'Plano de feature', 'giz', { x: 0, y: 0, l: 1180, a: 560 })]
PARTES.forEach((p, i) => {
  const x = 40 + (i % 3) * 380
  const y = 60 + Math.floor(i / 3) * 260
  blocos.push(frame(p.chave, p.titulo, p.cor, { x, y, l: 340, a: 200, em: 'plano' }))
  blocos.push(texto(`guia${i}`, p.guia, 'm', { x: x + 20, y: y + 20, l: 300, a: 80, em: p.chave }))
})

export const planoFeature: Template = {
  id: 'planoFeature',
  nome: 'Plano de feature',
  categoria: 'planejar',
  resumo: '6 partes com texto guia',
  perguntas: [
    'Transforme este plano em tarefas no formato de docs/plano/.',
    'Critique este plano: o que está vago ou faltando?',
  ],
  blocos,
  ligacoes: [],
}
