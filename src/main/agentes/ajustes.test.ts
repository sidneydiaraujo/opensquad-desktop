import { describe, expect, it } from 'vitest'
import type { AvisoAgente } from '../../shared/model'
import { FilaAjustes } from './ajustes'

function montar(aviso: AvisoAgente | null, opcoes: { aberto?: boolean; pronto?: boolean; claude?: boolean } = {}) {
  const reabertos: string[] = []
  const estado = { aviso, aberto: opcoes.aberto ?? true, pronto: opcoes.pronto ?? false, claude: opcoes.claude ?? true }
  const fila = new FilaAjustes({
    aberto: () => estado.aberto,
    aviso: () => estado.aviso,
    pronto: () => estado.pronto,
    temClaude: async () => estado.claude,
    reabrir: (id) => void reabertos.push(id),
  })
  return { fila, reabertos, estado }
}

describe('FilaAjustes (D49: reabre o agente, nunca digita /model)', () => {
  it('agente parado: reabre agora', async () => {
    const { fila, reabertos } = montar({ estado: 'parado' })
    expect(await fila.pedir('q1', { modelo: 'sonnet', esforco: 'high' })).toBe('agora')
    expect(reabertos).toEqual(['q1'])
  })

  it('parado: nem pergunta ao Windows se o Claude roda (custa ~3 s e nao muda nada, A15)', async () => {
    let perguntas = 0
    const fila = new FilaAjustes({
      aberto: () => true,
      aviso: () => ({ estado: 'parado' }),
      pronto: () => true,
      temClaude: async () => (perguntas++, true),
      reabrir: () => {},
    })
    expect(await fila.pedir('q1', { modelo: 'haiku' })).toBe('agora')
    expect(perguntas).toBe(0)
  })

  it('recem-aberto, sem estado mas com a linha de status: reabre agora (o bug do aceite 0.4.0)', async () => {
    const { fila, reabertos } = montar(null, { pronto: true })
    expect(await fila.pedir('q1', { modelo: 'haiku' })).toBe('agora')
    expect(reabertos).toEqual(['q1'])
  })

  it('sem estado e sem linha de status (pergunta de confianca): espera ficar pronto', async () => {
    const { fila, reabertos, estado } = montar(null)
    expect(await fila.pedir('q1', { modelo: 'opus' })).toBe('quandoParar')
    expect(reabertos).toEqual([])
    estado.pronto = true
    await fila.aoPronto('q1')
    expect(reabertos).toEqual(['q1'])
    expect(fila.pendente('q1')).toBe(false)
  })

  it('trabalhando: espera; esperando voce nao reabre; ao parar reabre uma vez', async () => {
    const { fila, reabertos, estado } = montar({ estado: 'trabalhando' }, { pronto: true })
    expect(await fila.pedir('q1', { modelo: 'sonnet' })).toBe('quandoParar')
    expect(await fila.pedir('q1', { esforco: 'max' })).toBe('quandoParar')
    await fila.aoEstado('q1', { estado: 'esperando' })
    expect(reabertos).toEqual([])
    estado.aviso = { estado: 'terminou' }
    await fila.aoEstado('q1', { estado: 'terminou' })
    await fila.aoEstado('q1', { estado: 'parado' })
    expect(reabertos).toEqual(['q1'])
  })

  it('o Claude ja saiu (ficou o PowerShell): reabre, e o agente volta com o modelo novo', async () => {
    const { fila, reabertos } = montar({ estado: 'parado' }, { claude: false })
    expect(await fila.pedir('q1', { modelo: 'sonnet' })).toBe('agora')
    expect(reabertos).toEqual(['q1'])
  })

  it('terminal fechado: so na abertura, e nada fica esperando', async () => {
    const { fila, reabertos, estado } = montar({ estado: 'trabalhando' })
    await fila.pedir('q1', { modelo: 'sonnet' })
    estado.aberto = false
    expect(await fila.pedir('q1', { modelo: 'opus' })).toBe('naAbertura')
    expect(fila.pendente('q1')).toBe(false)
    expect(reabertos).toEqual([])
  })

  describe('esforco ao vivo (D70)', () => {
    function comVivo(aviso: AvisoAgente | null, opcoes: { pronto?: boolean; da?: boolean } = {}) {
      const reabertos: string[] = []
      const digitados: string[] = []
      const estado = { aviso, pronto: opcoes.pronto ?? true, da: opcoes.da ?? true }
      const fila = new FilaAjustes({
        aberto: () => true,
        aviso: () => estado.aviso,
        pronto: () => estado.pronto,
        temClaude: async () => true,
        reabrir: (id) => void reabertos.push(id),
        esforcoAoVivo: async (id, esforco) => (digitados.push(`${id}:${esforco}`), estado.da),
      })
      return { fila, reabertos, digitados, estado }
    }

    it('trabalhando: troca na hora, sem reabrir', async () => {
      const { fila, reabertos, digitados } = comVivo({ estado: 'trabalhando' })
      expect(await fila.pedir('q1', { esforco: 'high' })).toBe('aoVivo')
      expect(digitados).toEqual(['q1:high'])
      expect(reabertos).toEqual([])
      expect(fila.pendente('q1')).toBe(false)
    })

    it('parado: tambem ao vivo', async () => {
      const { fila, reabertos } = comVivo({ estado: 'parado' })
      expect(await fila.pedir('q1', { esforco: 'low' })).toBe('aoVivo')
      expect(reabertos).toEqual([])
    })

    it('modelo junto (ou kanban) continua reabrindo', async () => {
      const { fila, reabertos, digitados } = comVivo({ estado: 'parado' })
      expect(await fila.pedir('q1', { modelo: 'sonnet', esforco: 'high' })).toBe('agora')
      expect(await fila.pedir('q1', { kanban: true })).toBe('agora')
      // o celular (A33) tambem vai na linha de comando
      expect(await fila.pedir('q1', { celular: true, esforco: 'low' })).toBe('agora')
      expect(digitados).toEqual([])
      expect(reabertos).toEqual(['q1', 'q1', 'q1'])
    })

    it('esperando voce: guarda e troca ao vivo quando ele seguir trabalhando', async () => {
      const { fila, digitados, reabertos, estado } = comVivo({ estado: 'esperando' })
      expect(await fila.pedir('q1', { esforco: 'max' })).toBe('quandoParar')
      expect(digitados).toEqual([])
      estado.aviso = { estado: 'trabalhando' }
      await fila.aoEstado('q1', { estado: 'trabalhando' })
      expect(digitados).toEqual(['q1:max'])
      expect(reabertos).toEqual([])
      expect(fila.pendente('q1')).toBe(false)
    })

    it('na pergunta de confianca (sem pronto): troca quando ficar pronto', async () => {
      const { fila, digitados, estado } = comVivo(null, { pronto: false })
      expect(await fila.pedir('q1', { esforco: 'low' })).toBe('quandoParar')
      estado.pronto = true
      await fila.aoPronto('q1')
      expect(digitados).toEqual(['q1:low'])
    })

    it('nao deu trabalhando: espera parar e reabre, sem digitar de novo a cada estado', async () => {
      const { fila, digitados, reabertos, estado } = comVivo({ estado: 'trabalhando' }, { da: false })
      expect(await fila.pedir('q1', { esforco: 'high' })).toBe('quandoParar')
      await fila.aoEstado('q1', { estado: 'trabalhando' })
      expect(digitados).toEqual(['q1:high'])
      estado.aviso = { estado: 'parado' }
      await fila.aoEstado('q1', { estado: 'parado' })
      expect(reabertos).toEqual(['q1'])
    })

    it('nao deu parado: reabre na hora', async () => {
      const { fila, reabertos } = comVivo({ estado: 'parado' }, { da: false })
      expect(await fila.pedir('q1', { esforco: 'high' })).toBe('agora')
      expect(reabertos).toEqual(['q1'])
    })

    it('modelo esperando reabrir: o esforco depois vai junto na reabertura', async () => {
      const { fila, digitados } = comVivo({ estado: 'trabalhando' })
      expect(await fila.pedir('q1', { modelo: 'sonnet' })).toBe('quandoParar')
      expect(await fila.pedir('q1', { esforco: 'high' })).toBe('quandoParar')
      expect(digitados).toEqual([])
    })

    it('duas trocas seguidas digitam uma depois da outra', async () => {
      const ordem: string[] = []
      let soltar = (): void => {}
      const fila = new FilaAjustes({
        aberto: () => true,
        aviso: () => ({ estado: 'trabalhando' }),
        pronto: () => true,
        temClaude: async () => true,
        reabrir: () => {},
        esforcoAoVivo: async (_id, esforco) => {
          ordem.push(`inicio ${esforco}`)
          if (esforco === 'high') await new Promise<void>((r) => (soltar = r))
          ordem.push(`fim ${esforco}`)
          return true
        },
      })
      const primeira = fila.pedir('q1', { esforco: 'high' })
      const segunda = fila.pedir('q1', { esforco: 'low' })
      await new Promise((r) => setTimeout(r, 0))
      expect(fila.pendente('q1')).toBe(true)
      soltar()
      await Promise.all([primeira, segunda])
      expect(ordem).toEqual(['inicio high', 'fim high', 'inicio low', 'fim low'])
    })
  })

  it('esquecer: o terminal fechou, nada reabre depois', async () => {
    const { fila, reabertos } = montar({ estado: 'trabalhando' })
    await fila.pedir('q1', { modelo: 'sonnet' })
    fila.esquecer('q1')
    await fila.aoEstado('q1', { estado: 'parado' })
    expect(reabertos).toEqual([])
  })
})
