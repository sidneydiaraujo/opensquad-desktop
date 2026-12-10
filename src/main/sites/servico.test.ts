import { describe, expect, it } from 'vitest'
import type { RetanguloSite } from '../../shared/ipcSite'
import type { EstadoSalvo, QuadroSite } from '../../shared/model'
import { ESTADO_PADRAO, type Armazem } from '../estado/armazem'
import { ServicoSites, type ViewDeSite } from './servico'

const RET: RetanguloSite = { x: 10.4, y: 20.6, largura: 300.5, altura: 200.2 }

function montar(inicial: Partial<EstadoSalvo> = {}, temJanela = true) {
  let estado: EstadoSalvo = { ...structuredClone(ESTADO_PADRAO), ...inicial }
  let leituras = 0
  const armazem: Armazem = {
    carregar: () => {
      leituras++
      return structuredClone(estado)
    },
    salvar: (e) => void (estado = structuredClone(e)),
  }
  const chamadas: string[] = []
  const views = new Map<string, { bounds: RetanguloSite[]; zooms: number[]; visivel: boolean[]; recarregou: number }>()
  const noJanela = new Set<ViewDeSite>()
  let n = 0
  const servico = new ServicoSites({
    armazem,
    novoId: () => `s${++n}`,
    criarView: (site: QuadroSite) => {
      chamadas.push(`criar ${site.id}`)
      const reg = { bounds: [] as RetanguloSite[], zooms: [] as number[], visivel: [] as boolean[], recarregou: 0 }
      views.set(site.id, reg)
      return {
        definirBounds: (r) => void reg.bounds.push(r),
        definirZoom: (z) => void reg.zooms.push(z),
        definirVisivel: (v) => void reg.visivel.push(v),
        recarregar: () => void reg.recarregou++,
      }
    },
    adicionar: (v) => {
      chamadas.push('adicionar')
      if (!temJanela) return false
      noJanela.add(v)
      return true
    },
    tirar: (v) => {
      chamadas.push('tirar')
      noJanela.delete(v)
    },
  })
  return { servico, chamadas, views, noJanela, estado: () => estado, leituras: () => leituras }
}

describe('criar', () => {
  it('guarda na lista propria `sites`, nunca em `quadros`', () => {
    const { servico, estado } = montar()
    const s = servico.criar('chatgpt', 'pessoal')
    expect(s).toMatchObject({ id: 's1', qual: 'chatgpt', conta: 'pessoal' })
    expect(estado().sites).toEqual([s])
    expect(estado().quadros).toEqual([])
    expect(s.dormindo).toBeUndefined()
  })

  it('o primeiro entra em (40, 40); o seguinte ao lado, sem sobrepor', () => {
    const { servico } = montar()
    const a = servico.criar('chatgpt', 'a')
    const b = servico.criar('gemini', 'b')
    expect(a.caixa).toMatchObject({ x: 40, y: 40 })
    expect(b.caixa.x).toBeGreaterThanOrEqual(a.caixa.x + a.caixa.largura)
    expect(b.caixa.y).toBe(a.caixa.y)
  })

  it('com posicao ocupada, vai para o lugar livre mais perto', () => {
    const { servico } = montar()
    const a = servico.criar('chatgpt', 'a', { x: 100, y: 100 })
    const b = servico.criar('deepseek', 'a', { x: 100, y: 100 })
    expect(a.caixa).toMatchObject({ x: 100, y: 100 })
    expect({ x: b.caixa.x, y: b.caixa.y }).not.toEqual({ x: 100, y: 100 })
  })

  it('um quadro comum tambem conta como ocupado', () => {
    const quadro = { id: 'q', repoId: 'r', perfilId: 'p', tipo: 'terminal', titulo: 'T', caixa: { x: 40, y: 40, largura: 640, altura: 420 } } as const
    const { servico } = montar({ quadros: [quadro] })
    expect(servico.criar('chatgpt', 'a').caixa.x).toBeGreaterThanOrEqual(680)
  })

  it('site desconhecido ou apelido invalido: recusa e nao salva', () => {
    const { servico, estado } = montar()
    expect(() => servico.criar('outro' as never, 'a')).toThrow()
    expect(() => servico.criar('chatgpt', 'Com Espaço')).toThrow()
    expect(() => servico.criar('chatgpt', '')).toThrow()
    expect(estado().sites).toBeUndefined()
  })

  it('criar nao abre view: ela nasce so ao mostrar', () => {
    const { servico, chamadas } = montar()
    servico.criar('chatgpt', 'a')
    expect(chamadas).toEqual([])
  })
})

