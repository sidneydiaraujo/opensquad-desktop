/*
 * Barra da selecao (T38.5, desenho "Opus, ux-ui, 05/12" na fatia 38). So o lado "contexto"; a IA e da F4.
 *
 *   sticky ×2            ┌ ● ▾ │ Aa Manuscrita ▾ ║ ⧉ ⤒ ⤓ 🗑 ┐   36 px de altura, padding 0 4 px, vidro num ::before
 *   forma ×1             ┌ ● ▾ ◌ ▾ │ ◇ ▾ │ Aa Leitura ▾ ║ ⧉ ⤒ ⤓ 🗑 ┐   botao 28×28, icone 18 px traco 1,75
 *   textos               ┌ Aa Mono ▾ │ M ▾ ║ ⧉ ⤒ ⤓ 🗑 ┐   12 px acima da caixa da selecao, tamanho de tela
 *
 * Estados: some arrastando; sem bloco na selecao nao aparece; com terminal junto vale so para os blocos.
 * Menus 6 px abaixo do botao; Esc ou clique fora fecha; setas andam; 1..9 e 0 escolhem a cor.
 */
import { NodeToolbar, Position } from '@xyflow/react'
import { useEffect, useRef, useState, type JSX, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { CORES, FORMAS, type Bloco, type Cor, type TipoForma } from '../../../../shared/blocos'
import type { CamposConteudo } from '../../../../shared/blocos/ops'
import { Icone } from '../../componentes/Icone'
import '../../estilos/barra-selecao.css'
import {
  andarMenu,
  corDaTecla,
  NOME_COR,
  NOME_FONTE,
  NOME_FORMA,
  NOME_TAMANHO,
  numeroDaCor,
  ORDEM_FONTES,
  resumoBarra,
  TAMANHOS,
  type ResumoBarra,
} from './barra'
import { caminhoForma } from './formas'
import { GrupoAgente } from './GrupoAgente'
import type { AcoesSelecao } from './useSelecaoBlocos'

/** Acima dos quadros, mesmo do selecionado (+1000 do React Flow). */
const Z_BARRA = 3000

type Menu = 'cor' | 'borda' | 'forma' | 'fonte' | 'tamanho'

interface Props {
  /** Os blocos selecionados (do documento). */
  blocos: Bloco[]
  /** Algum no selecionado esta sendo arrastado. */
  arrastando: boolean
  acoes: AcoesSelecao
}

/** Bolinha da cor: 16 px na cor do bloco; mista = metade de cada uma das duas primeiras. O anel (borda da forma)
 * e a mesma bolinha com o miolo vazado pela mascara do CSS. */
function Bolinha({ cores, anel = false }: { cores: Cor[]; anel?: boolean }): JSX.Element {
  const [a, b] = cores
  const fundo = b ? `conic-gradient(var(--bloco-${a}) 0 50%, var(--bloco-${b}) 0)` : `var(--bloco-${a})`
  return <span className={anel ? 'barra-anel' : 'barra-bolinha'} style={{ background: fundo }} />
}

/** A forma desenhada com o mesmo caminho do bloco (viewBox 24x16): nao e um icone do conjunto, vem da forma. */
function IconeForma({ forma, tamanho = 18 }: { forma: TipoForma; tamanho?: number }): JSX.Element {
  return (
    <svg width={tamanho} height={(tamanho * 16) / 24} viewBox="0 0 24 16" aria-hidden="true">
      <path d={caminhoForma(forma, 24, 16, 1)} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" />
    </svg>
  )
}

interface Item {
  chave: string
  rotulo: string
  atual: boolean
  conteudo: ReactNode
  escolher(): void
}

/** Popover de um controle: foca o item atual ao abrir, setas andam, Esc fecha e volta ao botao. */
function MenuBarra(p: { classe: string; itens: Item[]; fechar(): void; teclaExtra?(tecla: string): boolean }): JSX.Element {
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
        <button
          key={i.chave}
          type="button"
          aria-pressed={i.atual}
          className={i.atual ? 'atual' : undefined}
          title={i.rotulo}
          aria-label={i.rotulo}
          onClick={() => {
            i.escolher()
            p.fechar()
          }}
        >
          {i.conteudo}
        </button>
      ))}
    </div>
  )
}

