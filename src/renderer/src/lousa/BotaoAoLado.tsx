// Outro quadro na mesma pasta, fora do time (A20): enquanto o agente e os colegas trabalham, o
// usuario abre um agente ou um terminal livre para evoluir ou pesquisar, sem linha e sem repasse.
// Desenho da foto aolado.png (F6b): um "+" redondo que aparece FORA do cartao, na borda direita, ao passar o
// mouse no quadro. O botao continua dentro do cabecalho no DOM; o CSS (quadro-cabecalho.css) o posiciona contra o
// .quadro-cartao, e o menu sai num portal sobre a lousa.
import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { TipoQuadro } from '../../../shared/model'
import { mensagemDe } from '../componentes/erro'
import { Icone } from '../componentes/Icone'
import { useFecharFora } from '../componentes/useFecharFora'

const LARGURA_MENU = 232

interface Props {
  rotulo: string
  aoAbrir(tipo: TipoQuadro): Promise<void>
}

export function BotaoAoLado({ rotulo, aoAbrir }: Props): React.JSX.Element {
  const [lugar, setLugar] = useState<{ x: number; y: number } | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const menu = useRef<HTMLDivElement>(null)
  const fechar = (): void => {
    setLugar(null)
    setErro(null)
  }
  useFecharFora(lugar !== null && !ocupado, menu, fechar)

  async function abrir(tipo: TipoQuadro): Promise<void> {
    setOcupado(true)
    try {
      await aoAbrir(tipo)
      fechar()
    } catch (e) {
      setErro(mensagemDe(e))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <>
      <button
        className={`botao-acao botao-ao-lado nodrag${lugar ? ' botao-ao-lado-aberto' : ''}`}
        title="Abrir outro agente ou terminal nesta pasta, fora do time: não mexe no trabalho deste quadro"
        aria-label={`Abrir outro quadro na pasta de ${rotulo}`}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          // a borda direita do menu fica um pouco antes da do botao, e ele desce embaixo do botao
          setLugar({ x: Math.min(r.right - LARGURA_MENU + 4, window.innerWidth - LARGURA_MENU - 8), y: r.bottom + 6 })
        }}
      >
        <Icone nome="mais" tamanho={16} />
      </button>
      {lugar &&
        createPortal(
          <div
            ref={menu}
            className="conta-menu menu-ao-lado"
            role="menu"
            style={{ left: Math.max(8, lugar.x), top: lugar.y, width: LARGURA_MENU }}
          >
            <p className="conta-menu-titulo">Abrir outro quadro nesta pasta</p>
            <button className="conta-menu-item" role="menuitem" disabled={ocupado} onClick={() => void abrir('agente')}>
              <Icone nome="robo" tamanho={16} />
              <span className="ao-lado-texto">
                <strong>Agente avulso</strong>
                <small>Mesma conta, mesma pasta</small>
              </span>
            </button>
            <button className="conta-menu-item" role="menuitem" disabled={ocupado} onClick={() => void abrir('terminal')}>
              <Icone nome="term" tamanho={16} />
              <span className="ao-lado-texto">
                <strong>Terminal PowerShell</strong>
                <small>Sem IA, só o terminal</small>
              </span>
            </button>
            {erro && (
              <p className="erro" role="alert">
                {erro}
              </p>
            )}
          </div>,
          document.body,
        )}
    </>
  )
}
