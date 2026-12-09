import { describe, expect, it } from 'vitest'
import { vistaDepoisDeMudarEsquerda, vistaSemEsconder } from './vistaLivre'

const tela = { largura: 1200, altura: 800 }
const q = (x: number, y: number, largura = 600, altura = 400) => ({ x, y, largura, altura })

describe('vistaSemEsconder (F8c)', () => {
  it('quadro colado no canto sai de baixo do topo e da barra, sem mudar o zoom', () => {
    const v = vistaSemEsconder({ x: 10, y: 20, zoom: 1 }, [q(0, 0)], tela)
    expect(v).toEqual({ x: 74, y: 74, zoom: 1 })
  })

  it('anda o minimo: o quadro mais a esquerda manda', () => {
    const v = vistaSemEsconder({ x: 0, y: 0, zoom: 1 }, [q(30, 200), q(60, 500)], tela)
    expect(v.x).toBe(44)
    expect(v.y).toBe(0)
  })

  it('quadro que ja esta livre nao mexe na vista (mesmo objeto)', () => {
    const vista = { x: 0, y: 0, zoom: 1 }
    expect(vistaSemEsconder(vista, [q(100, 100)], tela)).toBe(vista)
  })

  it('quadro bem fora da tela, a esquerda, foi deixado la de proposito', () => {
    const vista = { x: 0, y: 0, zoom: 1 }
    expect(vistaSemEsconder(vista, [q(-1000, 200)], tela)).toBe(vista)
    // passou de metade da largura para fora (-300): deixa quieto; ate la, ainda esta "embaixo" da barra
    expect(vistaSemEsconder(vista, [q(-300, 200)], tela).x).toBe(374)
    expect(vistaSemEsconder(vista, [q(-301, 200)], tela)).toBe(vista)
  })

  it('so conta quadro que aparece na lousa e usa o zoom', () => {
    const vista = { x: 0, y: 0, zoom: 0.5 }
    // fora da tela (x = 5000): ignorado
    expect(vistaSemEsconder(vista, [q(10000, 0)], tela)).toBe(vista)
    // 80 * 0.5 = 40 na tela: precisa andar 34
    expect(vistaSemEsconder(vista, [q(80, 400)], tela)).toEqual({ x: 34, y: 0, zoom: 0.5 })
  })

  it('sem quadros, nada muda', () => {
    const vista = { x: 3, y: 4, zoom: 1 }
    expect(vistaSemEsconder(vista, [], tela)).toBe(vista)
  })

  it('o eixo vertical segue a mesma regra', () => {
    expect(vistaSemEsconder({ x: 0, y: 0, zoom: 1 }, [q(300, 20)], tela)).toEqual({ x: 0, y: 54, zoom: 1 })
    const vista = { x: 0, y: 0, zoom: 1 }
    expect(vistaSemEsconder(vista, [q(300, -900, 600, 400)], tela)).toBe(vista)
  })
})

describe('vistaDepoisDeMudarEsquerda (F8c, fixar e soltar a gaveta)', () => {
  it('a lousa comeca 356 px mais a direita: o x anda -356 e o quadro fica no mesmo ponto da tela', () => {
    const v = { x: 100, y: 40, zoom: 0.8 }
    const nova = vistaDepoisDeMudarEsquerda(v, 0, 356)
    expect(nova).toEqual({ x: -256, y: 40, zoom: 0.8 })
    // tela = esquerda da lousa + x + posicao * zoom
    expect(356 + nova.x + 500 * 0.8).toBe(0 + v.x + 500 * 0.8)
  })

  it('soltar devolve o que fixar tirou; sem mudanca, a mesma vista', () => {
    const v = { x: -256, y: 40, zoom: 1 }
    expect(vistaDepoisDeMudarEsquerda(v, 356, 0).x).toBe(100)
    expect(vistaDepoisDeMudarEsquerda(v, 0, 0)).toBe(v)
  })
})
