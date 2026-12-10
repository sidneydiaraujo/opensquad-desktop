// Painel de templates e a insercao (F5, T41.3). Abre pelo Ctrl+K ou pela barra de ferramentas (pedirTemplates).
import type { ReactFlowInstance } from '@xyflow/react'
import { useCallback, useEffect, useState, type JSX, type RefObject } from 'react'
import { tamanhoDo } from '../../../../shared/templates/instanciar'
import type { Template } from '../../../../shared/templates/tipo'
import type { AcoesSelecao } from '../blocos/useSelecaoBlocos'
import { aoPedirTemplates } from '../foco'
import { caixaDoNo, type NoLousa } from '../nos'
import { lugarDoTemplate } from './lugarDoTemplate'
import { aoPedirTemplate } from './pedidoDeTemplate'
import { PainelTemplates } from './PainelTemplates'

interface Opcoes {
  instancia: RefObject<ReactFlowInstance<NoLousa> | null>
  area: RefObject<HTMLDivElement | null>
  nos: NoLousa[]
  inserir: AcoesSelecao['inserirTemplate']
  avisar(texto: string): void
}

export function useTemplates({ instancia, area, nos, inserir, avisar }: Opcoes): { painel: JSX.Element | null } {
  const [aberto, setAberto] = useState(false)
  const abrir = useCallback(() => setAberto(true), [])
  const fechar = useCallback(() => setAberto(false), [])
  // Ctrl+K "Inserir template" e o botao da barra de ferramentas
  useEffect(() => aoPedirTemplates(abrir), [abrir])

  const escolher = useCallback(
    (t: Template) => {
      setAberto(false)
      const r = area.current?.getBoundingClientRect()
      const naTela = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: 600, y: 400 }
      const centro = instancia.current?.screenToFlowPosition(naTela) ?? naTela
      const quadros = nos.filter((n) => n.type === 'quadro').map(caixaDoNo)
      const canto = lugarDoTemplate(centro, tamanhoDo(t), quadros)
      void inserir(t, canto).then((n) => {
        if (n > 0) avisar(`${t.nome} inserido, ${n} blocos`)
      })
    },
    [area, instancia, nos, inserir, avisar],
  )

  // o convite da lousa vazia (LousaVazia) escolhe um cartao sem abrir o painel
  useEffect(() => aoPedirTemplate(escolher), [escolher])

  return { painel: aberto ? <PainelTemplates aoEscolher={escolher} aoFechar={fechar} /> : null }
}
