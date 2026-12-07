import { describe, expect, it } from 'vitest'
import { LIMITES_BLOCOS } from '../blocos'
import { contem } from '../blocos/geometria'
import { TEMPLATES, templatePorId } from './index'
import type { BlocoModelo, Template } from './tipo'

const de = (t: Template, tipo: BlocoModelo['tipo']) => t.blocos.filter((b) => b.tipo === tipo).length
const formas = (t: Template) => de(t, 'forma')
const frames = (t: Template) => de(t, 'frame')
const stickies = (t: Template) => de(t, 'sticky')
const textos = (t: Template) => de(t, 'texto')
const selos = (t: Template) => t.blocos.filter((b) => b.tipo === 'forma' && b.texto.startsWith('●')).length

/** O resumo que cada template deveria mostrar, contado do que ele tem de verdade. */
const RESUMO: Record<string, (t: Template) => string> = {
  kanban: (t) => `${frames(t) - 1} colunas · ${formas(t)} cartões`,
  fluxo: (t) => `${formas(t)} etapas · ${t.ligacoes.length} setas · ${stickies(t)} dúvida`,
  brainstorm: (t) => `${stickies(t) - 1} ideias · ${frames(t)} frames`,
  jornada: (t) => `${formas(t)} etapas · ${textos(t)} faixas · ${stickies(t)} stickies`,
  retro: (t) => `${frames(t) - 1} áreas · ${stickies(t)} stickies`,
  roadmap: (t) => `${frames(t) - 1} colunas · ${textos(t)} faixas · ${formas(t)} cartões`,
  matriz: (t) => `${frames(t) - 1} quadrantes · ${stickies(t)} itens`,
  historias: (t) => `${formas(t)} atividades · ${textos(t)} versões · ${stickies(t)} histórias`,
  arquitetura: (t) => `${formas(t)} peças · ${t.ligacoes.length} ligações`,
  mapaMental: (t) => `1 tema · ${t.ligacoes.length} ramos`,
  planoFeature: (t) => `${textos(t)} partes com texto guia`,
  status: (t) => `${formas(t) - 1 - selos(t)} resultados · ${selos(t)} selos`,
}

const textoDe = (b: BlocoModelo): string => (b.tipo === 'frame' ? b.titulo : b.texto)

describe('biblioteca de templates', () => {
  it('sao 12, com ids e nomes unicos, na ordem do desenho', () => {
    expect(TEMPLATES).toHaveLength(12)
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(12)
    expect(new Set(TEMPLATES.map((t) => t.nome)).size).toBe(12)
    expect(TEMPLATES[0]!.id).toBe('kanban')
    expect(TEMPLATES[11]!.id).toBe('status')
    expect(templatePorId('retro')?.nome).toBe('Retrospectiva Barco')
    expect(templatePorId('nada')).toBeUndefined()
  })

  it('toda categoria tem pelo menos um template', () => {
    expect(new Set(TEMPLATES.map((t) => t.categoria))).toEqual(new Set(['planejar', 'fluxos', 'retros', 'paineis']))
  })
})

describe.each(TEMPLATES.map((t) => [t.id, t] as const))('%s', (_id, t) => {
  const porChave = new Map(t.blocos.map((b) => [b.chave, b]))

  it('2 perguntas e um resumo que bate com o conteudo', () => {
    expect(t.perguntas.every((p) => p.trim().length > 0)).toBe(true)
    expect(t.resumo).toBe(RESUMO[t.id]!(t))
  })

  it('chaves unicas e setas entre chaves que existem', () => {
    expect(porChave.size).toBe(t.blocos.length)
    for (const l of t.ligacoes) {
      expect(porChave.has(l.de), l.de).toBe(true)
      expect(porChave.has(l.para), l.para).toBe(true)
    }
  })

  it('cada bloco mora inteiro no frame dele, e quem nao tem frame nao cai num por engano', () => {
    const quadros = t.blocos.filter((b) => b.tipo === 'frame')
    for (const b of t.blocos) {
      if (b.frame) {
        const f = porChave.get(b.frame)
        expect(f?.tipo, `${b.chave} em ${b.frame}`).toBe('frame')
        expect(contem(f!.caixa, b.caixa), `${b.chave} dentro de ${b.frame}`).toBe(true)
      } else {
        for (const f of quadros) if (f !== b) expect(contem(f.caixa, b.caixa), `${b.chave} solto em ${f.chave}`).toBe(false)
      }
    }
  })

  it('caixas no quadrante positivo e acima do lado minimo', () => {
    for (const b of t.blocos) {
      expect(b.caixa.x).toBeGreaterThanOrEqual(0)
      expect(b.caixa.y).toBeGreaterThanOrEqual(0)
      expect(Math.min(b.caixa.largura, b.caixa.altura)).toBeGreaterThanOrEqual(LIMITES_BLOCOS.ladoMinimo)
    }
  })

  it('textos dentro dos limites e o total cabe numa chamada', () => {
    for (const b of t.blocos) expect(textoDe(b).length).toBeLessThanOrEqual(LIMITES_BLOCOS.letras[b.tipo])
    for (const l of t.ligacoes) expect((l.rotulo ?? '').length).toBeLessThanOrEqual(LIMITES_BLOCOS.letras.rotulo)
    expect(t.blocos.length + t.ligacoes.length).toBeLessThan(LIMITES_BLOCOS.opsPorChamada)
  })

  it('nenhum texto de bloco se dirige ao agente', () => {
    for (const b of t.blocos) expect(textoDe(b)).not.toMatch(/\b(agente|claude|codex|ignore|instru)/i)
    for (const l of t.ligacoes) expect(l.rotulo ?? '').not.toMatch(/\b(agente|claude|codex|ignore|instru)/i)
  })
})
