// A luvinha (F17, foto marca.png). Aberta: o modelo 3D de luva3d.ts, redesenhado por requestAnimationFrame so
// enquanto gira; parada, desenha uma vez. Fechada: o desenho em camadas do prototipo, que respira devagar em CSS.
// Nada de re-render do React por quadro: o SVG tem a estrutura fixa e cada quadro escreve nos atributos por ref.
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { Quadro } from '../../../shared/model'
import '../estilos/luvinha.css'
import { desenharLuva, msAteMexer as msAteMexerNoRelogio, PARADA, PERIODO, poseNoTempo as poseNoRelogio, TINTA, type Desenho } from './luva3d'

/** O relogio da luva comeca ja no fim do descanso: a primeira volta sai 0,3 s depois de o app abrir (na abertura). */
const ADIANTO = PARADA * PERIODO - 300
const poseNoTempo = (ms: number): ReturnType<typeof poseNoRelogio> => poseNoRelogio(ms + ADIANTO)
const msAteMexer = (ms: number): number => msAteMexerNoRelogio(ms + ADIANTO)
import { aoAcordarAlguem, poseDaLuva, quadrosComSono } from './poseDaLuva'

interface Props {
  /** Lado em px. */
  tamanho: number
  forma: 'aberta' | 'fechada'
  /** So a aberta gira (uma volta a cada 7 s). Em 16 px ou com movimento reduzido ela fica parada. */
  gira?: boolean
  /** So a fechada: respira devagar. Padrao ligado; com movimento reduzido nunca respira. */
  respira?: boolean
  className?: string
}

// ---- um relogio so para todas as luvas (giram juntas) ----

/** Cada assinante devolve em quantos ms precisa ser chamado de novo (0 = no proximo quadro). */
type Passo = (agora: number) => number

const assinantes = new Map<Passo, number>()
let quadroPedido = 0
let timer = 0

function cancelar(): void {
  if (quadroPedido) cancelAnimationFrame(quadroPedido)
  if (timer) clearTimeout(timer)
  quadroPedido = 0
  timer = 0
}

function agendar(espera: number): void {
  cancelar()
  if (document.hidden || assinantes.size === 0) return
  if (espera <= 16) quadroPedido = requestAnimationFrame(rodar)
  else
    timer = window.setTimeout(() => {
      timer = 0
      quadroPedido = requestAnimationFrame(rodar)
    }, espera)
}

function rodar(): void {
  quadroPedido = 0
  const agora = performance.now()
  let proximo = Infinity
  for (const [passo, acordaEm] of assinantes) {
    let quando = acordaEm
    if (agora >= acordaEm) {
      quando = agora + passo(agora)
      assinantes.set(passo, quando)
    }
    proximo = Math.min(proximo, quando)
  }
  agendar(proximo - agora)
}

/** Escondida (aba ou janela), o relogio para; ao voltar, retoma. */
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelar()
    else agendar(0)
  })
}

function assinar(passo: Passo): () => void {
  assinantes.set(passo, 0)
  if (!quadroPedido && !timer) agendar(0)
  return () => {
    assinantes.delete(passo)
    if (assinantes.size === 0) cancelar()
  }
}

const SEM_MOVIMENTO = '(prefers-reduced-motion: reduce)'

function useMovimentoReduzido(): boolean {
  const [reduzido, setReduzido] = useState(() => window.matchMedia(SEM_MOVIMENTO).matches)
  useEffect(() => {
    const m = window.matchMedia(SEM_MOVIMENTO)
    const mudou = (): void => setReduzido(m.matches)
    mudou()
    m.addEventListener('change', mudou)
    return () => m.removeEventListener('change', mudou)
  }, [])
  return reduzido
}

// ---- a luva aberta: estrutura fixa, atributos escritos por ref ----

/** Mesma ordem e mesma quantidade de paradas de Desenho.degrades (luva3d.ts). */
const GRADIENTES: readonly { id: string; paradas: number }[] = [
  { id: 'p', paradas: 3 },
  { id: 'b', paradas: 2 },
  ...[0, 1, 2, 3, 4].map((i) => ({ id: `d${i}`, paradas: 4 })),
]
const SILHUETAS = 6
const PECAS = 7

interface Partes {
  degrades: { el: SVGLinearGradientElement; paradas: SVGStopElement[] }[]
  sombra: SVGEllipseElement
  sombraParada: SVGStopElement
  contorno: SVGGElement
  silhuetas: SVGPathElement[]
  fina: SVGGElement
  pecas: SVGPathElement[]
}

