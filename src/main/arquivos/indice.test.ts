import { describe, expect, it } from 'vitest'
import { FRESCO_MS, IndiceArquivos, TETO_DO_INDICE, VALIDADE_DO_INDICE_MS } from './indice'

function montar(mapa: Record<string, string[]>) {
  const relogio = { agora: 0 }
  let leituras = 0
  const indice = new IndiceArquivos(
    async (caminho) => {
      leituras++
      const filhos = mapa[caminho]
      if (!filhos) throw new Error('nao existe')
      // 'x/' = pasta; 'x>' = atalho para pasta
      return filhos.map((n) => ({ nome: n.replace(/[/>]$/, ''), pasta: /[/>]$/.test(n), atalho: n.endsWith('>') }))
    },
    () => relogio.agora,
  )
  return { indice, relogio, leituras: () => leituras }
}

describe('IndiceArquivos', () => {
  it('perguntas ao mesmo tempo fazem uma varredura so, e a seguinte usa a guardada', async () => {
    const { indice, leituras } = montar({ R: ['docs/', 'a.md'], 'R/docs': ['b.md'] })
    const [um, dois] = await Promise.all([indice.obter('R'), indice.obter('R')])
    expect(um).toEqual(['a.md', 'docs/b.md'])
    expect(dois).toEqual(um)
    await indice.terminamCom('R', 'b.md')
    expect(leituras()).toBe(2)
  })

  it('nao segue atalho de pasta (podia dar voltas) nem .git', async () => {
    const { indice } = montar({ R: ['atalho>', '.git/', 'a.md'], 'R/atalho': ['x.md'], 'R/.git': ['HEAD'] })
    expect(await indice.obter('R')).toEqual(['a.md'])
  })

  it('termina com o pedaco inteiro do caminho, sem ligar para maiusculas', async () => {
    const { indice } = montar({ R: ['main/', 'domain/'], 'R/main': ['X.ts'], 'R/domain': ['x.ts'] })
    expect(await indice.terminamCom('R', 'main/x.ts')).toEqual(['main/X.ts'])
    expect(await indice.terminamCom('R', 'x.ts')).toEqual(['main/X.ts', 'domain/x.ts'])
  })

  it('nome novo refaz a lista antes de desistir, mas so se ela ja tem um tempinho', async () => {
    const mapa = { R: ['a.md'] }
    const { indice, relogio } = montar(mapa)
    await indice.obter('R')
    mapa.R = ['a.md', 'novo.md']
    expect(await indice.terminamCom('R', 'novo.md')).toEqual([])
    relogio.agora = FRESCO_MS + 1
    expect(await indice.terminamCom('R', 'novo.md')).toEqual(['novo.md'])
  })

  it('lista velha responde na hora e se refaz por tras', async () => {
    const mapa = { R: ['a.md'] }
    const { indice, relogio } = montar(mapa)
    await indice.obter('R')
    mapa.R = ['b.md']
    relogio.agora = VALIDADE_DO_INDICE_MS + 1
    expect(await indice.obter('R')).toEqual(['a.md'])
    await new Promise((r) => setTimeout(r, 0))
    expect(await indice.obter('R')).toEqual(['b.md'])
  })

  it('lista feita com teto pequeno (Ctrl+K com muitas pastas) nao serve para quem precisa de tudo', async () => {
    const { indice } = montar({ R: ['a.md', 'b.md', 'c.md'] })
    expect(await indice.obter('R', 2)).toEqual(['a.md', 'b.md'])
    expect(await indice.obter('R', TETO_DO_INDICE)).toEqual(['a.md', 'b.md', 'c.md'])
  })
})
