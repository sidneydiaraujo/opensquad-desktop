import { useEffect, useRef, useState, type JSX, type KeyboardEvent as TeclaReact } from 'react'
import { CORES, LIMITES_BLOCOS, type Conector } from '../../../../shared/blocos'
import type { CamposConector } from '../../../../shared/blocos/ops'
import { NOME_COR } from './barra'
import { ESTILOS, SETAS, TRACOS } from './opcoesConector'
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
  aoFechar(): void
}

/** Fecha com Esc ou com um clique fora da caixa (como o MenuLinha do time). */
function useFecharFora(aoFechar: () => void) {
  const caixa = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const fora = (e: MouseEvent): void => {
      if (!caixa.current?.contains(e.target as Node)) aoFechar()
    }
    const esc = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') aoFechar()
    }
    document.addEventListener('mousedown', fora)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', fora)
      document.removeEventListener('keydown', esc)
    }
  }, [aoFechar])
  return caixa
}

/** Uma fileira de escolhas (estilo, seta, traco): a atual fica marcada. */
function Fila<T extends string>(p: { titulo: string; opcoes: ReadonlyArray<{ valor: T; nome: string }>; atual: T; escolher(v: T): void }) {
  return (
    <div className="menu-conector-grupo" role="group" aria-label={p.titulo}>
      <span className="menu-conector-nome">{p.titulo}</span>
      <span className="menu-conector-fila">
        {p.opcoes.map((o) => (
          <button
            key={o.valor}
            type="button"
            role="menuitemradio"
            aria-checked={o.valor === p.atual}
            className={`menu-conector-opcao${o.valor === p.atual ? ' atual' : ''}`}
            onClick={() => p.escolher(o.valor)}
          >
            {o.nome}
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
export function MenuConector({ conector: c, x, y, escrevendo, aoMudar, aoApagar, aoFechar }: Props): JSX.Element {
  const caixa = useFecharFora(aoFechar)
  const [campo, setCampo] = useState(escrevendo)
  // aberto pelo duplo clique: cancelar o campo fecha o menu; aberto pelo clique, volta aos itens
  const cancelar = escrevendo ? aoFechar : () => setCampo(false)
  return (
    <div ref={caixa} className="conta-menu menu-conector" role="menu" aria-label="Linha" style={{ left: x, top: y }}>
      <Fila titulo="Estilo" opcoes={ESTILOS} atual={c.estilo} escolher={(estilo) => aoMudar({ estilo })} />
      <Fila titulo="Seta" opcoes={SETAS} atual={c.setas} escolher={(setas) => aoMudar({ setas })} />
      <Fila titulo="Traço" opcoes={TRACOS} atual={c.traco} escolher={(traco) => aoMudar({ traco })} />
      <div className="menu-conector-grupo" role="group" aria-label="Cor">
        <span className="menu-conector-nome">Cor</span>
        <span className="menu-conector-fila">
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
              <span className="barra-bolinha" style={{ background: `var(--bloco-${cor})` }} />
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
          ✎ Escrever rótulo
        </button>
      )}
      <button type="button" className="conta-menu-item menu-linha-remover" role="menuitem" onClick={aoApagar}>
        × Apagar linha
      </button>
    </div>
  )
}
