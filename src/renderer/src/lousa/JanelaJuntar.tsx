import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Quadro, Repo, ResumoCopia } from '../../../shared/model'
import { mensagemDe } from '../componentes/erro'
import { Icone } from '../componentes/Icone'
import '../estilos/juntar.css'
import { frasesDoResumo } from './copia'
import { enviarMensagem } from './escrever'
import { CabecaJanela, useEsc } from './PecasJanela'
import { ehConflito, pedidoDeResolver } from './resolver'
import { VistaDiff } from './VistaDiff'

interface Props {
  repo: Repo
  cor: string
  /** Quadro da copia: se for agente, no conflito aparece "Pedir ao agente para resolver" (T23.2). */
  quadro: Pick<Quadro, 'id' | 'tipo'>
  aoFechar(): void
  /** Depois de juntar: fecha o quadro, e a copia (ja juntada) e apagada sem perder nada. */
  aoFecharQuadro(): void
}

type Fase = { tipo: 'lendo' } | { tipo: 'pronto'; resumo: ResumoCopia } | { tipo: 'juntando' } | { tipo: 'juntou'; alvo: string }

/** Cada arquivo e um botao: abre o que a copia mudou nele (T22.1). */
function ListaArquivos(p: { resumo: ResumoCopia; aoAbrir(caminho: string): void }): React.JSX.Element {
  const { resumo, aoAbrir } = p
  return (
    <ul className="juntar-arquivos">
      {resumo.arquivos.map((a) => (
        <li key={a.caminho}>
          <button title={`Ver o que mudou em ${a.caminho}`} onClick={() => aoAbrir(a.caminho)}>
            <span>{a.caminho}</span>
            <span className="juntar-mais">+{a.mais}</span>
            <span className="juntar-menos">−{a.menos}</span>
          </button>
        </li>
      ))}
      {resumo.totalArquivos > resumo.arquivos.length && <li>… e mais {resumo.totalArquivos - resumo.arquivos.length}</li>}
    </ul>
  )
}

/** "Juntar" (T11.2, D19): mostra o que a copia mudou e faz o merge na pasta original. */
export function JanelaJuntar({ repo, cor, quadro, aoFechar, aoFecharQuadro }: Props): React.JSX.Element {
  const [fase, setFase] = useState<Fase>({ tipo: 'lendo' })
  const [resumo, setResumo] = useState<ResumoCopia | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [arquivo, setArquivo] = useState<string | null>(null)
  const agenteId = quadro.tipo === 'agente' ? quadro.id : null

  useEffect(() => {
    let ativo = true
    window.lousa.copias
      .resumo(repo.id)
      .then((r) => {
        if (!ativo) return
        setResumo(r)
        setFase({ tipo: 'pronto', resumo: r })
      })
      .catch((e: unknown) => ativo && setErro(mensagemDe(e)))
    return () => {
      ativo = false
    }
  }, [repo.id])

  async function juntar(): Promise<void> {
    setErro(null)
    const antes = fase
    setFase({ tipo: 'juntando' })
    try {
      const { branchAlvo } = await window.lousa.copias.juntar(repo.id)
      setFase({ tipo: 'juntou', alvo: branchAlvo })
    } catch (e) {
      setErro(mensagemDe(e))
      setFase(antes)
    }
  }

  async function pedirResolver(): Promise<void> {
    if (!agenteId || fase.tipo !== 'pronto') return
    try {
      await enviarMensagem(agenteId, pedidoDeResolver(fase.resumo.branch, fase.resumo.branchAlvo))
      aoFechar()
    } catch (e) {
      setErro(mensagemDe(e))
    }
  }

  const resolver = agenteId && ehConflito(erro) ? () => void pedirResolver() : undefined
  // Esc: dentro da diferenca de um arquivo volta para a lista; na lista fecha a janela
  useEsc(() => (arquivo ? setArquivo(null) : aoFechar()))
  const titulo = resumo ? `Juntar ${resumo.branch} em ${resumo.branchAlvo}` : `Juntar ${repo.nome}`
  return createPortal(
    <div className="janela-fundo" onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}>
      <div
        className="janela janela-juntar"
        role="dialog"
        aria-label="Juntar a cópia"
        style={{ '--cor': cor } as React.CSSProperties}
      >
        <CabecaJanela icone="ramo" titulo={titulo} aoFechar={aoFechar} />
        <div className="juntar-corpo">
          {arquivo ? (
            <VistaDiff repoId={repo.id} caminho={arquivo} aoVoltar={() => setArquivo(null)} />
          ) : (
            <CorpoJuntar fase={fase} erro={erro} aoAbrir={setArquivo} />
          )}
          {erro && (
            <p className="erro" role="alert">
              {erro}
            </p>
          )}
        </div>
        <BotoesJuntar fase={fase} aoJuntar={() => void juntar()} aoResolver={resolver} aoFechar={aoFechar} aoFecharQuadro={aoFecharQuadro} />
      </div>
    </div>,
    document.body,
  )
}

