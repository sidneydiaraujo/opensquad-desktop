import { useEffect, useLayoutEffect, useRef, useState, type JSX, type KeyboardEvent as TeclaReact, type RefObject } from 'react'
import { CORES, LIMITES_BLOCOS, type Conector } from '../../../../shared/blocos'
import type { CamposConector } from '../../../../shared/blocos/ops'
import { Icone } from '../../componentes/Icone'
import type { NomeIcone } from '../../componentes/icones'
import { camposInvertidos } from '../esquema/ligar'
import { NOME_COR } from './barra'
import { DesenhoDaPonta } from './DefsPontas'
import { ESPESSURAS_MENU, ESTILOS, LETRAS_ROTULO, PONTAS, TRACOS, camposDaPonta, pontaDaSeta } from './opcoesConector'
import '../../estilos/barra-selecao.css'
import '../../estilos/menu-conector.css'
import '../../estilos/time.css'

export interface PedidoMenuConector {
  id: string
  x: number // posicao do clique na tela
  y: number
  /** Duplo clique: o menu ja abre no campo do rotulo. */
  escrevendo: boolean
}

interface Props {
  conector: Conector
  x: number
  y: number
  escrevendo: boolean
  aoMudar(campos: CamposConector): void
  aoApagar(): void
  /** Encaixar um bloco no meio: so em seta entre dois blocos. */
  aoInserir?(): void
  aoFechar(): void
}

/** Tipo da linha na ordem da foto (curva, degrau, reta); o nome vem de ESTILOS, o desenho dos icones do conjunto. */
const ICONE_TIPO: Record<Conector['estilo'], NomeIcone> = { curvo: 'curva', cotovelo: 'cotovelo', reto: 'reta' }
const TIPOS: ReadonlyArray<Escolha<Conector['estilo']>> = (['curvo', 'cotovelo', 'reto'] as const).flatMap((valor) => {
  const e = ESTILOS.find((x) => x.valor === valor)
  return e ? [{ valor, nome: e.nome, icone: ICONE_TIPO[valor] }] : []
})

/** Cada lado da seta escolhe a ponta dele, pelo desenho (Fatia 53). */
const pontas = (qual: 'de' | 'para') => PONTAS.map((p) => ({ ...p, desenho: <DesenhoDaPonta ponta={p.valor} qual={qual} /> }))
const COMECO = pontas('de')
const FIM = pontas('para')

/** Fecha com Esc ou com um clique fora da caixa (como o MenuLinha do time). */
function useFecharFora(aoFechar: () => void) {
  const caixa = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const fora = (e: MouseEvent): void => {
      if (!caixa.current?.contains(e.target as Node)) aoFechar()
    }
    const esc = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape' || (e.target as Element | null)?.tagName === 'INPUT') return
      // o primeiro Esc fecha so o menu: a seta continua escolhida, com as alcas a vista (Fatia 49)
      e.stopPropagation()
      aoFechar()
    }
    document.addEventListener('mousedown', fora)
    document.addEventListener('keydown', esc, true)
    return () => {
      document.removeEventListener('mousedown', fora)
      document.removeEventListener('keydown', esc, true)
    }
  }, [aoFechar])
  return caixa
}

/** Vao entre o clique e o menu, para ele nao cobrir a alca de curvar; e entre o menu e a borda da janela. */
const VAO = 16

/** O menu sempre inteiro dentro da janela: perto do rodape ou da direita, ele abre para o outro lado do clique. */
function useCaberNaJanela(caixa: RefObject<HTMLDivElement | null>, x: number, y: number): { left: number; top: number } {
  const [lugar, setLugar] = useState({ left: x + VAO, top: y + VAO })
  useLayoutEffect(() => {
    const r = caixa.current?.getBoundingClientRect()
    if (!r) return
    const eixo = (p: number, tamanho: number, janela: number): number =>
      p + VAO + tamanho + VAO / 2 <= janela ? p + VAO : Math.max(VAO / 2, Math.min(p - VAO - tamanho, janela - tamanho - VAO / 2))
    setLugar({ left: eixo(x, r.width, window.innerWidth), top: eixo(y, r.height, window.innerHeight) })
  }, [caixa, x, y])
  return lugar
}

/** Uma escolha de um segmento: o nome (title e, nos icones, texto so para leitor de tela) e o desenho opcional. */
interface Escolha<T extends string> {
  valor: T
  nome: string
  /** Texto na pilula; sem ele o botao mostra so o icone. */
  texto?: string
  icone?: NomeIcone
  desenho?: JSX.Element
}

/** Linha do menu como na foto: rotulo cinza a esquerda e, a direita, as escolhas numa pilula cinza (a atual em branco). */
function Linha<T extends string>(p: { rotulo: string; grupo: string; escolhas: ReadonlyArray<Escolha<T>>; atual: T; escolher(v: T): void }) {
  return (
    <div className="menu-conector-grupo" role="group" aria-label={p.grupo}>
      <span className="menu-conector-nome">{p.rotulo}</span>
      <span className="menu-conector-fila">
        {p.escolhas.map((o) => (
          <button
            key={o.valor}
            type="button"
            role="menuitemradio"
            aria-checked={o.valor === p.atual}
            title={o.nome}
            className={`menu-conector-opcao${o.valor === p.atual ? ' atual' : ''}${o.icone || o.desenho ? ' so-icone' : ''}`}
            onClick={() => p.escolher(o.valor)}
          >
            {o.icone && <Icone nome={o.icone} tamanho={16} />}
            {o.desenho}
            {o.icone || o.desenho ? <span className="menu-conector-so-leitor">{o.nome}</span> : o.texto ?? o.nome}
          </button>
        ))}
      </span>
    </div>
  )
}

