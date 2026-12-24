import { useMemo } from 'react'
import { novoIdBloco, type Bloco, type Etiqueta, type TipoForma } from '../../../../shared/blocos'
import { alvoDoArranjo, arranjar, envolver, opsDoArranjo } from '../../../../shared/blocos/arranjo'
import type { Op } from '../../../../shared/blocos/ops'
import type { Direcao } from '../../../../shared/blocos/organizar'
import { filhosDeCada, ocultos, paiDe } from '../../../../shared/blocos/ramos'
import { marcarRecemCriado } from '../blocos/recemCriados'
import { deslizar, escolher, escolhidosDe, mostrar, quadrosDe, type Base } from './base'
import { esperarCampo, marcarDoTeclado, pedirEscrita } from './escrita'
import { grupoAberto, pincel } from './janelas'
import { jeitoAtual, mudarJeito } from './jeito'
import { opsInserirNaSeta } from './naSeta'
import { opsMostrar } from './procurar'
import { opsFilho, opsIrmao, vizinho, type Ids, type Mesa, type Rumo } from './teclado'
import { camposDoVisual, opsVirar, visualDe, type TipoTrocavel, type Visual } from './visual'

export interface AcoesEsquema {
  organizar(direcao: Direcao): void
  alternarManter(): void
  /** Tab, Enter e Ctrl+seta, a partir de um bloco. */
  filho(id: string): void
  irmao(id: string): void
  andar(rumo: Rumo): void
  inserirNaSeta(conectorId: string): void
  virar(tipo: TipoTrocavel, forma?: TipoForma): void
  etiquetar(e: Etiqueta): void
  agrupar(): void
  desagrupar(): void
  travar(): void
  recolher(id?: string): void
  copiarVisual(): void
  colarVisual(): void
  pegarPincel(): void
  /** O pincel passou neste bloco. */
  pincelar(id: string): void
  escolherTudo(): void
  negrito(): void
  /** Ctrl+B dentro do campo. */
  negritar(id: string): void
  caber(): void
  /** Esc num bloco que nasceu do teclado e ficou vazio: sai, e volta ao de antes. */
  desistir(id: string): void
  /** O unico bloco escolhido que aceita Tab e Enter, ou null. */
  unico(): string | null
}

type Mudar = (b: Bloco) => Extract<Op, { op: 'atualizar' }>['campos']

/** Organizar, desenhar pelo teclado e o "+" da seta. */
function deDesenhar(b: Base): Pick<AcoesEsquema, 'organizar' | 'alternarManter' | 'filho' | 'irmao' | 'andar' | 'inserirNaSeta' | 'desistir'> {
  const mesa = (): Mesa => ({ doc: b.docRef.current, quadros: quadrosDe(b), ...jeitoAtual() })
  const organizar = (direcao: Direcao): void => {
    mudarJeito({ direcao })
    const doc = b.docRef.current
    const ids = alvoDoArranjo(doc, escolhidosDe(b).map((x) => x.id))
    const a = ids.length > 1 ? arranjar(doc, { ids, direcao, quadros: quadrosDe(b) }) : null
    if (!a) return b.avisar('Para organizar, escolha um bloco ligado por setas a outros, ou dois blocos ou mais.')
    deslizar(b, a.caixas.length)
    void b.enviar(opsDoArranjo(a)).then((r) => {
      if (!r) return
      if (a.desviou) b.avisar('Organizado num espaço livre ao lado: onde estava, cobriria outro bloco ou um terminal. Ctrl+Z volta.')
      mostrar(b, envolver(a.caixas.map((c) => c.caixa)), { soSeSumiu: true })
    })
  }
  const nascer = (ops: Op[], ids: Ids, cadeia: boolean): void => {
    const criado = ops.find((o) => o.op === 'criar')
    if (!criado) return
    marcarRecemCriado(ids.bloco)
    if (cadeia) marcarDoTeclado(ids.bloco)
    esperarCampo(ids.bloco)
    b.escolherAoChegar([ids.bloco])
    if (jeitoAtual().manter) deslizar(b, ops.length)
    void b.enviar(ops).then(() => {
      const novo = b.docRef.current.blocos.find((x) => x.id === ids.bloco) ?? criado.bloco
      mostrar(b, novo.caixa, { soSeSumiu: true })
    })
  }
  const ids = (): Ids => ({ bloco: novoIdBloco(), conector: novoIdBloco() })
  return {
    organizar,
    alternarManter: () => {
      const manter = !jeitoAtual().manter
      mudarJeito({ manter })
      if (manter) organizar(jeitoAtual().direcao)
    },
    filho: (id) => {
      const novos = ids()
      nascer(opsFilho(mesa(), id, novos), novos, true)
    },
    irmao: (id) => {
      const novos = ids()
      const ops = opsIrmao(mesa(), id, novos)
      if (ops.length > 0) nascer(ops, novos, true)
      else pedirEscrita(id)
    },
    andar: (rumo) => {
      const de = escolhidosDe(b)[0]
      const para = de && vizinho(b.docRef.current, de.id, rumo)
      const caixa = para && b.docRef.current.blocos.find((x) => x.id === para)?.caixa
      if (!caixa) return
      escolher(b, [para])
      mostrar(b, caixa, { soSeSumiu: true })
    },
    desistir: (id) => {
      const pai = paiDe(b.docRef.current, id)
      void b.enviar([{ op: 'remover', ids: [id] }])
      if (pai) escolher(b, [pai])
    },
    inserirNaSeta: (conectorId) => {
      const novos = ids()
      const ops = opsInserirNaSeta(mesa(), conectorId, novos)
      if (ops.length === 0) return b.avisar('Só dá para encaixar um bloco numa seta entre dois blocos.')
      deslizar(b, ops.length)
      nascer(ops, novos, false)
    },
  }
}

