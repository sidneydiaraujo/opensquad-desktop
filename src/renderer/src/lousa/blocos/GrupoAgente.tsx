// Grupo do agente na barra da selecao (F4, T40.3): "Mandar ao agente" abre o popover; com 1 bloco so, "Abrir
// agente" (T40.4) aparece quando a lousa passa o que fazer.
import { useEffect, useRef, useState, type JSX } from 'react'
import { IconeAviao, IconePrompt } from './BarraSelecao.icones'
import { PopoverMandar } from './PopoverMandar'

export function GrupoAgente({ ids, abrirAgente }: { ids: string[]; abrirAgente?: (blocoId: string) => void }): JSX.Element {
  const [aberto, setAberto] = useState(false)
  const item = useRef<HTMLSpanElement>(null)
  const chave = ids.join(',')
  // a selecao mudou: o popover era de outros blocos
  useEffect(() => setAberto(false), [chave])
  useEffect(() => {
    if (!aberto) return
    const fora = (e: PointerEvent): void => {
      if (!item.current?.contains(e.target as Node)) setAberto(false)
    }
    document.addEventListener('pointerdown', fora, true)
    return () => document.removeEventListener('pointerdown', fora, true)
  }, [aberto])
  const fechar = (): void => {
    setAberto(false)
    requestAnimationFrame(() => item.current?.querySelector<HTMLElement>('.barra-botao')?.focus())
  }
  const unico = ids.length === 1 ? ids[0] : undefined
  return (
    <span className="barra-item" ref={item}>
      <button
        type="button"
        className="barra-botao barra-agente"
        title="Mandar ao agente"
        aria-label="Mandar ao agente"
        aria-haspopup="dialog"
        aria-expanded={aberto}
        onClick={() => setAberto(!aberto)}
      >
        <IconeAviao />
      </button>
      {unico && abrirAgente && (
        <button type="button" className="barra-botao" title="Abrir agente" aria-label="Abrir agente" onClick={() => abrirAgente(unico)}>
          <IconePrompt />
        </button>
      )}
      {aberto && <PopoverMandar ids={ids} fechar={fechar} />}
    </span>
  )
}
