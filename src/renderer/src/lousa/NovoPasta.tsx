import { Icone } from '../componentes/Icone'
import type { Repo } from '../../../shared/model'
import { PastasRecentes } from './PastasRecentes'
import { AvisoPastaAmpla } from './PastaAmpla'

/** "Livre" (D65): sem escolher pasta; o projeto em que o agente mexer aparece sozinho na lateral. */
function PilulaLivre(p: { pasta: string; marcada: boolean; aoMarcar(): void }): React.JSX.Element {
  return (
    <span className="novo-livre">
      <button
        type="button"
        role="radio"
        aria-checked={p.marcada}
        className="pasta-escolha"
        title={`${p.pasta}\nO projeto em que o agente mexer aparece sozinho na lateral.`}
        onClick={p.aoMarcar}
      >
        <strong>✦ Livre</strong>
        <small>rascunho da conta</small>
      </button>
    </span>
  )
}

interface Props {
  repos: Repo[]
  /** A pasta marcada (null com o Livre ou sem nenhuma). */
  repoId: string | null
  /** O caminho que o campo mostra: o da pasta marcada ou o da pasta livre. */
  caminho: string | null
  livre: boolean
  pastaLivre: string | null
  aoMarcarPasta(repoId: string): void
  aoMarcarLivre(): void
  aoTirar(repoId: string): Promise<void>
  /** Abre o seletor de pasta do sistema (o main acha o caminho; a tela so recebe o resultado). */
  aoOutraPasta(): void
}

/** Passo 2: o campo com o caminho (clique escolhe outra pasta) e, embaixo, o Livre e as pastas recentes. */
export function PastaNovo(p: Props): React.JSX.Element {
  return (
    <>
      <button type="button" className="novo-campo" title={p.caminho ?? undefined} onClick={p.aoOutraPasta}>
        <Icone nome="pasta" tamanho={16} />
        <span className="novo-campo-caminho">{p.caminho ?? 'Nenhuma pasta escolhida'}</span>
        <span className="novo-campo-acao">{p.repos.length > 0 ? 'Outra pasta…' : 'Escolher pasta…'}</span>
      </button>
      <PastasRecentes
        repos={p.repos}
        marcada={p.livre ? null : p.repoId}
        aoMarcar={p.aoMarcarPasta}
        aoTirar={p.aoTirar}
        antes={p.pastaLivre && <PilulaLivre pasta={p.pastaLivre} marcada={p.livre} aoMarcar={p.aoMarcarLivre} />}
      />
      <AvisoPastaAmpla repoId={p.livre ? null : p.repoId} />
    </>
  )
}
