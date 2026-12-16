// O botao do cabecalho que abre uma lista de escolha (modelo, esforco) e as barrinhas do esforco (T19.2, F5a).
// Serve ao Claude (ModeloDoQuadro) e ao Codex (ModeloCodex).
import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { QuandoAjusta } from '../../../shared/model'
import { mensagemDe } from '../componentes/erro'
import { Icone } from '../componentes/Icone'
import { useFecharFora } from '../componentes/useFecharFora'
import type { Rotulo } from './modelo'
import { TOTAL_DE_BARRAS } from './estadoDaFaixa'

const LARGURA_MENU = 200

export const AVISO: Record<QuandoAjusta, string | null> = {
  agora: 'O agente reabriu com a troca, na mesma conversa.',
  aoVivo: 'Trocado na hora, sem parar o agente (só nesta conversa; o padrão da conta não muda).',
  quandoParar: 'Vale quando o agente parar: ele reabre na mesma conversa.',
  naAbertura: 'Vale na próxima abertura do agente.',
}

export interface PropsSeletor<T extends string> {
  titulo: string
  rotulo: Rotulo
  opcoes: readonly T[]
  nomes: Record<T, string>
  atual: T | null
  /** "este modelo nao aceita esse nivel" (T19.2) */
  alerta?: string | null
  /** Desenho do botao no lugar do texto do rotulo (o esforco desenha as barrinhas; o texto fica so para leitor de tela). */
  desenho?: React.ReactNode
  dica: string
  aoEscolher(valor: T): Promise<QuandoAjusta>
}

/** Botao "Opus" com a lista em portal, igual a aba da conta (dentro do no ficaria sob outros quadros). */
export function Seletor<T extends string>(p: PropsSeletor<T>): React.JSX.Element {
  const [lugar, setLugar] = useState<{ x: number; y: number } | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const menu = useRef<HTMLDivElement>(null)
  useFecharFora(lugar !== null, menu, () => setLugar(null))

  const escolher = (valor: T): void => {
    setLugar(null)
    p.aoEscolher(valor)
      .then((quando) => setAviso(AVISO[quando]))
      .catch((e: unknown) => setAviso(mensagemDe(e)))
  }

  const classe = ['quadro-modelo', 'nodrag', p.rotulo.valendo ? '' : 'quadro-modelo-guardado', p.alerta ? 'quadro-modelo-alerta' : '']
  return (
    <>
      <button
        className={classe.filter(Boolean).join(' ')}
        title={[p.alerta, aviso, p.dica].filter(Boolean).join('\n')}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setLugar({ x: Math.min(r.left, window.innerWidth - LARGURA_MENU - 8), y: r.bottom + 4 })
        }}
      >
        {p.alerta && <Icone nome="alerta" tamanho={12} />}
        {p.desenho ?? p.rotulo.texto}
      </button>
      {lugar &&
        createPortal(
          <div ref={menu} className="conta-menu" style={{ left: Math.max(8, lugar.x), top: lugar.y, width: LARGURA_MENU }}>
            <p className="conta-menu-titulo">{p.titulo}</p>
            {p.opcoes.map((valor) => (
              <button key={valor} className="conta-menu-item" aria-current={valor === p.atual} onClick={() => escolher(valor)}>
                <span>
                  <strong>{p.nomes[valor]}</strong>
                </span>
                {valor === p.atual && <span aria-label="atual">✓</span>}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  )
}

/** As barrinhas do esforco (F5a): quatro, crescendo; as acesas dizem o nivel. O nome do nivel fica para leitor de tela. */
export function BarrasDoEsforco({ nivel, texto }: { nivel: number; texto: string }): React.JSX.Element {
  return (
    <>
      <span className="esforco-barras" aria-hidden="true">
        {Array.from({ length: TOTAL_DE_BARRAS }, (_, i) => (
          <i key={i} className={i < nivel ? 'ligada' : undefined} />
        ))}
      </span>
      <span className="so-leitor">{texto}</span>
    </>
  )
}