/** O que a barra e os atalhos mudam em quem esta escolhido. */
function deMudar(b: Base): Omit<AcoesEsquema, keyof ReturnType<typeof deDesenhar>> {
  let visual: Visual | null = null
  const livres = (): Bloco[] => escolhidosDe(b).filter((x) => !x.travado)
  const mudar = (blocos: Bloco[], campos: Mudar): void => {
    const ops = blocos.map((x): Op => ({ op: 'atualizar', id: x.id, revBase: x.rev, campos: campos(x) }))
    if (ops.length > 0) void b.enviar(ops.slice(0, 200))
  }
  const copiar = (): boolean => {
    const de = escolhidosDe(b)[0]
    if (de) visual = visualDe(de)
    else b.avisar('Escolha antes o bloco de onde copiar o visual.')
    return !!de
  }
  return {
    virar: (tipo, forma) => {
      const { ops, longos } = opsVirar(escolhidosDe(b), tipo, forma)
      if (ops.length > 0) void b.enviar(ops.slice(0, 200))
      if (longos > 0) b.avisar(`${longos === 1 ? 'Um bloco ficou como estava' : `${longos} blocos ficaram como estavam`}: o texto não cabe no tipo escolhido.`)
    },
    etiquetar: (e) => {
      const alvo = livres().filter((x) => x.tipo !== 'frame')
      const tem = (x: Bloco): Etiqueta[] => (x.tipo === 'frame' ? [] : (x.etiquetas ?? []))
      const todos = alvo.every((x) => tem(x).includes(e))
      mudar(alvo, (x) => ({ etiquetas: todos ? tem(x).filter((o) => o !== e) : [...new Set([...tem(x), e])] }))
    },
    agrupar: () => {
      const alvo = livres()
      if (alvo.length < 2) return b.avisar('Escolha dois blocos ou mais para agrupar.')
      const grupo = novoIdBloco()
      grupoAberto.por(null)
      mudar(alvo, () => ({ grupo }))
      b.avisar(`${alvo.length} blocos agrupados: andam juntos. Dois cliques entram no grupo.`)
    },
    desagrupar: () => mudar(livres().filter((x) => x.grupo), () => ({ grupo: '' })),
    travar: () => {
      const alvo = escolhidosDe(b)
      if (alvo.length === 0) return
      const travado = !alvo.every((x) => x.travado)
      mudar(alvo, () => ({ travado }))
      b.avisar(travado ? 'Travado: não move, não apaga e fica fora da seleção com o mouse.' : 'Destravado.')
    },
    recolher: (id) => {
      const doc = b.docRef.current
      const x = id ? doc.blocos.find((o) => o.id === id) : escolhidosDe(b)[0]
      if (!x || x.tipo === 'frame') return
      if (!x.recolhido && !filhosDeCada(doc.conectores).has(x.id)) return b.avisar('Este bloco não tem nenhum outro ligado depois dele.')
      mudar([x], () => ({ recolhido: !x.recolhido }))
    },
    copiarVisual: () => {
      if (copiar()) b.avisar('Visual copiado. Escolha outros blocos e use Ctrl+Alt+V.')
    },
    colarVisual: () => {
      const v = visual
      if (!v) return b.avisar('Copie antes o visual de um bloco, com Ctrl+Alt+C.')
      mudar(livres(), (x) => camposDoVisual(x, v))
    },
    pegarPincel: () => {
      if (!copiar()) return
      pincel.por(true)
      b.avisar('Clique nos blocos que vão receber este visual. Esc termina.')
    },
    pincelar: (id) => {
      const [x, v] = [b.docRef.current.blocos.find((o) => o.id === id), visual]
      if (x && v && !x.travado) mudar([x], () => camposDoVisual(x, v))
    },
    escolherTudo: () => {
      const fora = ocultos(b.docRef.current)
      escolher(b, b.docRef.current.blocos.filter((x) => !x.travado && !fora.has(x.id)).map((x) => x.id))
    },
    negrito: () => {
      const alvo = livres().filter((x) => x.tipo !== 'frame')
      const todos = alvo.every((x) => visualDe(x).negrito)
      mudar(alvo, () => ({ negrito: !todos }))
    },
    negritar: (id) => mudar(b.docRef.current.blocos.filter((x) => x.id === id && !x.travado), (x) => ({ negrito: !visualDe(x).negrito })),
    caber: () => {
      const alvo = livres().filter((x) => x.tipo === 'sticky' || x.tipo === 'forma')
      const todos = alvo.every((x) => x.caber)
      mudar(alvo, () => ({ caber: !todos }))
    },
    unico: () => {
      const s = b.nosRef.current.filter((n) => n.selected)
      const x = s.length === 1 ? escolhidosDe(b)[0] : undefined
      return x && x.tipo !== 'frame' && !x.travado ? x.id : null
    },
  }
}

/** Abre os ramos que guardam este bloco, para ele aparecer. */
export async function trazerAVista(b: Base, id: string): Promise<void> {
  const ops = opsMostrar(b.docRef.current, id)
  if (ops.length > 0) await b.enviar(ops)
}

/** As acoes da Fatia 53. Cada uma e um `enviar` = um passo do Ctrl+Z. */
export function useEsquema(b: Base): AcoesEsquema {
  const { docRef, nosRef, setNos, instancia, area, enviar, avisar, escolherAoChegar } = b
  return useMemo(() => {
    const base: Base = { docRef, nosRef, setNos, instancia, area, enviar, avisar, escolherAoChegar }
    return { ...deDesenhar(base), ...deMudar(base) }
  }, [docRef, nosRef, setNos, instancia, area, enviar, avisar, escolherAoChegar])
}
