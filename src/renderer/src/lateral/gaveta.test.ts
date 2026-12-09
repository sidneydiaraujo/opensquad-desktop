import { describe, expect, it } from 'vitest'
import {
  alternarEntre,
  criarGavetas,
  ehGaveta,
  GAVETA_PADRAO,
  GAVETAS,
  gavetaAoIniciar,
  gavetaAposCliqueNaLousa,
  gravarFixa,
  gravarGaveta,
  lerFixa,
  lerGaveta,
  marcaFixa,
} from './gaveta'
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
    g.abrir(null) // ja estava fechada (solta: o app abre sem gaveta)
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

  it('ao iniciar: fixa volta a gravada; solta abre sem gaveta nenhuma', () => {
    expect(gavetaAoIniciar(true, 'historico')).toBe('historico')
    expect(gavetaAoIniciar(true, null)).toBeNull()
    expect(gavetaAoIniciar(false, 'historico')).toBeNull()
    expect(gavetaAoIniciar(false, null)).toBeNull()
  })

  it('clique numa area vazia da lousa fecha a solta e nao mexe na fixa', () => {
    expect(gavetaAposCliqueNaLousa(false, 'arquivos')).toBeNull()
    expect(gavetaAposCliqueNaLousa(true, 'arquivos')).toBe('arquivos')
    expect(gavetaAposCliqueNaLousa(false, null)).toBeNull()
  })

  it('a fixa e gravada por PC, vale para a lateral e sobrevive a trocar de gaveta', () => {
    const a = memoria()
    expect(lerFixa(a)).toBe(false)
    gravarFixa(true, a)
    expect(lerFixa(a)).toBe(true)
    expect(lerFixa(null)).toBe(false)
    const g = criarGavetas(a)
    expect(g.fixa()).toBe(true)
    g.abrir('historico')
    g.abrir('quadros')
    expect(g.fixa()).toBe(true)
    // reabrir o app: a mesma gaveta
    expect(criarGavetas(a).atual()).toBe('quadros')
  })

  it('solta, o app reabre sem gaveta mesmo que ela estivesse aberta; o clique na lousa a fecha', () => {
    const a = memoria()
    const g = criarGavetas(a)
    g.abrir('historico')
    expect(criarGavetas(a).atual()).toBeNull()
    g.cliqueNaLousa()
    expect(g.atual()).toBeNull()
    g.abrir('arquivos')
    g.fixar(true)
    g.cliqueNaLousa()
    expect(g.atual()).toBe('arquivos')
    g.fixar(false)
    g.cliqueNaLousa()
    expect(g.atual()).toBeNull()
  })

  it('fixar so avisa quando muda, e o Ctrl+K ainda reabre a ultima', () => {
    const g = criarGavetas(memoria())
    const vistas: boolean[] = []
    g.aoMudarFixa((f) => vistas.push(f))
    g.fixar(false)
    g.fixar(true)
    g.fixar(true)
    g.fixar(false)
    expect(vistas).toEqual([true, false])
  })

  it('a marca do html so liga com a fixa e uma gaveta aberta', () => {
    expect(marcaFixa(true, 'quadros')).toBe('sim')
    expect(marcaFixa(true, null)).toBe('nao')
    expect(marcaFixa(false, 'quadros')).toBe('nao')
  })
})
