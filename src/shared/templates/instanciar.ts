// Template -> blocos de verdade (F5, T41.1). Puro: a tela manda o resultado ao main num `aplicar` so, que vira um
// passo de desfazer.
import { novoIdBloco, type Bloco, type Conector } from '../blocos'
import { conectorPadrao } from '../blocos/conector'
import type { Posicao } from '../model'
import type { BlocoModelo, Template } from './tipo'

/** Largura e altura do template (a caixa que cobre todos os blocos, a partir do canto 0,0). */
export function tamanhoDo(t: Template): { largura: number; altura: number } {
  let largura = 0
  let altura = 0
  for (const b of t.blocos) {
    largura = Math.max(largura, b.caixa.x + b.caixa.largura)
    altura = Math.max(altura, b.caixa.y + b.caixa.altura)
  }
  return { largura, altura }
}

const area = (b: BlocoModelo): number => b.caixa.largura * b.caixa.altura

/**
 * Blocos e ligacoes com ids novos, na posicao absoluta (canto do template em `canto`), origem template.
 * Frames ficam abaixo de tudo (o maior mais embaixo, para o menor aparecer dentro dele); o resto acima de tudo.
 */
export function instanciar(
  t: Template,
  canto: Posicao,
  zs: { menor: number; maior: number },
  novoId: () => string = novoIdBloco,
): { blocos: Bloco[]; conectores: Conector[] } {
  const origem = { de: 'template' as const, templateId: t.id }
  const ids = new Map<string, string>()
  const frames = t.blocos.filter((b) => b.tipo === 'frame').sort((a, b) => area(b) - area(a))
  const outros = t.blocos.filter((b) => b.tipo !== 'frame')
  const criar = (m: BlocoModelo, z: number): Bloco => {
    const { chave, frame: _frame, ...resto } = m
    const id = novoId()
    ids.set(chave, id)
    const caixa = { ...m.caixa, x: Math.round(canto.x + m.caixa.x), y: Math.round(canto.y + m.caixa.y) }
    return { ...resto, id, caixa, z, rev: 0, origem } as Bloco
  }
  const blocos = [
    ...frames.map((m, i) => criar(m, zs.menor - frames.length + i)),
    ...outros.map((m, i) => criar(m, zs.maior + 1 + i)),
  ]
  const conectores = t.ligacoes.map((l): Conector => {
    const c = conectorPadrao(novoId(), { tipo: 'bloco', id: ids.get(l.de)! }, { tipo: 'bloco', id: ids.get(l.para)! })
    return { ...c, ...(l.rotulo ? { rotulo: l.rotulo } : {}), estilo: l.estilo ?? c.estilo, origem }
  })
  return { blocos, conectores }
}
