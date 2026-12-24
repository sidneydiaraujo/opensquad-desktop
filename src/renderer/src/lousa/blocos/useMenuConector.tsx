import type { Edge } from '@xyflow/react'
import { useCallback, useEffect, useState, type JSX, type MouseEvent as CliqueReact } from 'react'
import type { DocumentoBlocos } from '../../../../shared/blocos'
import type { CamposConector } from '../../../../shared/blocos/ops'
import { planoApagar } from './colar'
import { ajusteDoMenu } from './opcoesConector'
import { MenuConector, type PedidoMenuConector } from './MenuConector'
import type { Enviar } from './useDesfazer'

export interface CliquesConector {
  onEdgeClick(evento: CliqueReact, aresta: Edge): void
  onEdgeDoubleClick(evento: CliqueReact, aresta: Edge): void
}

/**
 * O menu da linha do conector (T39.5). Clique na linha ou no rotulo abre no ponto do clique; duplo clique abre ja
 * no campo do rotulo. Cada item vira uma op pelo `enviar` do desfazer (um Ctrl+Z desfaz cada troca).
 */
export function useMenuConector({ doc, enviar, avisar, inserir }: { doc: DocumentoBlocos; enviar: Enviar; avisar(texto: string): void; inserir(id: string): void }): CliquesConector & {
  menu: JSX.Element | null
} {
  const [pedido, setPedido] = useState<PedidoMenuConector | null>(null)
  const conector = pedido ? doc.conectores.find((c) => c.id === pedido.id) : undefined

  // a linha saiu do documento (Ctrl+Z, outro quadro apagou): o menu fecha
  useEffect(() => {
    if (pedido && !conector) setPedido(null)
  }, [pedido, conector])

  const onEdgeClick = useCallback((evento: CliqueReact, aresta: Edge) => {
    if (aresta.type === 'conector') setPedido({ id: aresta.id, x: evento.clientX, y: evento.clientY, escrevendo: false })
  }, [])
  const onEdgeDoubleClick = useCallback((evento: CliqueReact, aresta: Edge) => {
    if (aresta.type !== 'conector') return
    // o duplo clique no vazio da lousa abre um terminal novo: na linha, nao
    evento.stopPropagation()
    setPedido({ id: aresta.id, x: evento.clientX, y: evento.clientY, escrevendo: true })
  }, [])

  const fechar = useCallback(() => setPedido(null), [])
  const aoMudar = (campos: CamposConector): void => {
    const op = conector && ajusteDoMenu(conector, campos)
    if (op) void enviar([op])
  }
  const aoApagar = (): void => {
    if (!conector) return
    const id = conector.id
    setPedido(null)
    void enviar([{ op: 'desligar', ids: [id] }]).then((r) => {
      const plano = planoApagar([], [{ id, type: 'conector' }])
      if (r && r.inversas.length > 0 && plano) avisar(plano.aviso)
    })
  }

  const menu =
    pedido && conector ? (
      <MenuConector
        key={`${pedido.id}:${pedido.escrevendo ? 'campo' : 'itens'}:${pedido.x},${pedido.y}`}
        conector={conector}
        x={pedido.x}
        y={pedido.y}
        escrevendo={pedido.escrevendo}
        aoMudar={aoMudar}
        aoApagar={aoApagar}
        aoInserir={conector.de.tipo === 'bloco' && conector.para.tipo === 'bloco' ? () => (fechar(), inserir(conector.id)) : undefined}
        aoFechar={fechar}
      />
    ) : null
  return { onEdgeClick, onEdgeDoubleClick, menu }
}
