import { describe, expect, it } from 'vitest'
import type { QuadroSite } from '../../../../shared/model'
import { juntarComAtuais } from '../juntarNos'
import { nosDeSites, type AcoesSite } from './nosDeSites'

const acoes: AcoesSite = { remover: () => undefined, dormir: () => undefined, acordar: () => undefined, recarregar: () => undefined }
const site = (id: string, x: number): QuadroSite => ({ id, qual: 'gemini', conta: 'pessoal', caixa: { x, y: 40, largura: 720, altura: 520 } })

describe('nosDeSites', () => {
  it('sem lista (estado antigo) nao ha no nenhum', () => {
    expect(nosDeSites(undefined, acoes)).toEqual([])
  })
  it('cada site vira um no do tipo "site", no lugar e com o tamanho salvos, arrastavel pelo cabecalho', () => {
    const [no] = nosDeSites([site('s1', 100)], acoes)
    expect(no).toMatchObject({
      id: 's1',
      type: 'site',
      position: { x: 100, y: 40 },
      style: { width: 720, height: 520 },
      dragHandle: '.cabecalho-quadro',
    })
    expect(no?.data.site.qual).toBe('gemini')
  })
  it('recarregar a lista com o mesmo site mantem o no (mesmo objeto) e, se mudou, mantem a posicao ajustada', () => {
    const s = site('s1', 100)
    const [antigo] = nosDeSites([s], acoes)
    if (!antigo) throw new Error('sem no')
    const movido = { ...antigo, position: { x: 500, y: 300 } }
    expect(juntarComAtuais(nosDeSites([s], acoes), [movido])[0]).toBe(movido)
    const [dormindo] = juntarComAtuais(nosDeSites([{ ...s, dormindo: true }], acoes), [movido])
    expect(dormindo?.position).toEqual({ x: 500, y: 300 })
    expect(dormindo?.data.site.dormindo).toBe(true)
  })
})
