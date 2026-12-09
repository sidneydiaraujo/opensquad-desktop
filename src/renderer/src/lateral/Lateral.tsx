// Lateral do app (F8a): tres gavetas por cima da lousa, uma por vez, abertas pelos tres botoes no alto da
// barra vertical (lousa/barra). Quadros (F8b), Historico (terminais da sessao, D48) e Arquivos (a arvore, T7.3).
// As tres ficam montadas: a escondida continua acompanhando e a arvore guarda o que estava aberto.
import { useEffect } from 'react'
import type { PerfilComConta, Quadro, Repo } from '../../../shared/model'
import { Explorador, type Selecao } from '../explorador/Explorador'
import { abrirGaveta, recolherOuMostrarGaveta } from './gaveta'
import { GavetaQuadros } from './GavetaQuadros'
import { Historico } from './Historico'
import { aoAlternarLateral } from './recolher'
import { useGaveta } from './useGaveta'

interface Props {
  repos: Repo[]
  quadros: Quadro[]
  perfis: PerfilComConta[]
  selecionado: Selecao | null
  aviso: string | null
  aoAbrir(repoId: string, relativo: string): void
}

/**
 * O CSS do leitor (que o App coloca ao lado) precisa saber se ha gaveta aberta: ele fica a direita dela.
 * Vai no <html> (como o tema), sem prop nova no App.
 */
function useMarcaNoHtml(gaveta: string | null): void {
  useEffect(() => {
    document.documentElement.dataset.gaveta = gaveta ?? 'nenhuma'
  }, [gaveta])
}

export function Lateral(p: Props): React.JSX.Element {
  const gaveta = useGaveta()
  useMarcaNoHtml(gaveta)
  // o Ctrl+K "lateral" (alternarLateral em recolher.ts) fecha a gaveta aberta ou reabre a ultima
  useEffect(() => aoAlternarLateral(recolherOuMostrarGaveta), [])
  const recolher = (): void => abrirGaveta(null)
  return (
    <>
      <GavetaQuadros repos={p.repos} quadros={p.quadros} perfis={p.perfis} oculto={gaveta !== 'quadros'} aoRecolher={recolher} />
      <Historico quadros={p.quadros} repos={p.repos} perfis={p.perfis} oculto={gaveta !== 'historico'} aoRecolher={recolher} />
      <Explorador {...p} oculto={gaveta !== 'arquivos'} aoRecolher={recolher} />
    </>
  )
}
