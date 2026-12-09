import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ESFORCOS, MODELOS, type AjusteAgente, type Esforco, type Modelo, type Quadro, type QuandoAjusta } from '../../../shared/model'
import { mensagemDe } from '../componentes/erro'
import { Icone } from '../componentes/Icone'
import { useFecharFora } from '../componentes/useFecharFora'
import {
  esforcoRecusado,
  familiaDoModelo,
  NOME_ESFORCO,
  NOME_MODELO,
  rotuloDoEsforco,
  rotuloDoModelo,
  type Rotulo,
} from './modelo'
import { barrasDoEsforco, TOTAL_DE_BARRAS } from './estadoDaFaixa'
import { usePainel } from './usePainel'

const LARGURA_MENU = 200

const AVISO: Record<QuandoAjusta, string | null> = {
  agora: 'O agente reabriu com a troca, na mesma conversa.',
  aoVivo: 'Trocado na hora, sem parar o agente (só nesta conversa; o padrão da conta não muda).',
  quandoParar: 'Vale quando o agente parar: ele reabre na mesma conversa.',
  naAbertura: 'Vale na próxima abertura do agente.',
}

interface PropsSeletor<T extends string> {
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
function Seletor<T extends string>(p: PropsSeletor<T>): React.JSX.Element {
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
function BarrasDoEsforco({ nivel, texto }: { nivel: number; texto: string }): React.JSX.Element {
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

/**
 * Modelo e esforco do agente Claude, um chip na faixa de estado (T19.2, D25). O rotulo diz o que o painel do
 * agente conta (Fatia 17); antes dele, o guardado no quadro, em cinza. A tela so manda o valor
 * da lista (agentes:ajustar); o main reabre o agente com ele na mesma conversa (D49).
 */
export function ModeloDoQuadro({ quadro }: { quadro: Quadro }): React.JSX.Element {
  const painel = usePainel(quadro.id)
  // o quadro da tela so muda ao recarregar: o escolhido aqui vale ate la
  const [guardado, setGuardado] = useState<AjusteAgente>({ modelo: quadro.modelo, esforco: quadro.esforco })
  const [pedido, setPedido] = useState<{ esforco: Esforco; quando: number } | null>(null)

  const ajustar = async (mudanca: AjusteAgente): Promise<QuandoAjusta> => {
    setGuardado((g) => ({ ...g, ...mudanca }))
    if (mudanca.esforco) setPedido({ esforco: mudanca.esforco, quando: Date.now() })
    const quando = await window.lousa.agentes.ajustar(quadro.id, mudanca)
    // so confere o painel quando a troca ja chegou ao agente: esperando ele parar, o painel ainda
    // mostra o nivel antigo e nao e recusa (o ⚠ falso do pedido de 22/11)
    if (mudanca.esforco && (quando === 'quandoParar' || quando === 'naAbertura')) setPedido(null)
    return quando
  }
  const modeloAtual = painel?.modelo ? familiaDoModelo(painel.modelo.id) : (guardado.modelo ?? null)
  const recusado = esforcoRecusado(pedido, painel)

  const rotuloEsforco = rotuloDoEsforco(guardado, painel)
  const nivel = barrasDoEsforco(painel?.esforco ?? guardado.esforco)
  return (
    <span className="chip-modelo">
      <Seletor<Modelo>
        titulo="Modelo deste agente"
        rotulo={rotuloDoModelo(guardado, painel)}
        opcoes={MODELOS}
        nomes={NOME_MODELO}
        atual={modeloAtual}
        dica="Trocar o modelo reabre o agente na mesma conversa (sem mudar o padrão da conta)."
        aoEscolher={(modelo) => ajustar({ modelo })}
      />
      <Seletor<Esforco>
        titulo="Esforço (quanto o Claude pensa)"
        rotulo={rotuloEsforco}
        desenho={<BarrasDoEsforco nivel={nivel} texto={rotuloEsforco.texto} />}
        opcoes={ESFORCOS}
        nomes={NOME_ESFORCO}
        atual={painel?.esforco ?? guardado.esforco ?? null}
        alerta={recusado ? 'Este modelo não aceita esse nível.' : null}
        dica="Troca na hora, até com o agente trabalhando. Mais esforço: respostas mais pensadas, mais lentas e com mais uso da conta."
        aoEscolher={(esforco) => ajustar({ esforco })}
      />
    </span>
  )
}