/** Um controle que abre menu: o botao com o valor atual e a seta, e o menu embaixo quando aberto. */
function Controle(p: {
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
        <Icone nome="desce" tamanho={10} traco={2.5} />
      </button>
      {aberto && p.menu}
    </span>
  )
}

const Separador = ({ largo = false }: { largo?: boolean }): JSX.Element => (
  <span className={largo ? 'barra-sep barra-sep-largo' : 'barra-sep'} aria-hidden="true" />
)

function Acao(p: { titulo: string; classe?: string; fazer(): void; children: ReactNode }): JSX.Element {
  return (
    <button type="button" className={`barra-botao ${p.classe ?? ''}`} title={p.titulo} aria-label={p.titulo} onClick={p.fazer}>
      {p.children}
    </button>
  )
}

/** Itens de um menu de cores (cor do bloco ou da borda). */
function itensCor(atuais: Cor[], campo: 'cor' | 'borda', mudar: (c: CamposConteudo) => void): Item[] {
  return CORES.map((c, i) => ({
    chave: c,
    rotulo: `${NOME_COR[c]} (${numeroDaCor(i)})`,
    atual: atuais.length === 1 && atuais[0] === c,
    conteudo: (
      <>
        <span className="barra-bolinha" style={{ background: `var(--bloco-${c})` }} />
        <span className="barra-numero">{numeroDaCor(i)}</span>
      </>
    ),
    escolher: () => mudar({ [campo]: c }),
  }))
}

