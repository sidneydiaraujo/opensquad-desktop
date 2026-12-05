import { describe, expect, it } from 'vitest'
import { outroModo, propsDoModo, tituloDoModo } from './modoLousa'

describe('modo da lousa', () => {
  it('mover e o de hoje: arrastar no vazio move a vista', () => {
    expect(propsDoModo('mover')).toEqual({ selectionOnDrag: false, panOnDrag: true })
  })
  it('selecionar: arrastar desenha a selecao; meio e direito movem', () => {
    expect(propsDoModo('selecionar')).toEqual({ selectionOnDrag: true, panOnDrag: [1, 2] })
  })
  it('V alterna nos dois sentidos e o title acompanha', () => {
    expect(outroModo('mover')).toBe('selecionar')
    expect(outroModo('selecionar')).toBe('mover')
    expect(tituloDoModo('selecionar')).toBe('Selecionar (V)')
    expect(tituloDoModo('mover')).toBe('Mover a vista (V)')
  })
})
