// Botao "Templates" nos controles, o painel e a insercao (F5, T41.3).
import { ControlButton, type ReactFlowInstance } from '@xyflow/react'
import { useCallback, useEffect, useState, type JSX, type RefObject } from 'react'
import { tamanhoDo } from '../../../../shared/templates/instanciar'
import type { Template } from '../../../../shared/templates/tipo'
import type { AcoesSelecao } from '../blocos/useSelecaoBlocos'
import { aoPedirTemplates } from '../foco'
import { caixaDoNo, type NoLousa } from '../nos'
import { lugarDoTemplate } from './lugarDoTemplate'
import { PainelTemplates } from './PainelTemplates'

interface Opcoes {
  instancia: RefObject<ReactFlowInstance<NoLousa> | null>
  area: RefObject<HTMLDivElement | null>
  nos: NoLousa[]
  inserir: AcoesSelecao['inserirTemplate']
  avisar(texto: string): void
}

const IconeTemplates = (): JSX.Element => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" aria-hidden="true">
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
  </svg>
)

export function useTemplates({ instancia, area, nos, inserir, avisar }: Opcoes): { botao: JSX.Element; painel: JSX.Element | null } {
  const [aberto, setAberto] = useState(false)
  const abrir = useCallback(() => setAberto(true), [])
  const fechar = useCallback(() => setAberto(false), [])
  // Ctrl+K "Inserir template"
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

  const botao = (
    <ControlButton className="botao-templates" title="Templates" aria-label="Templates" onClick={abrir}>
      <IconeTemplates />
    </ControlButton>
  )
  return { botao, painel: aberto ? <PainelTemplates aoEscolher={escolher} aoFechar={fechar} /> : null }
}
