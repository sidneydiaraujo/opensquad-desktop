// Topo em tres ilhas flutuando por cima da lousa (F7, foto inicio.png): a esquerda, a luvinha e o nome; no
// centro, a ilha dos contadores com a tag do uso das contas PRO ao lado (Ilha.tsx, TagUsoPro.tsx); a direita, a busca (Ctrl K),
// a atualizacao e a engrenagem que abre a janela de Configuracoes (config/JanelaConfig.tsx). A versao fica no texto da tela (o smoke procura).
import { useEffect, useState } from 'react'
import type { Ligacao, Quadro, Repo } from '../../../shared/model'
import { useNaTela } from '../ambiente/ambiente'
import { Icone } from '../componentes/Icone'
import { LuvinhaDoApp } from '../componentes/Luvinha'
import '../estilos/topo.css'
import { ultimoQuadro } from '../lousa/alvos'
import { aoPedirFoco } from '../lousa/foco'
import { AvisoAtualizacao } from './AvisoAtualizacao'
import { Avisos, type AvisosProps } from './Avisos'
import { Ilha } from './Ilha'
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
  /** A engrenagem abre a janela de Configuracoes (F9a; o App a monta). */
  aoAbrirConfig(): void
}

/** O quadro em foco para os avisos: o ultimo tocado ou o enquadrado pela barra, pela notificacao etc. */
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

function AvisosDoFoco(p: Omit<AvisosProps, 'foco'>): React.JSX.Element {
  return <Avisos {...p} foco={useQuadroEmFoco()} />
}

export function BarraTopo({
  contas,
  versao,
  motor,
  quadros,
  repos,
  ligacoes,
  aoAbrirPaleta,
  aoAbrirConfig,
}: Props): React.JSX.Element {
  const naTela = useNaTela()

  return (
    <header className="topo">
      {/* o smoke procura "Sidi v<versao>" no texto da tela: fica para o leitor de tela, fora da vista */}
      <span className="topo-versao topo-leitor">{versao}</span>
      {naTela('marca') && (
        <div className="ilha topo-marca-ilha" title={motor} data-sobre-lousa>
          <LuvinhaDoApp quadros={quadros} tamanho={30} className="topo-luva" />
          <span className="topo-marca">Mãozinha</span>
        </div>
      )}

      <Ilha contas={contas} quadros={quadros} repos={repos} ligacoes={ligacoes} />

      <div className="ilha topo-direita" data-sobre-lousa>
        {naTela('busca') && (
          <button className="topo-busca" onClick={aoAbrirPaleta} title="Buscar quadro, pasta, arquivo ou comando">
            <Icone nome="busca" tamanho={16} />
            Buscar ou comandar
            <kbd>Ctrl K</kbd>
          </button>
        )}
        {naTela('avisos') && <AvisosDoFoco quadros={quadros} ligacoes={ligacoes} perfis={contas.perfis} />}
        {naTela('atualizacao') && <AvisoAtualizacao />}
        {naTela('engrenagem') && <button
          className="topo-engrenagem ilha-bt-ic"
          title="Configurações (Ctrl+,)"
          aria-label="Contas e configurações"
          aria-haspopup="dialog"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={aoAbrirConfig}
        >
          <Icone nome="ajustes" />
        </button>}
      </div>
    </header>
  )
}
