import { useEffect, useMemo, useRef, useState, type JSX, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import type { DocumentoBlocos } from '../../../../shared/blocos'
import { Icone } from '../../componentes/Icone'
import { escolher, mostrar, type Base } from './base'
import { janela } from './janelas'
import { procurar } from './procurar'
import { trazerAVista } from './useEsquema'

const ESPERA_MS = 180

/** Ctrl+F na lousa: leva ate cada bloco com o texto e apaga os outros enquanto a busca esta aberta. */
export function Busca({ base, doc }: { base: Base; doc: DocumentoBlocos }): JSX.Element {
  const [termo, setTermo] = useState('')
  const [vez, setVez] = useState(0)
  const campo = useRef<HTMLInputElement>(null)
  const [vista] = useState(() => base.instancia.current?.getViewport())
  const chave = useMemo(() => procurar(doc, termo).join(','), [doc, termo])
  const ids = useMemo(() => (chave ? chave.split(',') : []), [chave])
  const atual = ids[vez % Math.max(1, ids.length)]

  useEffect(() => campo.current?.focus(), [])
  useEffect(() => {
    if (!atual) return
    const t = window.setTimeout(() => {
      void trazerAVista(base, atual).then(() => {
        const b = base.docRef.current.blocos.find((x) => x.id === atual)
        const zoom = base.instancia.current?.getZoom() ?? 1
        if (b) mostrar(base, b.caixa, { folga: 520, maximo: Math.max(0.9, Math.min(1.2, zoom)) })
      })
    }, ESPERA_MS)
    return () => window.clearTimeout(t)
  }, [atual, base])

  const fechar = (): void => {
    janela.por(null)
    if (atual) escolher(base, [atual])
    else if (vista) void base.instancia.current?.setViewport(vista, { duration: 250 })
  }
  const andar = (passo: 1 | -1): void => setVez((v) => (ids.length === 0 ? 0 : (v + passo + ids.length) % ids.length))
  const tecla = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') fechar()
    else if (e.key === 'Enter') andar(e.shiftKey ? -1 : 1)
    else return
    e.preventDefault()
    e.stopPropagation()
  }
  const no = (id: string): string => `.react-flow__node-bloco[data-id="${CSS.escape(id)}"]`
  return createPortal(
    <div className="busca-lousa" role="search" onKeyDown={tecla}>
      {/* apaga quem nao tem o texto sem redesenhar bloco nenhum */}
      {termo.trim() !== '' && (
        <style>{`.react-flow__node-bloco, .react-flow__edges, .react-flow__edgelabel-renderer { opacity: 0.2; }
          ${ids.length > 0 ? `${ids.map(no).join(',')} { opacity: 1; }` : ''}
          ${atual ? `${no(atual)} { outline: 3px solid var(--marca); outline-offset: 5px; border-radius: 6px; }` : ''}`}</style>
      )}
      <Icone nome="busca" tamanho={16} />
      <input
        ref={campo}
        placeholder="Procurar na lousa"
        aria-label="Procurar na lousa"
        value={termo}
        onChange={(e) => {
          setTermo(e.target.value)
          setVez(0)
        }}
      />
      <output>{termo.trim() === '' ? '' : ids.length > 0 ? `${(vez % ids.length) + 1} de ${ids.length}` : 'nada'}</output>
      <button type="button" title="Anterior (Shift+Enter)" aria-label="Anterior" onClick={() => andar(-1)}><Icone nome="sobe" tamanho={16} /></button>
      <button type="button" title="Próximo (Enter)" aria-label="Próximo" onClick={() => andar(1)}><Icone nome="desce" tamanho={16} /></button>
      <button type="button" title="Fechar (Esc)" aria-label="Fechar" onClick={fechar}><Icone nome="x" tamanho={16} /></button>
    </div>,
    document.body,
  )
}
