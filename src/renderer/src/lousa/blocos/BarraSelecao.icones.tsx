// Icones da barra da selecao (T38.5): SVG proprio, traco 1,75 em currentColor. Nenhum emoji na tela.
import type { JSX, ReactNode } from 'react'
import type { TipoForma } from '../../../../shared/blocos'
import { caminhoForma } from './formas'

function Icone({ children, tamanho = 18 }: { children: ReactNode; tamanho?: number }): JSX.Element {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

/** Seta ▾ de 10 px depois de cada controle que abre menu. */
export const IconeSeta = (): JSX.Element => (
  <Icone tamanho={10}>
    <path d="M6 9l6 6 6-6" strokeWidth={2.5} />
  </Icone>
)

export const IconeDuplicar = (): JSX.Element => (
  <Icone>
    <rect x="8" y="8" width="12" height="12" rx="2" />
    <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
  </Icone>
)

/** Frente: o quadrado de cima cheio, por cima do de tras. */
export const IconeFrente = (): JSX.Element => (
  <Icone>
    <rect x="4" y="4" width="11" height="11" rx="2" strokeDasharray="2.5 2.5" />
    <rect x="9" y="9" width="11" height="11" rx="2" fill="currentColor" fillOpacity={0.35} />
  </Icone>
)

/** Tras: o quadrado de tras cheio, por baixo do tracejado. */
export const IconeTras = (): JSX.Element => (
  <Icone>
    <rect x="4" y="4" width="11" height="11" rx="2" fill="currentColor" fillOpacity={0.35} />
    <rect x="9" y="9" width="11" height="11" rx="2" strokeDasharray="2.5 2.5" />
  </Icone>
)

export const IconeLixeira = (): JSX.Element => (
  <Icone>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
  </Icone>
)

export const IconeCerto = (): JSX.Element => (
  <Icone tamanho={14}>
    <path d="M5 12l5 5 9-10" />
  </Icone>
)

/** A forma desenhada com o mesmo caminho do bloco (viewBox 24x16). */
export function IconeForma({ forma, tamanho = 18 }: { forma: TipoForma; tamanho?: number }): JSX.Element {
  return (
    <svg width={tamanho} height={(tamanho * 16) / 24} viewBox="0 0 24 16" aria-hidden="true">
      <path d={caminhoForma(forma, 24, 16, 1)} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" />
    </svg>
  )
}

/** Mandar ao agente: aviao de papel. */
export const IconeAviao = (): JSX.Element => (
  <Icone>
    <path d="M21 3L10 14M21 3l-7 18-4-7-7-4 18-7z" />
  </Icone>
)

/** Abrir agente: o prompt `>_`. */
export const IconePrompt = (): JSX.Element => (
  <Icone>
    <path d="M5 7l5 5-5 5M12 18h7" />
  </Icone>
)
