import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { chaveDoKanban, Rastreador, type DiscoRastreador } from './rastreador'

const MD = 'C:\\p\\app\\KANBAN.md'
const PASTA = 'C:\\dados\\kanban-vivo'
const SECOES = '## 📋 Pendente\n## 🛠️ Executando\n## ✅ Concluído\n'
/** O kanban com um card em Pendente. */
const pend = (card: string): string => `## 📋 Pendente\n${card}\n## 🛠️ Executando\n## ✅ Concluído\n`

/** Disco em memoria; `mexer` simula o relogio do watchFile avisando que o arquivo mudou. */
function discoFalso(inicial: Record<string, string> = {}) {
  const arquivos: Record<string, string> = { ...inicial }
  const olhando = new Map<string, () => void>()
  const parados: string[] = []
  let falhaAoGravar = false
  const disco: DiscoRastreador = {
    ler: (c) => arquivos[c] ?? null,
    gravar: (c, t) => {
      if (falhaAoGravar) throw new Error('disco cheio')
      arquivos[c] = t
    },
    olhar: (c, cb) => {
      olhando.set(c, cb)
      return () => {
        parados.push(c)
        olhando.delete(c)
      }
    },
  }
  return {
    disco,
    arquivos,
    olhando,
    parados,
    quebrarGravacao: () => (falhaAoGravar = true),
    mexer: (texto: string) => {
      arquivos[MD] = texto
      olhando.get(MD)?.()
    },
  }
}

function montar(inicial: Record<string, string> = {}) {
  const d = discoFalso(inicial)
  const avisos: string[] = []
  let relogio = 1000
  const r = new Rastreador(PASTA, (c) => avisos.push(c), d.disco, () => (relogio += 1000))
  return { ...d, avisos, r }
}

describe('chaveDoKanban', () => {
  it('16 letras e numeros, igual para o mesmo caminho em outra caixa ou barra', () => {
    const c = chaveDoKanban(MD)
    expect(c).toMatch(/^[0-9a-f]{16}$/)
    expect(chaveDoKanban('c:/P/app/kanban.md')).toBe(c)
    expect(chaveDoKanban('C:\\p\\outro\\KANBAN.md')).not.toBe(c)
  })
})

describe('Rastreador', () => {
  it('ler devolve os cards e grava o historico em <pasta>\\<chave>.json', () => {
    const t = montar({ [MD]: pend('- **Dev** · login · skill: qa-engineer · 10:00') })
    const p = t.r.ler(MD)
    expect(p.chave).toBe(chaveDoKanban(MD))
    expect(p.ativos).toHaveLength(1)
    expect(p.ativos[0]).toMatchObject({ num: 1, nome: 'Dev', tarefa: 'login', skill: 'qa-engineer', etapa: 0 })
    expect(p.concluidos).toEqual([])
    expect(Object.keys(t.arquivos)).toContain(join(PASTA, `${p.chave}.json`))
    // nada gravado fora da pasta de dados (o md so e lido)
    expect(Object.keys(t.arquivos).filter((c) => !c.startsWith(PASTA))).toEqual([MD])
  })

  it('seguir e idempotente: um relogio so por arquivo', () => {
    const t = montar({ [MD]: SECOES })
    t.r.seguir(MD)
    t.r.seguir('c:/p/app/kanban.md')
    t.r.ler(MD)
    expect(t.olhando.size).toBe(1)
  })

  it('o arquivo mudou: relê, atualiza e avisa a tela com a chave', () => {
    const t = montar({ [MD]: pend('- **Dev** · login · 10:00') })
    t.r.seguir(MD)
    t.mexer('## 📋 Pendente\n## 🛠️ Executando\n- **Dev** · login · 10:05\n## ✅ Concluído\n')
    expect(t.avisos).toEqual([chaveDoKanban(MD)])
    const p = t.r.ler(MD)
    expect(p.ativos[0]).toMatchObject({ etapa: 2 })
    expect(p.ativos[0]?.etapas.map((e) => e.etapa)).toEqual([0, 2])
  })

  it('mudanca que nao altera o historico (so a hora) nao avisa', () => {
    const t = montar({ [MD]: pend('- **Dev** · login · 10:00') })
    t.r.seguir(MD)
    t.mexer(pend('- **Dev** · login · 10:30'))
    expect(t.avisos).toEqual([])
  })

  it('o primeiro ler nao avisa (a tela ja recebe o painel na resposta)', () => {
    const t = montar({ [MD]: pend('- **Dev** · login') })
    t.r.ler(MD)
    expect(t.avisos).toEqual([])
  })

  it('o que o app lembrou volta depois de reiniciar (le o json gravado)', () => {
    const t = montar({ [MD]: pend('- **Dev** · login') })
    t.r.ler(MD)
    t.mexer('## 🛠️ Executando\n- **Dev** · login\n')
    t.r.parar()
    // outro "app": mesma pasta de dados, o arquivo andou enquanto estava fechado
    const novo = new Rastreador(PASTA, () => undefined, t.disco, () => 9_000_000)
    t.arquivos[MD] = '## ✅ Concluído\n- **Dev** · login\n'
    const p = novo.ler(MD)
    expect(p.concluidos).toHaveLength(1)
    expect(p.concluidos[0]).toMatchObject({ num: 1, nasceu: 2000, fim: 9_000_000 })
    expect(p.concluidos[0]?.etapas.map((e) => e.etapa)).toEqual([0, 2, 6])
  })

  it('historico gravado estragado: comeca de novo', () => {
    const t = montar({ [MD]: pend('- **Dev** · login'), [join(PASTA, `${chaveDoKanban(MD)}.json`)]: '{lixo' })
    expect(t.r.ler(MD).ativos[0]).toMatchObject({ num: 1 })
  })

  it('arquivo que sumiu: segue com o que lembrava, sem erro', () => {
    const t = montar({ [MD]: pend('- **Dev** · login') })
    t.r.ler(MD)
    delete t.arquivos[MD]
    expect(t.r.ler(MD).ativos).toHaveLength(1)
  })

  it('arquivo que nunca existiu: painel vazio', () => {
    const t = montar()
    expect(t.r.ler(MD)).toEqual({ chave: chaveDoKanban(MD), ativos: [], concluidos: [] })
  })

  it('falha ao gravar: segue na memoria e ainda avisa', () => {
    const t = montar({ [MD]: SECOES })
    t.r.seguir(MD)
    t.quebrarGravacao()
    t.mexer(pend('- **Dev** · login'))
    expect(t.avisos).toHaveLength(1)
    expect(t.r.ler(MD).ativos).toHaveLength(1)
  })

  it('parar solta todos os relogios', () => {
    const t = montar({ [MD]: SECOES, 'C:\\q\\KANBAN.md': SECOES })
    t.r.seguir(MD)
    t.r.seguir('C:\\q\\KANBAN.md')
    t.r.parar()
    expect(t.parados.sort()).toEqual([MD, 'C:\\q\\KANBAN.md'].sort())
  })
})
