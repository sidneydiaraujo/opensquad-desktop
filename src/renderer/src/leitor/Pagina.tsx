import { useLayoutEffect, useRef, useState } from 'react'
import { enderecoDaPrevia } from '../../../shared/previa'
import { Icone } from '../componentes/Icone'
import { medidaDaPagina, type JeitoDaPagina } from './medida'

interface Props {
  repoId: string
  relativo: string
  versao: number
  aoRecarregar(): void
}

const JEITOS: { id: JeitoDaPagina; nome: string }[] = [
  { id: 'computador', nome: 'Computador' },
  { id: 'celular', nome: 'Celular' },
]

/**
 * A pagina HTML de verdade (D116), num quadro isolado: origem propria (`previa://`), sem a ponte do app, sem download, sem
 * janela de alerta e sem trocar a tela do Mãozinha. `allow-same-origin` vale para a origem dela, nao para a do app.
 */
export function Pagina({ repoId, relativo, versao, aoRecarregar }: Props): React.JSX.Element {
  const area = useRef<HTMLDivElement>(null)
  const [tamanho, setTamanho] = useState<{ largura: number; altura: number } | null>(null)
  const [jeito, setJeito] = useState<JeitoDaPagina>('computador')

  useLayoutEffect(() => {
    const el = area.current
    if (!el) return
    const medir = (): void => {
      if (el.clientWidth > 0 && el.clientHeight > 0) setTamanho({ largura: el.clientWidth, altura: el.clientHeight })
    }
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    return () => observador.disconnect()
  }, [])

  const m = tamanho && medidaDaPagina(jeito, tamanho)
  return (
    <div className="leitor-pagina">
      <div className="leitor-barra">
        <div className="leitor-segmentos" role="radiogroup" aria-label="Tamanho da página">
          {JEITOS.map((j) => (
            <button key={j.id} type="button" role="radio" aria-checked={jeito === j.id} onClick={() => setJeito(j.id)}>
              {j.nome}
            </button>
          ))}
        </div>
        {m && m.escala < 0.995 && <small>{Math.round(m.escala * 100)}% do tamanho</small>}
        <button type="button" className="leitor-acao" title="Recarregar a página" aria-label="Recarregar a página" onClick={aoRecarregar}>
          <Icone nome="reinicia" tamanho={16} />
        </button>
      </div>
      <div ref={area} className={`leitor-moldura ${jeito}`}>
        {m && (
          <div className="leitor-folha" style={{ width: m.largura * m.escala, height: m.altura * m.escala }}>
            <iframe
              key={versao}
              title={`Página ${relativo}`}
              src={enderecoDaPrevia(repoId, relativo, versao)}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              style={{ width: m.largura, height: m.altura, transform: `scale(${m.escala})` }}
            />
          </div>
        )}
      </div>
    </div>
  )
}