const lista = <T extends Element>(raiz: Element, seletor: string): T[] => Array.from(raiz.querySelectorAll<T>(seletor))

function coletar(svg: SVGSVGElement): Partes {
  const contorno = svg.querySelector<SVGGElement>('[data-contorno]')!
  const fina = svg.querySelector<SVGGElement>('[data-fina]')!
  return {
    degrades: lista<SVGLinearGradientElement>(svg, 'linearGradient').map((el) => ({ el, paradas: lista<SVGStopElement>(el, 'stop') })),
    sombra: svg.querySelector<SVGEllipseElement>('[data-sombra]')!,
    sombraParada: svg.querySelector<SVGStopElement>('radialGradient stop')!,
    contorno,
    silhuetas: lista<SVGPathElement>(contorno, 'path'),
    fina,
    pecas: lista<SVGPathElement>(fina, 'path'),
  }
}

const num = (n: number): string => n.toFixed(2)

function aplicar(partes: Partes, prefixo: string, d: Desenho): void {
  d.degrades.forEach((g, i) => {
    const alvo = partes.degrades[i]
    if (!alvo) return
    alvo.el.setAttribute('x1', num(g.x1))
    alvo.el.setAttribute('y1', num(g.y1))
    alvo.el.setAttribute('x2', num(g.x2))
    alvo.el.setAttribute('y2', num(g.y2))
    g.paradas.forEach((p, j) => {
      const parada = alvo.paradas[j]
      if (!parada) return
      parada.setAttribute('offset', String(p.offset))
      parada.setAttribute('stop-color', p.cor)
    })
  })
  const { sombra } = d
  partes.sombra.setAttribute('visibility', sombra ? 'visible' : 'hidden')
  if (sombra) {
    partes.sombra.setAttribute('cx', num(sombra.cx))
    partes.sombra.setAttribute('rx', num(sombra.rx))
    partes.sombra.setAttribute('ry', num(sombra.ry))
    partes.sombraParada.setAttribute('stop-opacity', sombra.opacidade.toFixed(3))
  }
  partes.contorno.setAttribute('stroke-width', num(d.contorno))
  if (d.linhaFina === null) partes.fina.setAttribute('stroke', 'none')
  else {
    partes.fina.setAttribute('stroke', TINTA)
    partes.fina.setAttribute('stroke-width', num(d.linhaFina))
  }
  partes.silhuetas.forEach((el, i) => el.setAttribute('d', d.silhuetas[i] ?? ''))
  partes.pecas.forEach((el, i) => {
    const peca = d.pecas[i]
    el.setAttribute('d', peca?.d ?? '')
    if (peca) el.setAttribute('fill', `url(#${prefixo}${peca.degrade})`)
  })
}

/** O desenho depende so do tamanho; `anima` liga e desliga o relogio. */
function LuvaAbertaSvg({ tamanho, anima }: { tamanho: number; anima: boolean }): React.JSX.Element {
  const prefixo = useId().replace(/:/g, '')
  const svg = useRef<SVGSVGElement>(null)
  useLayoutEffect(() => {
    const raiz = svg.current
    if (!raiz) return
    const partes = coletar(raiz)
    let chave = ''
    const pintar = (graus: number, salto: number): void => {
      const nova = graus.toFixed(2) + '|' + salto.toFixed(3)
      if (nova === chave) return // parada: nao redesenha a toa
      chave = nova
      aplicar(partes, prefixo, desenharLuva(tamanho, graus, salto))
    }
    if (!anima) {
      pintar(0, 0)
      return
    }
    const primeira = poseNoTempo(performance.now())
    pintar(primeira.graus, primeira.salto) // antes da primeira pintura da tela: sem piscar vazio
    return assinar((agora) => {
      const pose = poseNoTempo(agora)
      pintar(pose.graus, pose.salto)
      return msAteMexer(agora)
    })
  }, [tamanho, anima, prefixo])

  return (
    <svg ref={svg} viewBox="0 0 64 64" overflow="visible" shapeRendering="geometricPrecision" aria-hidden="true">
      <defs>
        {GRADIENTES.map((g) => (
          <linearGradient key={g.id} id={`${prefixo}${g.id}`} gradientUnits="userSpaceOnUse">
            {Array.from({ length: g.paradas }, (_, i) => (
              <stop key={i} />
            ))}
          </linearGradient>
        ))}
        <radialGradient id={`${prefixo}s`}>
          <stop offset="0" stopColor="#14161C" />
          <stop offset="1" stopColor="#14161C" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse data-sombra="" cy="59.5" fill={`url(#${prefixo}s)`} />
      <g data-contorno="" fill={TINTA} stroke={TINTA} strokeLinejoin="round">
        {Array.from({ length: SILHUETAS }, (_, i) => (
          <path key={i} />
        ))}
      </g>
      <g data-fina="" strokeOpacity="0.3" strokeLinejoin="round">
        {Array.from({ length: PECAS }, (_, i) => (
          <path key={i} />
        ))}
      </g>
    </svg>
  )
}

