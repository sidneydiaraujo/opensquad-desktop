import { useState } from 'react'
import { ESFORCOS, MODELOS, type AjusteAgente, type Esforco, type Modelo, type Quadro, type QuandoAjusta } from '../../../shared/model'
import {
  esforcoDoClaude,
  esforcoRecusado,
  familiaDoModelo,
  NOME_ESFORCO,
  NOME_MODELO,
  rotuloDoEsforco,
  rotuloDoModelo,
} from './modelo'
import { barrasDoEsforco } from './estadoDaFaixa'
import { BarrasDoEsforco, Seletor } from './SeletorDoQuadro'
import { usePainel } from './usePainel'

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
        atual={esforcoDoClaude(painel?.esforco) ?? guardado.esforco ?? null}
        alerta={recusado ? 'Este modelo não aceita esse nível.' : null}
        dica="Troca na hora, até com o agente trabalhando. Mais esforço: respostas mais pensadas, mais lentas e com mais uso da conta."
        aoEscolher={(esforco) => ajustar({ esforco })}
      />
    </span>
  )
}
