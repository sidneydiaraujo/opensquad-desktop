// Puxar a seta pelas alcas (Fatia 49): a ponta segue o mouse e gruda no bloco que ele acende; o meio curva; a linha
// solta anda inteira. Enquanto arrasta, so esta seta se redesenha; ao soltar vai uma op, um passo do Ctrl+Z. Esc desiste.
import { useReactFlow } from '@xyflow/react'
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import type { Conector, Dobra, Ponta, PontaPresa } from '../../../../shared/blocos'
import type { NoLousa } from '../nos'
import { acenderAlvo, motivoDoNao, noSobPonteiro } from './alvoDaSeta'
import { dobraDoPonto, type PontaNaTela, type Ponto } from './caminho'
import { lugarDaPonta } from './contorno'
import { andar } from './setaLivre'
import type { AcoesSeta } from './useConectores'

export type Alca = 'de' | 'para' | 'meio' | 'tudo'

interface Arrasto {
  alca: Alca
  /** Como a seta fica se soltar agora. */
  de: PontaNaTela
  para: PontaNaTela
  dobra: Dobra | null
  /** O que vai ao main; `nao` = aqui nao pode, com a frase. */
  nova: Ponta | null
  nao: string | null
}

/** Menos que isto na tela e um clique. */
const CLIQUE = 4
/** Perto assim da reta (na tela), a seta volta a ser reta. */
const IMA = 9

/**
 * O navegador manda um clique depois de soltar o mouse. Ele cairia no que ficou embaixo (o vazio desmarcaria a seta, a
 * linha abriria o menu): depois de um arraste, esse clique nao conta.
 */
function engolirClique(): void {
  const parar = (): void => window.removeEventListener('click', engolir, true)
  const engolir = (e: MouseEvent): void => {
    e.stopPropagation()
    parar()
  }
  window.addEventListener('click', engolir, true)
  setTimeout(parar, 0)
}

const solta = (p: Ponto): PontaNaTela => ({ caixa: { cx: p.x, cy: p.y, largura: 0, altura: 0 }, livre: true })

interface Entrada {
  conector: Conector
  de: PontaNaTela
  para: PontaNaTela
  acoes: AcoesSeta | undefined
}