/** "3 arquivos mudaram · 2 commits": so o que o app ja sabe antes de juntar (conflito so aparece ao tentar). */
function subtitulo(r: ResumoCopia): string {
  if (r.commits === 0) return frasesDoResumo(r).titulo
  const arquivos = r.totalArquivos === 1 ? '1 arquivo mudou' : `${r.totalArquivos} arquivos mudaram`
  return `${arquivos} · ${r.commits === 1 ? '1 commit' : `${r.commits} commits`}`
}

function CorpoJuntar(p: { fase: Fase; erro: string | null; aoAbrir(caminho: string): void }): React.JSX.Element | null {
  const { fase, erro } = p
  if (fase.tipo === 'lendo') return erro ? null : <p>Lendo o que a cópia mudou…</p>
  if (fase.tipo === 'juntando') return <p>Juntando…</p>
  if (fase.tipo === 'juntou') {
    return (
      <p>
        ✓ Juntado em <strong>{fase.alvo}</strong>. A cópia não tem mais nada só dela: fechar o quadro apaga a cópia e a
        branch.
      </p>
    )
  }
  const frases = frasesDoResumo(fase.resumo)
  return (
    <>
      <p className="juntar-sub">{subtitulo(fase.resumo)}</p>
      {frases.aviso && <p className="juntar-aviso">{frases.aviso}</p>}
      {fase.resumo.arquivos.length > 0 && <ListaArquivos resumo={fase.resumo} aoAbrir={p.aoAbrir} />}
    </>
  )
}

interface PropsBotoes {
  fase: Fase
  aoJuntar(): void
  /** So no conflito, com um agente na copia. */
  aoResolver?: () => void
  aoFechar(): void
  aoFecharQuadro(): void
}

/** Rodape: o que acontece de fato, a esquerda; Cancelar e a acao principal (com o icone), a direita. */
function BotoesJuntar(p: PropsBotoes): React.JSX.Element {
  const { fase } = p
  const juntou = fase.tipo === 'juntou'
  const dica = juntou
    ? 'Fechar o quadro apaga a cópia e a branch.'
    : 'Nada é apagado agora: a cópia só sai quando você fecha o quadro.'
  return (
    <div className="rodape-janela">
      <small className="rodape-dica">{dica}</small>
      <div className="juntar-botoes rodape-botoes">
        <button className="botao-pequeno" onClick={p.aoFechar}>
          {juntou ? 'Continuar trabalhando nela' : 'Cancelar'}
        </button>
        {p.aoResolver && (
          <button className="botao-principal" autoFocus onClick={p.aoResolver} title="Escreve o pedido no agente desta cópia">
            Pedir ao agente para resolver
          </button>
        )}
        {!p.aoResolver && fase.tipo === 'pronto' && fase.resumo.commits > 0 && (
          <button className="botao-principal" autoFocus aria-label={`Juntar em ${fase.resumo.branchAlvo}`} onClick={p.aoJuntar}>
            <Icone nome="juntar" tamanho={16} />
            Juntar
          </button>
        )}
        {juntou && (
          <button className="botao-principal" autoFocus onClick={p.aoFecharQuadro}>
            Fechar o quadro e apagar a cópia
          </button>
        )}
      </div>
    </div>
  )
}