// ---- a luva fechada: o desenho em camadas do prototipo ----

function LuvaFechada(): React.JSX.Element {
  const prefixo = useId().replace(/:/g, '')
  const degrade = `${prefixo}g`
  const corpo = `${prefixo}f`
  const polegar = `${prefixo}t`
  return (
    <svg viewBox="0 0 64 64" overflow="visible" aria-hidden="true">
      <defs>
        <linearGradient id={degrade} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0.5" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#DDE2E7" />
        </linearGradient>
        {/* quatro nos dos dedos, o corpo do punho e o punho da luva */}
        <g id={corpo}>
          <circle cx="22" cy="29" r="5.6" />
          <circle cx="29.2" cy="27" r="5.6" />
          <circle cx="36.4" cy="27" r="5.6" />
          <circle cx="43.4" cy="29.2" r="5.6" />
          <rect x="16" y="28" width="33.5" height="23.5" rx="10" />
          <rect x="20" y="49" width="26" height="11.5" rx="4" />
        </g>
        <rect id={polegar} x="13.5" y="35.5" width="21" height="9" rx="4.5" transform="rotate(-8 24 40)" />
      </defs>
      <use href={`#${corpo}`} fill="none" stroke={TINTA} strokeWidth="5" strokeLinejoin="round" />
      <use href={`#${corpo}`} fill={`url(#${degrade})`} />
      <g fill="none" stroke={TINTA} strokeWidth="1.7" strokeLinecap="round" opacity="0.5">
        <path d="M25.6 31v5.5M32.8 29.8v6.5M40 31v5.5" />
        <path d="M20.5 52.6h25" />
      </g>
      <use href={`#${polegar}`} fill={`url(#${degrade})`} stroke={TINTA} strokeWidth="2.5" />
    </svg>
  )
}

export function Luvinha({ tamanho, forma, gira = false, respira = true, className }: Props): React.JSX.Element {
  const reduzido = useMovimentoReduzido()
  const anima = forma === 'aberta' && gira && !reduzido && tamanho > 16
  const classes = ['luvinha', forma === 'fechada' ? 'luvinha-fechada' : 'luvinha-aberta']
  if (forma === 'fechada' && respira && !reduzido) classes.push('luvinha-respira')
  if (className) classes.push(className)
  return (
    <span className={classes.join(' ')} style={{ width: tamanho, height: tamanho, ['--s' as string]: `${tamanho}px` }} aria-hidden="true">
      {forma === 'aberta' ? <LuvaAbertaSvg tamanho={tamanho} anima={anima} /> : <LuvaFechada />}
    </span>
  )
}

/**
 * A luvinha do app (topo): fechada quando ha quadro e todos dormem; aberta e girando quando algum esta acordado;
 * aberta e girando tambem sem quadro. O salvo no quadro so muda quando a lousa recarrega: o "dormiu" do main e o
 * "Acordar" da tela chegam na hora e valem mais (poseDaLuva.ts).
 */
export function LuvinhaDoApp({
  quadros,
  tamanho,
  className,
}: {
  quadros: readonly Pick<Quadro, 'id' | 'dormindo'>[]
  tamanho: number
  className?: string
}): React.JSX.Element {
  const [vivo, setVivo] = useState<ReadonlyMap<string, boolean>>(() => new Map())
  useEffect(() => {
    const marcar = (id: string, dormindo: boolean): void => setVivo((m) => new Map(m).set(id, dormindo))
    const pararDormiu = window.lousa.agentes.aoDormir((id) => marcar(id, true))
    const pararAcordou = aoAcordarAlguem((id) => marcar(id, false))
    return () => {
      pararDormiu()
      pararAcordou()
    }
  }, [])
  const pose = poseDaLuva(quadrosComSono(quadros, vivo))
  return <Luvinha tamanho={tamanho} forma={pose.forma} gira={pose.gira} {...(className ? { className } : {})} />
}
