import { describe, expect, it } from 'vitest'
import { alternarEntre, criarGavetas, ehGaveta, GAVETA_PADRAO, GAVETAS, gravarGaveta, lerGaveta } from './gaveta'
import { gravarRecolhida } from './recolher'

function memoria(): Pick<Storage, 'getItem' | 'setItem'> {
  const m = new Map<string, string>()
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) }
}

describe('gaveta da lateral (F8a)', () => {
  it('sao tres, na ordem da barra, e so elas valem como nome', () => {
    expect(GAVETAS).toEqual(['quadros', 'historico', 'arquivos'])
    expect(ehGaveta('historico')).toBe(true)
    expect(ehGaveta('pastas')).toBe(false)
    expect(ehGaveta(null)).toBe(false)
  })

  it('sem nada gravado abre a padrao; lembra a escolha, inclusive "fechada"', () => {
    const a = memoria()
    expect(lerGaveta(a)).toBe(GAVETA_PADRAO)
    gravarGaveta('historico', a)
    expect(lerGaveta(a)).toBe('historico')
    gravarGaveta(null, a)
    expect(lerGaveta(a)).toBeNull()
  })

  it('a preferencia antiga "recolhida" vale como fechada, e a nova mantem a antiga em dia', () => {
    const a = memoria()
    gravarRecolhida(true, a)
    expect(lerGaveta(a)).toBeNull()
    gravarGaveta('arquivos', a)
    expect(a.getItem('lousa.lateralRecolhida')).toBe('0')
    gravarGaveta(null, a)
    expect(a.getItem('lousa.lateralRecolhida')).toBe('1')
  })

  it('valor gravado estranho ou armazenamento quebrado volta ao padrao e nao quebra', () => {
    const lixo = memoria()
    lixo.setItem('lousa.gaveta', 'pastas')
    expect(lerGaveta(lixo)).toBe(GAVETA_PADRAO)
    const quebrado = {
      getItem: () => {
        throw new Error('bloqueado')
      },
      setItem: () => {
        throw new Error('bloqueado')
      },
    }
    expect(lerGaveta(quebrado)).toBe(GAVETA_PADRAO)
    expect(lerGaveta(null)).toBe(GAVETA_PADRAO)
    expect(() => gravarGaveta('quadros', quebrado)).not.toThrow()
  })

  it('clicar na gaveta aberta fecha; clicar em outra troca', () => {
    expect(alternarEntre('arquivos', 'arquivos')).toBeNull()
    expect(alternarEntre('arquivos', 'historico')).toBe('historico')
    expect(alternarEntre(null, 'quadros')).toBe('quadros')
  })

  it('abrir, alternar e o Ctrl+K avisam quem escuta so quando algo muda', () => {
    const a = memoria()
    const g = criarGavetas(a)
    const vistas: (string | null)[] = []
    const parar = g.aoMudar((x) => vistas.push(x))
    g.abrir('arquivos') // ja estava
    g.alternar('historico')
    g.alternar('historico')
    g.recolherOuMostrar() // fechada: reabre a ultima (o historico)
    g.recolherOuMostrar()
    parar()
    g.abrir('quadros')
    expect(vistas).toEqual(['historico', null, 'historico', null])
    expect(g.atual()).toBe('quadros')
    expect(lerGaveta(a)).toBe('quadros')
  })

  it('o Ctrl+K reabre a ultima gaveta mesmo comecando fechada, sem escolha anterior', () => {
    const a = memoria()
    gravarRecolhida(true, a)
    const g = criarGavetas(a)
    expect(g.atual()).toBeNull()
    g.recolherOuMostrar()
    expect(g.atual()).toBe(GAVETA_PADRAO)
  })
})