export function useArrastarSeta(e: Entrada): { arrasto: Arrasto | null; alca(qual: Alca): object } {
  const flow = useReactFlow<NoLousa>()
  const [arrasto, setArrasto] = useState<Arrasto | null>(null)
  const agora = useRef({ ...e, arrasto })
  agora.current = { ...e, arrasto }
  const inicio = useRef<{ tela: Ponto; andou: boolean } | null>(null)
  /** Esc com o botao ainda apertado: o soltar que vem depois nao faz nada. */
  const desistiu = useRef(false)

  const parar = useMemo(
    () => () => {
      inicio.current = null
      acenderAlvo(null)
      setArrasto(null)
    },
    [],
  )

  // Esc desiste sem fechar nem apagar mais nada
  const puxando = arrasto !== null
  useEffect(() => {
    if (!puxando) return
    const esc = (ev: KeyboardEvent): void => {
      if (ev.key !== 'Escape' || !inicio.current) return
      ev.preventDefault()
      ev.stopPropagation()
      desistiu.current = true
      parar()
    }
    window.addEventListener('keydown', esc, true)
    return () => window.removeEventListener('keydown', esc, true)
  }, [puxando, parar])

  const alca = useMemo(() => {
    /** A ponta sobre o que esta debaixo do mouse. */
    const naPonta = (qual: 'de' | 'para', tela: Ponto): Arrasto => {
      const { conector, de, para } = agora.current
      const p = flow.screenToFlowPosition(tela)
      const sob = noSobPonteiro(tela)
      const base = { alca: qual, de, para, dobra: conector.dobra ?? null, nao: null }
      const no = sob && sob !== 'fora' ? flow.getInternalNode(sob.id) : undefined
      if (!sob || sob === 'fora' || !no) {
        acenderAlvo(null)
        const nova: Ponta = { tipo: 'livre', x: Math.round(p.x), y: Math.round(p.y) }
        return { ...base, [qual]: solta(p), nova }
      }
      const outra = conector[qual === 'de' ? 'para' : 'de']
      const nao = motivoDoNao(outra, sob)
      acenderAlvo(nao ? null : sob.id)
      if (nao) return { ...base, [qual]: solta(p), nova: null, nao }
      const { x, y } = no.internals.positionAbsolute
      const [largura, altura] = [no.measured.width ?? 0, no.measured.height ?? 0]
      const caixa = { cx: x + largura / 2, cy: y + altura / 2, largura, altura }
      const lugar = lugarDaPonta(caixa, p)
      const nova: PontaPresa = { ...sob, ...lugar }
      const bloco = no.data && 'bloco' in no.data ? no.data.bloco : undefined
      const forma = bloco && typeof bloco === 'object' && 'forma' in bloco ? (bloco.forma as PontaNaTela['forma']) : undefined
      return { ...base, [qual]: { caixa, ...lugar, ...(forma ? { forma } : {}) }, nova }
    }

    const mover = (alca: Alca, tela: Ponto): Arrasto => {
      const { conector, de, para } = agora.current
      if (alca === 'de' || alca === 'para') return naPonta(alca, tela)
      const base = { alca, de, para, dobra: conector.dobra ?? null, nova: null, nao: null }
      const p = flow.screenToFlowPosition(tela)
      const [a, b] = [de, para].map((x) => ({ x: x.caixa.cx, y: x.caixa.cy })) as [Ponto, Ponto]
      if (alca === 'meio') return { ...base, dobra: dobraDoPonto(a, b, p, IMA / flow.getZoom()) }
      const p0 = flow.screenToFlowPosition(inicio.current?.tela ?? tela)
      const [dx, dy] = [p.x - p0.x, p.y - p0.y]
      return { ...base, de: solta({ x: a.x + dx, y: a.y + dy }), para: solta({ x: b.x + dx, y: b.y + dy }) }
    }

    const soltar = async (a: Arrasto): Promise<void> => {
      const { conector: c, acoes } = agora.current
      acenderAlvo(null)
      if (a.nao) acoes?.avisar(a.nao)
      else if (a.alca === 'meio') await acoes?.dobrar(c.id, a.dobra)
      else if (a.alca === 'tudo') {
        const p = (x: PontaNaTela): Ponta => andar({ tipo: 'livre', x: x.caixa.cx, y: x.caixa.cy }, 0, 0)
        await acoes?.religar(c.id, { de: p(a.de), para: p(a.para) })
      } else if (a.nova) await acoes?.religar(c.id, { [a.alca]: a.nova })
      // so agora volta ao documento: antes, a seta pularia para o lugar antigo ate a resposta chegar
      parar()
    }

    // ouve a janela, nao a alca: a alca anda com a seta e o navegador pode tirar o mouse dela no meio do arraste
    const alca = (qual: Alca): object => ({
      onPointerDown: (ev: PointerEvent<Element>) => {
        if (ev.button !== 0 || !agora.current.acoes || inicio.current) return
        ev.stopPropagation()
        const id = ev.pointerId
        inicio.current = { tela: { x: ev.clientX, y: ev.clientY }, andou: false }
        const mexer = (m: globalThis.PointerEvent): void => {
          const i = inicio.current
          if (!i || m.pointerId !== id) return
          const tela = { x: m.clientX, y: m.clientY }
          if (!i.andou && Math.hypot(tela.x - i.tela.x, tela.y - i.tela.y) < CLIQUE) return
          i.andou = true
          setArrasto(mover(qual, tela))
        }
        const largar = (m: globalThis.PointerEvent): void => {
          if (m.pointerId !== id) return
          const fim = inicio.current?.andou ? mover(qual, { x: m.clientX, y: m.clientY }) : null
          sair()
          inicio.current = null
          if (fim || desistiu.current) engolirClique()
          desistiu.current = false
          if (!fim) return
          setArrasto(fim)
          void soltar(fim)
        }
        const desistir = (): void => {
          sair()
          parar()
        }
        const sair = (): void => {
          window.removeEventListener('pointermove', mexer)
          window.removeEventListener('pointerup', largar)
          window.removeEventListener('pointercancel', desistir)
        }
        window.addEventListener('pointermove', mexer)
        window.addEventListener('pointerup', largar)
        window.addEventListener('pointercancel', desistir)
      },
    })
    return alca
  }, [flow, parar])
  return { arrasto, alca }
}
