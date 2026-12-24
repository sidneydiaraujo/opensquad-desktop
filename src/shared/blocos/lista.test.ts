import { describe, expect, it } from 'vitest'
import { lerLista, temRecuo } from './lista'

describe('lerLista', () => {
  it('tira marcadores, numeros, caixinhas e negrito', () => {
    expect(lerLista('- um\n* dois\n3. três\n- [x] **quatro**\n\n').map((i) => i.texto)).toEqual(['um', 'dois', 'três', 'quatro'])
  })
  it('o recuo diz o pai; titulos do markdown ficam acima dos itens', () => {
    expect(lerLista('a\n  b\n    c\n  d\ne').map((i) => i.pai)).toEqual([null, 0, 1, 0, null])
    const md = lerLista('# Plano\n- x\n## Parte\n- y')
    expect(md.map((i) => i.pai)).toEqual([null, 0, 0, 2])
    expect(temRecuo(md)).toBe(true)
  })
  it('tabela vira uma celula por item, sem pai', () => {
    const t = lerLista('a\tb\nc\td')
    expect(t.map((i) => i.texto)).toEqual(['a', 'b', 'c', 'd'])
    expect(temRecuo(t)).toBe(false)
  })
})
