// Topo em tres ilhas flutuando por cima da lousa (F7, foto inicio.png): a esquerda, a luvinha, o nome e o
// chip da pasta; no centro, a ilha dos contadores e do uso das contas (Ilha.tsx); a direita, a busca (Ctrl K),
// a atualizacao e a engrenagem das contas e configuracoes. A versao fica no texto da tela (o smoke procura).
import { useCallback, useEffect, useState } from 'react'
import type { Ligacao, Quadro, Repo } from '../../../shared/model'
import { Icone } from '../componentes/Icone'
import '../estilos/topo.css'
import { ultimoQuadro } from '../lousa/alvos'
import { aoPedirFoco } from '../lousa/foco'
import { AvisoAtualizacao } from './AvisoAtualizacao'
import { Ilha } from './Ilha'
import { pastaDoChip } from './ilhaResumo'
import { PainelContas } from './PainelContas'
import type { Contas } from './useContas'

interface Props {
  contas: Contas
  versao: string
  /** Dica do mouse na versao: o motor por baixo (D45). */
  motor: string
  /** Na ordem da lousa: o "esperando" enquadra um por vez (T8.2). */
  quadros: Quadro[]
  /** O projeto e o time de cada pronto (A26). */
  repos: Repo[]
  ligacoes: Ligacao[]
  /** A busca da ilha da direita abre a paleta (o mesmo do Ctrl K). */
  aoAbrirPaleta(): void
}

/** O quadro em foco para o chip da pasta: o ultimo tocado ou o enquadrado pela barra, pela notificacao etc. */
function useQuadroEmFoco(): string | null {
  const [foco, setFoco] = useState<string | null>(null)
  useEffect(() => {
    // depois do clique: quem guarda o ultimo tocado (useUltimoQuadro) ouve o mesmo evento
    const tocou = (): void => void setTimeout(() => setFoco(ultimoQuadro()), 0)
    window.addEventListener('pointerdown', tocou, true)
    const parar = aoPedirFoco(setFoco)
    return () => {
      window.removeEventListener('pointerdown', tocou, true)
      parar()
    }
  }, [])
  return foco
}

export function BarraTopo({ contas, versao, motor, quadros, repos, ligacoes, aoAbrirPaleta }: Props): React.JSX.Element {
  const [painel, setPainel] = useState(false)
  const fecharPainel = useCallback(() => setPainel(false), [])
  const foco = useQuadroEmFoco()
  const pasta = pastaDoChip(quadros, repos, foco)

  return (
    <header className="topo">
      <div className="ilha topo-marca-ilha" title={motor}>
        <Icone nome="mao" tamanho={24} className="topo-luva" />
        <span className="topo-marca">Mãozinha</span>
        {/* o smoke procura "Sidi v<versao>" no texto da tela: fica para o leitor de tela, fora da vista */}
        <span className="topo-versao topo-leitor">{versao}</span>
        {pasta && (
          <span className="topo-pasta" title="Pasta do quadro em foco">
            <Icone nome="pasta" tamanho={15} />
            {pasta}
          </span>
        )}
      </div>

      <Ilha contas={contas} quadros={quadros} repos={repos} ligacoes={ligacoes} />

      <div className="ilha topo-direita">
        <button className="topo-busca" onClick={aoAbrirPaleta} title="Buscar quadro, pasta, arquivo ou comando">
          <Icone nome="busca" tamanho={16} />
          Buscar ou comandar
          <kbd>Ctrl K</kbd>
        </button>
        <AvisoAtualizacao />
        <button
          className="topo-engrenagem ilha-bt-ic"
          title="Contas e configurações"
          aria-label="Contas e configurações"
          aria-expanded={painel}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setPainel((p) => !p)}
        >
          <Icone nome="ajustes" />
        </button>
      </div>
      {painel && <PainelContas contas={contas} aoFechar={fecharPainel} />}
    </header>
  )
}
