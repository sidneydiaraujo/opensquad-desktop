/*
 * Pecas da barra da selecao (T38.5, F15b): bolinha de cor, icone da forma, popover com setas, botao que abre menu,
 * separador e botao de acao. A montagem esta em BarraSelecao.tsx e os grupos de controles em BarraGrupos.tsx.
 */
import { Fragment, useEffect, useRef, useState, type JSX, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { CORES, type Cor, type TipoForma } from '../../../../shared/blocos'
import type { CamposConteudo } from '../../../../shared/blocos/ops'
import { andarMenu, NOME_COR, numeroDaCor, type ResumoBarra } from './barra'
import { caminhoForma } from './formas'

export type Menu = 'cor' | 'borda' | 'contorno' | 'setas' | 'forma' | 'fonte' | 'tamanho' | 'alinhar' | 'arrumar' | 'etiqueta' | 'mais'

/** O que cada grupo de controles recebe. */
export interface Grupo {
  r: ResumoBarra
  aberto: Menu | null
  abrir(m: Menu | null): void
  fechar(): void
  mudar(campos: CamposConteudo): void
}

/** Bolinha da cor: 16 px na cor do bloco; mista = metade de cada uma das duas primeiras. O anel (borda da forma)
 * e a mesma bolinha com o miolo vazado pela mascara do CSS. */
export function Bolinha({ cores, anel = false }: { cores: Cor[]; anel?: boolean }): JSX.Element {
  const [a, b] = cores
  const fundo = b ? `conic-gradient(var(--bloco-${a}) 0 50%, var(--bloco-${b}) 0)` : `var(--bloco-${a})`
  return <span className={anel ? 'barra-anel' : 'barra-bolinha'} style={{ background: fundo }} />
}

/** A forma desenhada com o mesmo caminho do bloco (viewBox 24x16): nao e um icone do conjunto, vem da forma. */
export function IconeForma({ forma, tamanho = 18 }: { forma: TipoForma; tamanho?: number }): JSX.Element {
  return (
    <svg width={tamanho} height={(tamanho * 16) / 24} viewBox="0 0 24 16" aria-hidden="true">
      <path d={caminhoForma(forma, 24, 16, 1)} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" />
    </svg>
  )
}

export interface Item {
  chave: string
  rotulo: string
  atual: boolean
  conteudo: ReactNode
  classe?: string
  /** O que vem antes dele no menu (o nome de um pedaco). */
  antes?: ReactNode
  escolher(): void
}

/** Popover de um controle: foca o item atual ao abrir, setas andam, Esc fecha e volta ao botao. */
export function MenuBarra(p: { classe: string; itens: Item[]; fechar(): void; teclaExtra?(tecla: string): boolean }): JSX.Element {
  const caixa = useRef<HTMLDivElement>(null)
  // o item atual ao abrir: e nele que o foco cai
  const inicial = useRef(Math.max(0, p.itens.findIndex((i) => i.atual)))
  useEffect(() => {
    caixa.current?.querySelectorAll('button')[inicial.current]?.focus()
  }, [])
  const tecla = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      p.fechar()
      return
    }
    if (p.teclaExtra?.(e.key)) {
      e.preventDefault()
      return
    }
    const lista = [...(caixa.current?.querySelectorAll('button') ?? [])]
    const proximo = andarMenu(lista.indexOf(document.activeElement as HTMLButtonElement), lista.length, e.key)
    if (proximo === null) return
    e.preventDefault()
    lista[proximo]?.focus()
  }
  return (
    <div className={`barra-menu ${p.classe}`} role="group" ref={caixa} onKeyDown={tecla}>
      {p.itens.map((i) => (
        <Fragment key={i.chave}>
          {i.antes}
          <button
            type="button"
            aria-pressed={i.atual}
            className={[i.classe, i.atual && 'atual'].filter(Boolean).join(' ') || undefined}
            title={i.rotulo}
            aria-label={i.rotulo}
            onClick={() => {
              i.escolher()
              p.fechar()
            }}
          >
            {i.conteudo}
          </button>
        </Fragment>
      ))}
    </div>
  )
}

/** Um controle que abre menu: o botao com o valor atual e o menu embaixo quando aberto. */
export function Controle(p: {
  nome: Menu
  titulo: string
  aberto: Menu | null
  abrir(m: Menu | null): void
  children: ReactNode
  menu: ReactNode
  classe?: string
}): JSX.Element {
  const aberto = p.aberto === p.nome
  return (
    <span className="barra-item">
      <button
        type="button"
        className={`barra-botao barra-controle ${p.classe ?? ''}`}
        title={p.titulo}
        aria-label={p.titulo}
        aria-haspopup="true"
        aria-expanded={aberto}
        onClick={() => p.abrir(aberto ? null : p.nome)}
      >
        {p.children}
      </button>
      {aberto && p.menu}
    </span>
  )
}

export const Separador = (): JSX.Element => <span className="barra-sep" aria-hidden="true" />

export function Acao(p: { titulo: string; classe?: string; fazer(): void; children: ReactNode }): JSX.Element {
  return (
    <button type="button" className={`barra-botao ${p.classe ?? ''}`} title={p.titulo} aria-label={p.titulo} onClick={p.fazer}>
      {p.children}
    </button>
  )
}

/** Itens de um menu de cores (cor do bloco ou da borda). */
export function itensCor(atuais: Cor[], campo: 'cor' | 'borda', mudar: (c: CamposConteudo) => void): Item[] {
  return CORES.map((c, i) => ({
    chave: c,
    rotulo: `${NOME_COR[c]} (${numeroDaCor(i)})`,
    atual: atuais.length === 1 && atuais[0] === c,
    conteudo: (
      <>
        <span className="barra-bolinha" style={{ background: `var(--bloco-${c})`, boxShadow: `inset 0 0 0 1.5px var(--bloco-contorno-${c})` }} />
        <span className="barra-numero">{numeroDaCor(i)}</span>
      </>
    ),
    escolher: () => mudar({ [campo]: c }),
  }))
}

/** Fecha o menu num clique fora da barra e quando a selecao muda. */
export function useMenuAberto(barra: RefObject<HTMLDivElement | null>, chaveSelecao: string) {
  const [aberto, setAberto] = useState<Menu | null>(null)
  useEffect(() => setAberto(null), [chaveSelecao])
  useEffect(() => {
    if (!aberto) return
    const fora = (e: PointerEvent): void => {
      if (!barra.current?.contains(e.target as Node)) setAberto(null)
    }
    document.addEventListener('pointerdown', fora, true)
    return () => document.removeEventListener('pointerdown', fora, true)
  }, [aberto, barra])
  return [aberto, setAberto] as const
}