describe('mostrar', () => {
  it('cria a view na primeira vez, poe na janela, bounds inteiros, zoom e visivel', () => {
    const { servico, chamadas, views } = montar()
    const s = servico.criar('chatgpt', 'a')
    servico.mostrar(s.id, RET, 1.5)
    expect(chamadas).toEqual(['criar s1', 'adicionar'])
    expect(views.get('s1')?.bounds).toEqual([{ x: 10, y: 21, largura: 301, altura: 200 }])
    expect(views.get('s1')?.zooms).toEqual([1.5])
    expect(views.get('s1')?.visivel).toEqual([true])
  })

  it('a segunda vez so reposiciona: nao cria outra view', () => {
    const { servico, chamadas, views } = montar()
    const s = servico.criar('chatgpt', 'a')
    servico.mostrar(s.id, RET, 1)
    servico.mostrar(s.id, { ...RET, x: 50 }, 2)
    expect(chamadas.filter((c) => c.startsWith('criar'))).toHaveLength(1)
    expect(views.get('s1')?.bounds).toHaveLength(2)
  })

  it('caminho quente: dez mostrar seguidos numa view que existe leem o armazem uma vez so', () => {
    const { servico, views, leituras } = montar()
    const s = servico.criar('chatgpt', 'a')
    const antes = leituras()
    for (let i = 0; i < 10; i++) servico.mostrar(s.id, { ...RET, x: 10 + i }, 1)
    expect(leituras() - antes).toBe(1) // so a primeira (criar a view) le o disco
    expect(views.get('s1')?.bounds).toHaveLength(10)
  })

  it('depois de dormir ou remover, o proximo mostrar volta ao caminho frio (le o disco)', () => {
    const { servico, leituras, chamadas } = montar()
    const s = servico.criar('chatgpt', 'a')
    servico.mostrar(s.id, RET, 1)
    servico.dormir(s.id)
    const antes = leituras()
    servico.mostrar(s.id, RET, 1)
    expect(leituras() - antes).toBe(1)
    expect(chamadas.filter((c) => c === 'criar s1')).toHaveLength(2)
    servico.remover(s.id)
    const depois = leituras()
    servico.mostrar(s.id, RET, 1) // o quadro nao existe mais: le, nao acha e nao cria view
    expect(leituras() - depois).toBe(1)
    expect(chamadas.filter((c) => c === 'criar s1')).toHaveLength(2)
  })

  it('o zoom fica preso entre 0,25 e 3', () => {
    const { servico, views } = montar()
    const s = servico.criar('chatgpt', 'a')
    servico.mostrar(s.id, RET, 99)
    servico.mostrar(s.id, RET, 0)
    expect(views.get('s1')?.zooms).toEqual([3, 0.25])
  })

  it('retangulo ou zoom invalido nao chega a view (nem cria uma)', () => {
    const { servico, chamadas, views } = montar()
    const s = servico.criar('chatgpt', 'a')
    servico.mostrar(s.id, { ...RET, largura: NaN }, 1)
    servico.mostrar(s.id, { ...RET, altura: 0 }, 1)
    servico.mostrar(s.id, { x: 0, y: 0 }, 1)
    servico.mostrar(s.id, null, 1)
    servico.mostrar(s.id, RET, NaN)
    servico.mostrar(s.id, RET, 'um')
    expect(chamadas).toEqual([])
    servico.mostrar(s.id, RET, 1)
    servico.mostrar(s.id, { ...RET, x: 99999 }, 1)
    expect(views.get('s1')?.bounds).toHaveLength(1)
  })

  it('id que nao existe e ignorado', () => {
    const { servico, chamadas } = montar()
    servico.mostrar('nao-existe', RET, 1)
    expect(chamadas).toEqual([])
  })
})

