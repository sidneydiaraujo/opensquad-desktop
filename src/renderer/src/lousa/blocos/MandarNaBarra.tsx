// "Mandar para..." e "Abrir agente" na barra da selecao (F4 T40.3/T40.4, desenho F15b): o primeiro e o botao cheio
// da barra e abre o popover de enviar; o segundo fica apagado quando nao vale (mais de um bloco, ou a lousa nao
// passou o que fazer).
import { useEffect, useRef, useState, type JSX } from 'react'
import { Icone } from '../../componentes/Icone'
import { PopoverMandar } from './PopoverMandar'

export function MandarNaBarra({ ids, abrirAgente }: { ids: string[]; abrirAgente?: (blocoId: string) => void }): JSX.Element {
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
    requestAnimationFrame(() => item.current?.querySelector<HTMLElement>('.barra-agente')?.focus())
  }
  const unico = ids.length === 1 ? ids[0] : undefined
  const vale = !!unico && !!abrirAgente
  return (
    <>
      <span className="barra-item" ref={item}>
        <button
          type="button"
          className="barra-botao barra-agente"
          title="Mandar ao agente"
          aria-haspopup="dialog"
          aria-expanded={aberto}
          onClick={() => setAberto(!aberto)}
        >
          <Icone nome="envia" tamanho={16} />
          <span>Mandar para…</span>
        </button>
        {aberto && <PopoverMandar ids={ids} fechar={fechar} />}
      </span>
      <button
        type="button"
        className="barra-botao barra-abrir"
        title={vale ? 'Abrir um agente com este bloco' : 'Selecione um bloco só para abrir um agente com ele'}
        aria-label="Abrir agente"
        aria-disabled={!vale}
        onClick={() => {
          if (unico && abrirAgente) abrirAgente(unico)
        }}
      >
        <Icone nome="robo" tamanho={16} />
        <span>Abrir agente</span>
      </button>
    </>
  )
}
