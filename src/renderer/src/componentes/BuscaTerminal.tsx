import type { IMarker, Terminal } from '@xterm/xterm'
import { useEffect, useRef, useState } from 'react'
import { Icone } from './Icone'
import { acharOcorrencias, vizinha, type Ocorrencia } from './procurar'

interface Props {
  term: Terminal
  aoFechar(): void
}

function linhasDo(term: Terminal): string[] {
  const buffer = term.buffer.active
  const linhas: string[] = []
  for (let i = 0; i < buffer.length; i++) linhas.push(buffer.getLine(i)?.translateToString(true) ?? '')
  return linhas
}

/** Seleciona a ocorrencia e rola para ela ficar no meio da tela. */
function mostrar(term: Terminal, o: Ocorrencia, tamanho: number): void {
  term.select(o.coluna, o.linha, tamanho)
  term.scrollToLine(Math.max(0, o.linha - Math.floor(term.rows / 2)))
}

/**
 * Contorno do achado (foto buscaterm.png): uma decoracao do xterm sobre as celulas da ocorrencia, desenhada pelo
 * CSS (.busca-achado em terminal.css). Devolve o marcador: descartar o marcador leva a decoracao junto.
 */
function contornar(term: Terminal, o: Ocorrencia, tamanho: number): IMarker | undefined {
  const buffer = term.buffer.active
  const marcador = term.registerMarker(o.linha - (buffer.baseY + buffer.cursorY))
  if (!marcador) return undefined
  const decoracao = term.registerDecoration({ marker: marcador, x: o.coluna, width: tamanho, layer: 'top' })
  decoracao?.onRender((el) => el.classList.add('busca-achado'))
  return marcador
}

/**
 * Ctrl+F no terminal (T12.2): procura no historico (ate 10 mil linhas). Comeca pela mais nova
 * (a de baixo); Enter sobe para a anterior, Shift+Enter desce (T24.2, D32), Esc fecha e devolve o foco ao terminal.
 */
export function BuscaTerminal({ term, aoFechar }: Props): React.JSX.Element {
  const [texto, setTexto] = useState('')
  const [achadas, setAchadas] = useState<Ocorrencia[]>([])
  const [atual, setAtual] = useState(-1)
  const campo = useRef<HTMLInputElement>(null)
  const contorno = useRef<IMarker | undefined>(undefined)

  useEffect(() => {
    campo.current?.focus()
    return () => contorno.current?.dispose()
  }, [])

  /** Seleciona o achado, rola ate ele e troca o contorno de lugar. */
  function destacar(o: Ocorrencia | undefined, tamanho: number): void {
    contorno.current?.dispose()
    contorno.current = undefined
    if (!o) {
      term.clearSelection()
      return
    }
    mostrar(term, o, tamanho)
    contorno.current = contornar(term, o, tamanho)
  }

  function procurar(novo: string): void {
    setTexto(novo)
    const lista = acharOcorrencias(linhasDo(term), novo)
    setAchadas(lista)
    const ultima = lista.length - 1
    setAtual(ultima)
    destacar(lista[ultima], novo.length)
  }

  function andar(passo: 1 | -1): void {
    const i = vizinha(achadas.length, atual, passo)
    const o = achadas[i]
    if (!o) return
    setAtual(i)
    destacar(o, texto.length)
  }

  function fechar(): void {
    contorno.current?.dispose()
    term.clearSelection()
    aoFechar()
    term.focus()
  }

  return (
    <div className="busca-terminal nodrag" role="search">
      <input
        ref={campo}
        value={texto}
        placeholder="Procurar no terminal"
        aria-label="Procurar no terminal"
        onChange={(e) => procurar(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') fechar()
          else if (e.key === 'Enter') andar(e.shiftKey ? 1 : -1) // Enter sobe (mais antigo), T24.2
          else return
          e.preventDefault()
        }}
      />
      <span className="busca-contagem">{texto ? `${achadas.length ? atual + 1 : 0} de ${achadas.length}` : ''}</span>
      <button className="busca-botao" title="Resultado anterior (Enter)" aria-label="Resultado anterior" onClick={() => andar(-1)}>
        <Icone nome="cima" tamanho={14} />
      </button>
      <button className="busca-botao" title="Próximo resultado (Shift+Enter)" aria-label="Próximo resultado" onClick={() => andar(1)}>
        <Icone nome="desce" tamanho={14} />
      </button>
      <button className="busca-botao" title="Fechar (Esc)" aria-label="Fechar a busca" onClick={fechar}>
        <Icone nome="x" tamanho={14} />
      </button>
    </div>
  )
}