/** Campo do rotulo: Enter guarda (vazio apaga), Esc cancela. */
function CampoRotulo(p: { inicial: string; guardar(texto: string): void; cancelar(): void }): JSX.Element {
  const [texto, setTexto] = useState(p.inicial)
  const tecla = (e: TeclaReact<HTMLInputElement>): void => {
    if (e.key === 'Enter') p.guardar(texto)
    else if (e.key !== 'Escape') return
    else p.cancelar()
    // o Esc do campo nao fecha o menu inteiro (o ouvinte do documento nao o ve)
    e.preventDefault()
    e.stopPropagation()
  }
  return (
    <input
      className="menu-conector-campo"
      aria-label="Rótulo da linha"
      placeholder="Rótulo (vazio apaga)"
      autoFocus
      maxLength={LIMITES_BLOCOS.letras.rotulo}
      value={texto}
      onChange={(e) => setTexto(e.target.value)}
      onKeyDown={tecla}
    />
  )
}

/** Menu da linha do conector (T39.5): estilo, seta, traco, cor, rotulo e apagar. Cada item manda uma op. */
export function MenuConector({ conector: c, x, y, escrevendo, aoMudar, aoApagar, aoInserir, aoFechar }: Props): JSX.Element {
  const caixa = useFecharFora(aoFechar)
  const [campo, setCampo] = useState(escrevendo)
  const lugar = useCaberNaJanela(caixa, x, y)
  // aberto pelo duplo clique: cancelar o campo fecha o menu; aberto pelo clique, volta aos itens
  const invertida = camposInvertidos(c)
  const cancelar = escrevendo ? aoFechar : () => setCampo(false)
  return (
    <div ref={caixa} className="conta-menu menu-conector" role="menu" aria-label="Linha" style={lugar}>
      <Linha rotulo="Tipo" grupo="Estilo" escolhas={TIPOS} atual={c.estilo} escolher={(estilo) => aoMudar({ estilo })} />
      <Linha rotulo="Traço" grupo="Traço" escolhas={TRACOS} atual={c.traco} escolher={(traco) => aoMudar({ traco })} />
      <Linha rotulo="Espessura" grupo="Espessura" escolhas={ESPESSURAS_MENU} atual={c.espessura ?? 'media'} escolher={(espessura) => aoMudar({ espessura })} />
      <Linha rotulo="Começo" grupo="Começo" escolhas={COMECO} atual={pontaDaSeta(c, 'de')} escolher={(p) => aoMudar(camposDaPonta(c, 'de', p))} />
      <Linha rotulo="Fim" grupo="Fim" escolhas={FIM} atual={pontaDaSeta(c, 'para')} escolher={(p) => aoMudar(camposDaPonta(c, 'para', p))} />
      <div className="menu-conector-grupo" role="group" aria-label="Cor">
        <span className="menu-conector-nome">Cor</span>
        <span className="menu-conector-cores">
          {CORES.map((cor) => (
            <button
              key={cor}
              type="button"
              role="menuitemradio"
              aria-checked={cor === c.cor}
              aria-label={NOME_COR[cor]}
              title={NOME_COR[cor]}
              className={`menu-conector-cor${cor === c.cor ? ' atual' : ''}`}
              onClick={() => aoMudar({ cor })}
            >
              <span className="barra-bolinha" style={{ background: `var(--bloco-${cor})`, boxShadow: `inset 0 0 0 1.5px var(--bloco-contorno-${cor})` }} />
            </button>
          ))}
        </span>
      </div>
      <hr className="menu-linha-divisa" />
      {campo ? (
        <CampoRotulo
          inicial={c.rotulo ?? ''}
          guardar={(rotulo) => {
            aoMudar({ rotulo })
            aoFechar()
          }}
          cancelar={cancelar}
        />
      ) : (
        <button type="button" className="conta-menu-item" role="menuitem" onClick={() => setCampo(true)}>
          <Icone nome="lapis" tamanho={14} /> Escrever rótulo
        </button>
      )}
      {c.rotulo && !campo && (
        <Linha rotulo="Letra" grupo="Letra do rótulo" escolhas={LETRAS_ROTULO} atual={c.letra ?? 'p'} escolher={(letra) => aoMudar({ letra })} />
      )}
      {invertida && (
        <button type="button" className="conta-menu-item" role="menuitem" onClick={() => aoMudar(invertida)}>
          <Icone nome="troca" tamanho={14} /> Inverter a seta
        </button>
      )}
      {aoInserir && (
        <button type="button" className="conta-menu-item" role="menuitem" onClick={aoInserir}>
          <Icone nome="mais" tamanho={14} /> Bloco no meio
        </button>
      )}
      {c.dobra && (
        <button type="button" className="conta-menu-item" role="menuitem" onClick={() => aoMudar({ dobra: null })}>
          <Icone nome="reta" tamanho={14} /> Endireitar
        </button>
      )}
      <button type="button" className="conta-menu-item menu-linha-remover" role="menuitem" onClick={aoApagar}>
        <Icone nome="lixo" tamanho={14} /> Apagar linha
      </button>
    </div>
  )
}
