import { useEffect, useMemo, useState } from 'react'
import type { AjusteAgente, EsforcoCodex, ModeloCodex as ModeloDaConta, Quadro, QuandoAjusta } from '../../../shared/model'
import { barrasDoEsforco } from './estadoDaFaixa'
import { esforcosDoModeloCodex, NOME_ESFORCO, rotuloDoEsforco, rotuloDoModeloCodex } from './modelo'
import { BarrasDoEsforco, Seletor } from './SeletorDoQuadro'
import { usePainel } from './usePainel'

/** A lista de modelos da conta do quadro (o main le do Codex); vazia ate chegar. */
function useModelosDaConta(quadroId: string): ModeloDaConta[] {
  const [lista, setLista] = useState<ModeloDaConta[]>([])
  useEffect(() => {
    let vivo = true
    window.lousa.codex
      .modelos(quadroId)
      .then((m) => vivo && setLista(m))
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [quadroId])
  return lista
}

/**
 * Modelo e esforco do agente Codex (T48.7), o mesmo chip do Claude na faixa de estado. A lista e a que a propria
 * conta oferece; o rotulo diz o que o Codex contou no ultimo turno (o arquivo da conversa) ou, antes, o guardado,
 * em cinza. Trocar no meio da conversa nao existe no Codex: o main reabre o agente na mesma conversa quando ele
 * para. A tela so manda o valor escolhido; o main confere com a lista da conta.
 */
export function ModeloCodex({ quadro }: { quadro: Quadro }): React.JSX.Element {
  const painel = usePainel(quadro.id)
  const lista = useModelosDaConta(quadro.id)
  // o quadro da tela so muda ao recarregar: o escolhido aqui vale ate la
  const [guardado, setGuardado] = useState<{ modelo?: string; esforco?: EsforcoCodex }>({
    modelo: quadro.modeloCodex,
    esforco: quadro.esforcoCodex,
  })

  const ajustar = (mudanca: AjusteAgente): Promise<QuandoAjusta> => {
    setGuardado((g) => ({
      modelo: mudanca.modeloCodex ?? g.modelo,
      esforco: mudanca.esforcoCodex ?? g.esforco,
    }))
    return window.lousa.agentes.ajustar(quadro.id, mudanca)
  }

  const modeloAtual = painel?.modelo?.id ?? guardado.modelo ?? null
  const ids = useMemo(() => {
    const daLista = lista.map((m) => m.id)
    return modeloAtual && !daLista.includes(modeloAtual) ? [modeloAtual, ...daLista] : daLista
  }, [lista, modeloAtual])
  const nomes = useMemo(() => Object.fromEntries(ids.map((id) => [id, lista.find((m) => m.id === id)?.nome ?? id])), [ids, lista])
  const rotuloEsforco = rotuloDoEsforco(guardado, painel)
  return (
    <span className="chip-modelo">
      <Seletor<string>
        titulo={lista.length > 0 ? 'Modelo deste agente' : 'A conta ainda não listou os modelos'}
        rotulo={rotuloDoModeloCodex(guardado.modelo, painel, lista)}
        opcoes={ids}
        nomes={nomes}
        atual={modeloAtual}
        dica="Só deste quadro; o padrão da conta não muda. O Codex reabre na mesma conversa quando parar."
        aoEscolher={(modeloCodex) => ajustar({ modeloCodex })}
      />
      <Seletor<EsforcoCodex>
        titulo="Esforço (quanto o Codex pensa)"
        rotulo={rotuloEsforco}
        desenho={<BarrasDoEsforco nivel={barrasDoEsforco(painel?.esforco ?? guardado.esforco)} texto={rotuloEsforco.texto} />}
        opcoes={esforcosDoModeloCodex(modeloAtual, lista)}
        nomes={NOME_ESFORCO}
        atual={painel?.esforco ?? guardado.esforco ?? null}
        dica="Mais esforço: respostas mais pensadas, mais lentas e com mais uso da conta. Ultra: o máximo, e o Codex divide a tarefa sozinho."
        aoEscolher={(esforcoCodex) => ajustar({ esforcoCodex })}
      />
    </span>
  )
}
