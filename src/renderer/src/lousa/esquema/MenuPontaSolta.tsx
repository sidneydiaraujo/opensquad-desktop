import { useCallback, useEffect, useRef, type JSX } from 'react'
import { createPortal } from 'react-dom'
import { novoIdBloco, type DocumentoBlocos } from '../../../../shared/blocos'
import { Icone } from '../../componentes/Icone'
import '../../estilos/lousa.css'
import '../../estilos/menu-conector.css'
import { useCaberNaJanela, useFecharFora } from '../blocos/flutuante'
import { opsBlocoNaPonta } from '../blocos/novoConector'
import { marcarRecemCriado } from '../blocos/recemCriados'
import type { Base } from './base'
import { pontaSolta } from './janelas'

/**
 * A seta foi solta no vazio (Fatia 55). Ela ja existe, solta: escolher poe um bloco na ponta; Esc ou um clique fora
 * deixa como esta.
 */
export function MenuPontaSolta({ base, doc }: { base: Base; doc: DocumentoBlocos }): JSX.Element | null {
  const p = pontaSolta.useValor()
  const seta = p && doc.conectores.find((c) => c.id === p.conectorId)
  return p && seta?.para.tipo === 'livre' ? <Opcoes key={p.conectorId} base={base} conectorId={p.conectorId} x={p.x} y={p.y} /> : null
}

function Opcoes({ base, conectorId, x, y }: { base: Base; conectorId: string; x: number; y: number }): JSX.Element {
  const fechar = useCallback(() => pontaSolta.por(null), [])
  const caixa = useFecharFora(fechar)
  const lugar = useCaberNaJanela(caixa, x, y)
  const primeiro = useRef<HTMLButtonElement>(null)
  useEffect(() => primeiro.current?.focus(), [])
  const por = (tipo: 'sticky' | 'forma') => (): void => {
    const seta = base.docRef.current.conectores.find((c) => c.id === conectorId)
    fechar()
    if (!seta) return
    const id = novoIdBloco()
    marcarRecemCriado(id)
    void base.enviar(opsBlocoNaPonta(base.docRef.current, seta, tipo, id))
  }
  return createPortal(
    <div ref={caixa} className="conta-menu menu-ponta-solta" role="menu" aria-label="O que pôr na ponta da seta" style={lugar}>
      <button ref={primeiro} type="button" className="conta-menu-item" role="menuitem" onClick={por('forma')}><Icone nome="formas" tamanho={16} /> Forma</button>
      <button type="button" className="conta-menu-item" role="menuitem" onClick={por('sticky')}><Icone nome="nota" tamanho={16} /> Bloco de notas</button>
      <hr className="menu-linha-divisa" />
      <button type="button" className="conta-menu-item" role="menuitem" onClick={fechar}><Icone nome="reta" tamanho={16} /> Deixar a seta solta</button>
    </div>,
    document.body,
  )
}