/** Fecha o menu num clique fora da barra e quando a selecao muda. */
function useMenuAberto(barra: RefObject<HTMLDivElement | null>, chaveSelecao: string) {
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

/** O que cada grupo de controles recebe. */
interface Grupo {
  r: ResumoBarra
  aberto: Menu | null
  abrir(m: Menu | null): void
  fechar(): void
  mudar(campos: CamposConteudo): void
}

/** Cor do bloco e, nas formas, cor da borda (anel). Teclas 1..9 e 0 com a fileira aberta. */
function GrupoCores({ r, aberto, abrir, fechar, mudar }: Grupo): JSX.Element {
  const porTecla = (campo: 'cor' | 'borda') => (tecla: string): boolean => {
    const c = corDaTecla(tecla)
    if (!c) return false
    mudar({ [campo]: c })
    fechar()
    return true
  }
  const comum = { aberto, abrir }
  return (
    <>
      {r.cores && (
        <span data-menu="cor">
          <Controle nome="cor" titulo="Cor" {...comum}
            menu={<MenuBarra classe="barra-menu-cores" itens={itensCor(r.cores, 'cor', mudar)} fechar={fechar} teclaExtra={porTecla('cor')} />}
          >
            <Bolinha cores={r.cores} />
          </Controle>
        </span>
      )}
      {r.bordas && (
        <span data-menu="borda">
          <Controle nome="borda" titulo="Cor da borda" {...comum}
            menu={<MenuBarra classe="barra-menu-cores" itens={itensCor(r.bordas, 'borda', mudar)} fechar={fechar} teclaExtra={porTecla('borda')} />}
          >
            <Bolinha cores={r.bordas} anel />
          </Controle>
        </span>
      )}
    </>
  )
}

function GrupoForma({ r, aberto, abrir, fechar, mudar }: Grupo): JSX.Element | null {
  const formas = r.formas
  if (!formas) return null
  const itens = FORMAS.map((f) => ({
    chave: f,
    rotulo: NOME_FORMA[f],
    atual: formas.length === 1 && formas[0] === f,
    conteudo: <IconeForma forma={f} tamanho={32} />,
    escolher: () => mudar({ forma: f }),
  }))
  return (
    <span data-menu="forma">
      <Separador />
      <Controle nome="forma" titulo="Forma" aberto={aberto} abrir={abrir}
        menu={<MenuBarra classe="barra-menu-formas" itens={itens} fechar={fechar} />}
      >
        <IconeForma forma={formas[0] ?? 'retangulo'} />
      </Controle>
    </span>
  )
}

/** Fonte (nome escrito na propria fonte) e, so com textos, o tamanho. */
function GrupoTexto({ r, aberto, abrir, fechar, mudar }: Grupo): JSX.Element {
  const unica = <T,>(v: T[] | null): T | null => (v?.length === 1 ? (v[0] ?? null) : null)
  const fonte = unica(r.fontes)
  const tamanho = unica(r.tamanhos)
  const itensFonte = ORDEM_FONTES.map((f) => ({
    chave: f,
    rotulo: NOME_FONTE[f],
    atual: fonte === f,
    conteudo: (<><span className={`fonte-${f}`}>{NOME_FONTE[f]}</span>{fonte === f && <Icone nome="check" tamanho={14} />}</>),
    escolher: () => mudar({ fonte: f }),
  }))
  const itensTamanho = TAMANHOS.map((t) => ({
    chave: t,
    rotulo: `Tamanho ${NOME_TAMANHO[t]}`,
    atual: tamanho === t,
    conteudo: (<><span>{NOME_TAMANHO[t]}</span>{tamanho === t && <Icone nome="check" tamanho={14} />}</>),
    escolher: () => mudar({ tamanho: t }),
  }))
  const comum = { aberto, abrir }
  return (
    <>
      {r.fontes && (
        <span data-menu="fonte">
          {(r.cores || r.formas) && <Separador />}
          <Controle nome="fonte" titulo="Fonte" classe="barra-fonte" {...comum}
            menu={<MenuBarra classe="barra-menu-fontes" itens={itensFonte} fechar={fechar} />}
          >
            <span className={fonte ? `barra-fonte-nome fonte-${fonte}` : 'barra-fonte-nome'}>Aa {fonte ? NOME_FONTE[fonte] : '—'}</span>
          </Controle>
        </span>
      )}
      {r.tamanhos && (
        <span data-menu="tamanho">
          <Separador />
          <Controle nome="tamanho" titulo="Tamanho do texto" classe="barra-fonte" {...comum}
            menu={<MenuBarra classe="barra-menu-fontes" itens={itensTamanho} fechar={fechar} />}
          >
            <span className="barra-fonte-nome">{tamanho ? NOME_TAMANHO[tamanho] : '—'}</span>
          </Controle>
        </span>
      )}
    </>
  )
}

/** Barra sobre a caixa dos blocos selecionados: tamanho de tela (NodeToolbar nao escala com o zoom). */
export function BarraSelecao({ blocos, arrastando, acoes }: Props): JSX.Element | null {
  const barra = useRef<HTMLDivElement>(null)
  const ids = blocos.map((b) => b.id)
  const [aberto, setAberto] = useMenuAberto(barra, ids.join(','))
  if (blocos.length === 0) return null
  const fechar = (): void => {
    const nome = aberto
    setAberto(null)
    // o foco volta ao botao que abriu o menu
    requestAnimationFrame(() => barra.current?.querySelector<HTMLElement>(`[data-menu="${nome}"] .barra-controle`)?.focus())
  }
  const grupo: Grupo = { r: resumoBarra(blocos), aberto, abrir: setAberto, fechar, mudar: acoes.mudar }
  return (
    // os blocos moram em z negativo (abaixo dos quadros); a barra herdaria isso e ficaria atras de um terminal
    <NodeToolbar nodeId={ids} isVisible={!arrastando} position={Position.Top} offset={12} align="center" style={{ zIndex: Z_BARRA }}>
      <div className="barra-selecao nodrag nopan" role="toolbar" aria-label="Blocos selecionados" ref={barra}>
        <GrupoCores {...grupo} />
        <GrupoForma {...grupo} />
        <GrupoTexto {...grupo} />
        <Separador largo />
        <Acao titulo="Duplicar (Ctrl+D)" fazer={acoes.duplicar}><Icone nome="copia" /></Acao>
        <Acao titulo="Trazer para a frente" fazer={acoes.frente}><Icone nome="frente" /></Acao>
        <Acao titulo="Mandar para trás" fazer={acoes.tras}><Icone nome="tras" /></Acao>
        <Acao titulo="Apagar (Delete)" classe="barra-apagar" fazer={acoes.apagar}><Icone nome="lixo" /></Acao>
        <Separador />
        <GrupoAgente ids={ids} abrirAgente={acoes.abrirAgente} />
      </div>
    </NodeToolbar>
  )
}
