// Janela de Configuracoes (F9a, fotos ajustes*.png): no centro, por cima da lousa, com a navegacao a esquerda,
// a busca no alto e uma secao por vez a direita. Esc e clique fora fecham; o Tab fica preso na janela.
// Contas, Terminal e Agentes e times: redesenhadas na F9b (SecaoContas, SecaoTerminal, SecaoAgentes).
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Icone } from '../componentes/Icone'
import type { NomeIcone } from '../componentes/icones'
import type { Contas } from '../topo/useContas'
import './config.css'
import './config-secoes.css'
import './config-ajustes.css'
import { RodapeSalvar } from './RodapeSalvar'
import { SecaoAmbiente } from './SecaoAmbiente'
import { SecaoAgentes } from './SecaoAgentes'
import { SecaoAparencia } from './SecaoAparencia'
import { SecaoAtalhos } from './SecaoAtalhos'
import { SecaoAtualizacao } from './SecaoAtualizacao'
import { SecaoContas } from './SecaoContas'
import { SecaoTerminal } from './SecaoTerminal'
import { buscarSecoes, secaoAberta, SECOES, type IdSecao } from './secoes'

interface Props {
  contas: Contas
  /** Numero da versao instalada (0.4.20), para o pe da navegacao e a secao Atualizacao. */
  versao: string
  aoFechar(): void
  /** Secao que abre primeiro (padrao: Aparencia). */
  inicial?: IdSecao
}

const ICONE: Record<IdSecao, NomeIcone> = {
  aparencia: 'paleta',
  ambiente: 'olho',
  contas: 'pessoas',
  terminal: 'term',
  agentes: 'robo',
  atalhos: 'teclado',
  atualizacao: 'baixa',
}

const SUBTITULO: Record<IdSecao, string> = {
  aparencia: 'Vale para a lousa inteira. Muda na hora, sem reiniciar.',
  ambiente: 'Escolha o que fica na tela. Muda na hora e vale para as próximas vezes.',
  contas: 'Cada quadro nasce numa conta. Uma não enxerga a pasta da outra.',
  terminal: 'Fonte, tamanho e cores dos terminais. Vale na hora para todos os quadros.',
  agentes: 'O anel de contexto de cada agente e o uso das contas na barra de cima.',
  atalhos: 'As teclas que o Mãozinha já tem.',
  atualizacao: 'A versão deste PC e a próxima, quando houver.',
}

const FOCAVEIS = 'button:not([disabled]), input:not([disabled]), select, textarea, a[href], summary, [tabindex]:not([tabindex="-1"])'

function Conteudo({ id, contas, versao }: { id: IdSecao; contas: Contas; versao: string }): React.JSX.Element {
  switch (id) {
    case 'aparencia':
      return <SecaoAparencia />
    case 'contas':
      return <SecaoContas contas={contas} />
    case 'ambiente':
      return <SecaoAmbiente />
    case 'terminal':
      return <SecaoTerminal />
    case 'agentes':
      return <SecaoAgentes />
    case 'atalhos':
      return <SecaoAtalhos />
    case 'atualizacao':
      return <SecaoAtualizacao versao={versao} />
  }
}

/** Tab no ultimo item volta ao primeiro (e Shift+Tab no primeiro vai ao ultimo): o foco nao sai da janela. */
function prenderTab(e: KeyboardEvent, janela: HTMLElement): void {
  const itens = [...janela.querySelectorAll<HTMLElement>(FOCAVEIS)].filter((el) => el.offsetParent !== null)
  const primeiro = itens[0]
  const ultimo = itens[itens.length - 1]
  if (!primeiro || !ultimo) return
  const dentro = janela.contains(document.activeElement)
  if (e.shiftKey && (!dentro || document.activeElement === primeiro)) {
    e.preventDefault()
    ultimo.focus()
  } else if (!e.shiftKey && (!dentro || document.activeElement === ultimo)) {
    e.preventDefault()
    primeiro.focus()
  }
}

/** Esc fecha, o Tab da volta dentro da janela e o foco devolve ao que estava antes quando ela fecha. */
function useJanela(caixa: React.RefObject<HTMLDivElement | null>, fechar: () => void): void {
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null
    const tecla = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault()
        fechar()
        return
      }
      if (e.key === 'Tab' && caixa.current) prenderTab(e, caixa.current)
    }
    window.addEventListener('keydown', tecla, true)
    return () => {
      window.removeEventListener('keydown', tecla, true)
      antes?.focus?.()
    }
  }, [caixa, fechar])
}

export function JanelaConfig({ contas, versao, aoFechar, inicial = 'aparencia' }: Props): React.JSX.Element {
  const caixa = useRef<HTMLDivElement>(null)
  const titulo = useId()
  const [busca, setBusca] = useState('')
  const [escolhida, setEscolhida] = useState<IdSecao>(inicial)
  const achadas = useMemo(() => buscarSecoes(busca), [busca])
  const aberta = secaoAberta(escolhida, achadas)
  const secao = SECOES.find((s) => s.id === aberta) ?? SECOES[0]!
  useJanela(caixa, aoFechar)
  useEffect(() => {
    caixa.current?.querySelector<HTMLInputElement>('.config-busca input')?.focus()
  }, [])

  return (
    <div
      className="config-fundo"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) aoFechar()
      }}
    >
      <div ref={caixa} className="config-janela" role="dialog" aria-modal="true" aria-labelledby={titulo}>
        <nav className="config-nav" aria-label="Seções dos ajustes">
          <h2 id={titulo}>Ajustes</h2>
          <label className="config-busca">
            <input
              type="search"
              value={busca}
              placeholder="Buscar nos ajustes"
              aria-label="Buscar nos ajustes"
              onChange={(e) => setBusca(e.target.value)}
            />
          </label>
          <ul>
            {achadas.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className="config-item"
                  aria-current={s.id === aberta ? 'page' : undefined}
                  onClick={() => setEscolhida(s.id)}
                >
                  <Icone nome={ICONE[s.id]} tamanho={16} />
                  {s.titulo}
                </button>
              </li>
            ))}
          </ul>
          {achadas.length === 0 && <p className="config-vazio">Nada achado para “{busca.trim()}”.</p>}
          <p className="config-versao">Mãozinha {versao}</p>
        </nav>
        <section className="config-secao" aria-label={secao.titulo}>
          <header>
            <div>
              <h3>{secao.titulo}</h3>
              <p>{SUBTITULO[secao.id]}</p>
            </div>
            <button type="button" className="config-fechar" aria-label="Fechar" onClick={aoFechar}>
              <Icone nome="x" tamanho={18} />
            </button>
          </header>
          <div className="config-corpo">
            <Conteudo id={secao.id} contas={contas} versao={versao} />
          </div>
          <RodapeSalvar />
        </section>
      </div>
    </div>
  )
}
