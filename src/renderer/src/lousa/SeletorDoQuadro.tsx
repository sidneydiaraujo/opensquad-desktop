// O botao do cabecalho que abre uma lista de escolha (modelo, esforco) e as barrinhas do esforco (T19.2, F5a).
// Serve ao Claude (ModeloDoQuadro) e ao Codex (ModeloCodex).
import { useState } from 'react'
import { createPortal } from 'react-dom'
import type { QuandoAjusta } from '../../../shared/model'
import { mensagemDe } from '../componentes/erro'
import { Icone } from '../componentes/Icone'
import { useMenuNoBotao } from '../componentes/useMenuNoBotao'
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
  const [aviso, setAviso] = useState<string | null>(null)
  const { aberto, menu, estilo, abrir, fechar } = useMenuNoBotao({ largura: LARGURA_MENU })

  const escolher = (valor: T): void => {
    fechar()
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
        onClick={(e) => abrir(e.currentTarget)}
      >
        {p.alerta && <Icone nome="alerta" tamanho={12} />}
        {p.desenho ?? p.rotulo.texto}
      </button>
      {aberto &&
        createPortal(
          <div ref={menu} className="conta-menu" style={estilo}>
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
