// Botao do modo (T38.6) dentro dos controles da lousa: mostra o modo atual (seta ou mao). SVG proprio, sem emoji.
import { ControlButton } from '@xyflow/react'
import type { JSX } from 'react'
import { tituloDoModo, type ModoLousa } from './modoLousa'

const IconeSeta = (): JSX.Element => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" aria-hidden="true">
    <path d="M5 3l14 8-6 1.5L10 19z" />
  </svg>
)

const IconeMao = (): JSX.Element => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V5.5a1.5 1.5 0 0 1 3 0V12M17 8.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.5a6 6 0 0 1-4.8-2.4L4.6 15a1.6 1.6 0 0 1 2.5-2L8 14" />
  </svg>
)

export function BotaoModo({ modo, aoAlternar }: { modo: ModoLousa; aoAlternar(): void }): JSX.Element {
  const titulo = tituloDoModo(modo)
  return (
    <ControlButton className="botao-modo" data-modo={modo} title={titulo} aria-label={titulo} onClick={aoAlternar}>
      {modo === 'selecionar' ? <IconeSeta /> : <IconeMao />}
    </ControlButton>
  )
}
