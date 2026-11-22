// Lateral do app (D48): abas "Pastas" (arvore, T7.3) e "Historico" (terminais da sessao).
// As duas ficam montadas; a escondida continua acompanhando. Recolhida (A32), vira uma faixa fina
// com "›" e a lousa ganha a largura; a arvore guarda o que estava aberto.
import { useEffect, useState } from 'react'
import type { PerfilComConta, Quadro, Repo } from '../../../shared/model'
import { Explorador, type Selecao } from '../explorador/Explorador'
import { AbasLateral, type AbaLateral } from './AbasLateral'
import { Historico } from './Historico'
import { aoAlternarLateral, gravarRecolhida, lerRecolhida } from './recolher'

interface Props {
  repos: Repo[]
  quadros: Quadro[]
  perfis: PerfilComConta[]
  selecionado: Selecao | null
  aviso: string | null
  aoAbrir(repoId: string, relativo: string): void
}

function useRecolhida(): [boolean, (valor: boolean) => void] {
  const [recolhida, setRecolhida] = useState(lerRecolhida)
  const mudar = (valor: boolean): void => {
    setRecolhida(valor)
    gravarRecolhida(valor)
  }
  useEffect(
    () =>
      aoAlternarLateral(() =>
        setRecolhida((atual) => {
          gravarRecolhida(!atual)
          return !atual
        }),
      ),
    [],
  )
  return [recolhida, mudar]
}

export function Lateral(p: Props): React.JSX.Element {
  const [aba, setAba] = useState<AbaLateral>('pastas')
  const [recolhida, setRecolhida] = useRecolhida()
  const abrirNa = (a: AbaLateral): void => {
    setAba(a)
    setRecolhida(false)
  }
  const abas = <AbasLateral aba={aba} aoTrocar={setAba} aoRecolher={() => setRecolhida(true)} />
  return (
    <>
      {recolhida && (
        <aside className="lateral-recolhida" aria-label="Lateral recolhida">
          <button className="lateral-abrir" title="Mostrar a lateral (Ctrl+K: lateral)" aria-label="Mostrar a lateral" onClick={() => setRecolhida(false)}>
            ›
          </button>
          <button className="lateral-atalho" title="Pastas" aria-label="Mostrar as pastas" onClick={() => abrirNa('pastas')}>
            ▤
          </button>
          <button className="lateral-atalho" title="Histórico" aria-label="Mostrar o histórico" onClick={() => abrirNa('historico')}>
            ⏱
          </button>
        </aside>
      )}
      <Explorador {...p} abas={abas} oculto={recolhida || aba !== 'pastas'} />
      <Historico quadros={p.quadros} repos={p.repos} perfis={p.perfis} abas={abas} oculto={recolhida || aba !== 'historico'} />
    </>
  )
}