describe('esconder, dormir, recarregar', () => {
  it('esconder some sem fechar a view', () => {
    const { servico, views, noJanela } = montar()
    const s = servico.criar('chatgpt', 'a')
    servico.mostrar(s.id, RET, 1)
    servico.esconder(s.id)
    expect(views.get('s1')?.visivel).toEqual([true, false])
    expect(noJanela.size).toBe(1)
  })

  it('esconder e recarregar sem view, ou com id que nao existe, nao fazem nada', () => {
    const { servico, chamadas } = montar()
    const s = servico.criar('chatgpt', 'a')
    servico.esconder(s.id)
    servico.recarregar(s.id)
    servico.esconder('x')
    servico.recarregar('x')
    expect(chamadas).toEqual([])
  })

  it('recarregar chama a view', () => {
    const { servico, views } = montar()
    const s = servico.criar('chatgpt', 'a')
    servico.mostrar(s.id, RET, 1)
    servico.recarregar(s.id)
    expect(views.get('s1')?.recarregou).toBe(1)
  })

  it('dormir fecha a view e marca `dormindo`; mostrar acorda com uma view nova', () => {
    const { servico, chamadas, noJanela, estado } = montar()
    const s = servico.criar('chatgpt', 'a')
    servico.mostrar(s.id, RET, 1)
    servico.dormir(s.id)
    expect(chamadas).toEqual(['criar s1', 'adicionar', 'tirar'])
    expect(noJanela.size).toBe(0)
    expect(estado().sites?.[0]?.dormindo).toBe(true)

    servico.mostrar(s.id, RET, 1)
    expect(chamadas.filter((c) => c === 'adicionar')).toHaveLength(2)
    expect(noJanela.size).toBe(1)
    expect(estado().sites?.[0]?.dormindo).toBeUndefined()
  })

  it('dormir sem view aberta so marca; id que nao existe e ignorado', () => {
    const { servico, chamadas, estado } = montar()
    const s = servico.criar('chatgpt', 'a')
    servico.dormir(s.id)
    servico.dormir('x')
    expect(chamadas).toEqual([])
    expect(estado().sites?.[0]?.dormindo).toBe(true)
  })

  it('site salvo como dormindo acorda ao mostrar', () => {
    const dormindo: QuadroSite = { id: 'd', qual: 'gemini', conta: 'a', caixa: { x: 0, y: 0, largura: 300, altura: 300 }, dormindo: true }
    const { servico, chamadas, estado } = montar({ sites: [dormindo] })
    servico.mostrar('d', RET, 1)
    expect(chamadas).toEqual(['criar d', 'adicionar'])
    expect(estado().sites?.[0]?.dormindo).toBeUndefined()
  })
})

describe('mover e remover', () => {
  it('mover salva a caixa', () => {
    const { servico, estado } = montar()
    const s = servico.criar('chatgpt', 'a')
    servico.mover(s.id, { x: 5, y: 6, largura: 400, altura: 300 })
    expect(estado().sites?.[0]?.caixa).toEqual({ x: 5, y: 6, largura: 400, altura: 300 })
  })

  it('mover com caixa estranha ou id que nao existe: nada', () => {
    const { servico, estado } = montar()
    const s = servico.criar('chatgpt', 'a')
    const antes = estado().sites?.[0]?.caixa
    servico.mover(s.id, { x: NaN, y: 0, largura: 400, altura: 300 })
    servico.mover(s.id, { x: 0, y: 0, largura: 10, altura: 300 })
    servico.mover('x', { x: 1, y: 1, largura: 400, altura: 300 })
    expect(estado().sites?.[0]?.caixa).toEqual(antes)
  })

  it('remover fecha a view e apaga o quadro', () => {
    const { servico, chamadas, estado, noJanela } = montar()
    const s = servico.criar('chatgpt', 'a')
    servico.mostrar(s.id, RET, 1)
    servico.remover(s.id)
    expect(chamadas).toContain('tirar')
    expect(noJanela.size).toBe(0)
    expect(estado().sites).toEqual([])
  })

  it('remover id que nao existe nao e erro (segundo clique)', () => {
    const { servico } = montar()
    expect(() => servico.remover('x')).not.toThrow()
  })
})

describe('fecharTudo', () => {
  it('tira todas as views e deixa os quadros salvos como estavam', () => {
    const { servico, noJanela, estado } = montar()
    const a = servico.criar('chatgpt', 'a')
    const b = servico.criar('gemini', 'b')
    servico.mostrar(a.id, RET, 1)
    servico.mostrar(b.id, RET, 1)
    servico.fecharTudo()
    expect(noJanela.size).toBe(0)
    expect(estado().sites).toHaveLength(2)
    expect(estado().sites?.some((s) => s.dormindo)).toBe(false)
    servico.fecharTudo() // de novo: nada
  })
})

describe('mostrar sem janela (revisao de seguranca m2)', () => {
  it('fecha a view na hora e nao guarda; com a janela de volta, cria de novo', () => {
    const { servico, chamadas, views } = montar({}, false)
    const s = servico.criar('chatgpt', 'a')
    servico.mostrar(s.id, RET, 1)
    expect(chamadas).toEqual(['criar s1', 'adicionar', 'tirar'])
    expect(views.get('s1')?.bounds).toEqual([])
    servico.mostrar(s.id, RET, 1)
    expect(chamadas.filter((c) => c === 'criar s1')).toHaveLength(2)
  })
})
