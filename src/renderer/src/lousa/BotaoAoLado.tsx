// Outro quadro na mesma pasta, fora do time (A20): enquanto o agente e os colegas trabalham, o
// usuario abre um agente ou um terminal livre para evoluir ou pesquisar, sem linha e sem repasse.
// Desenho da foto aolado.png (F6b): um "+" redondo que aparece FORA do cartao, na borda direita, ao passar o
// mouse no quadro. O botao continua dentro do cabecalho no DOM; o CSS (quadro-cabecalho.css) o posiciona contra o
// .quadro-cartao, e o menu sai num portal sobre a lousa.
import { useState } from 'react'
import { createPortal } from 'react-dom'
import type { TipoQuadro } from '../../../shared/model'
import { mensagemDe } from '../componentes/erro'
import { Icone } from '../componentes/Icone'
import { useMenuNoBotao } from '../componentes/useMenuNoBotao'

const LARGURA_MENU = 232

interface Props {
  rotulo: string
  aoAbrir(tipo: TipoQuadro): Promise<void>
}

export function BotaoAoLado({ rotulo, aoAbrir }: Props): React.JSX.Element {
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const { aberto, menu, estilo, abrir: abrirMenu, fechar } = useMenuNoBotao({ largura: LARGURA_MENU, lado: 'direita', vao: 6, preso: ocupado, aoFechar: () => setErro(null) })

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
        className={`botao-acao botao-ao-lado nodrag${aberto ? ' botao-ao-lado-aberto' : ''}`}
        title="Abrir outro agente ou terminal nesta pasta, fora do time: não mexe no trabalho deste quadro"
        aria-label={`Abrir outro quadro na pasta de ${rotulo}`}
        onClick={(e) => abrirMenu(e.currentTarget)}
      >
        <Icone nome="mais" tamanho={16} />
      </button>
      {aberto &&
        createPortal(
          <div
            ref={menu}
            className="conta-menu menu-ao-lado"
            role="menu"
            style={estilo}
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
