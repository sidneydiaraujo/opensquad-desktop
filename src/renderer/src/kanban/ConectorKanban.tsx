// O conector pontilhado da etiqueta ate o botao do kanban no cabecalho do quadro (Fatia 47). A etiqueta e filha do no
// do quadro, entao tudo aqui e em pixels do quadro (sem o zoom da lousa): o botao e medido na tela e dividido pelo
// zoom. Fica ambar quando ha pedido de permissao.
import { useEffect, useState, type RefObject } from 'react'
import { caminhoDoConector } from './layout'

/** Vao entre o alto do quadro e a base da etiqueta (css: kanban-etiqueta.css, `.kv-etiqueta`). */
export const VAO_ETIQUETA = 38

interface Medida {
  d: string
  bx: number
  by: number
  lx: number
  ly: number
}

function medir(cartao: HTMLElement, largura: number): Medida | null {
  const botao = cartao.querySelector<HTMLElement>('.quadro-kanban')
  if (!botao || cartao.offsetWidth === 0) return null
  const c = cartao.getBoundingClientRect()
  const b = botao.getBoundingClientRect()
  const zoom = c.width / cartao.offsetWidth
  const bx = Math.round((b.left + b.width / 2 - c.left) / zoom)
  const by = Math.round((b.top - c.top) / zoom) + 2
  const meio = cartao.offsetWidth / 2
  const ly = -VAO_ETIQUETA - 1
  const { d, lx } = caminhoDoConector({ bx, by, ly, esq: meio - largura / 2, dir: meio + largura / 2 })
  return { d, bx, by, lx, ly }
}

interface Props {
  /** O contêiner da etiqueta, filho do quadro (o conector sai do quadro, o pai dele). */
  raiz: RefObject<HTMLDivElement | null>
  largura: number
  aviso: boolean
}

export function ConectorKanban({ raiz, largura, aviso }: Props): React.JSX.Element | null {
  const [m, setM] = useState<Medida | null>(null)
  useEffect(() => {
    // o cartao e procurado a cada medida: o ref da etiqueta (pai deste componente) ainda e null no primeiro efeito,
    // porque o React liga os refs dos filhos antes dos do pai
    const refazer = (): void => {
      const cartao = raiz.current?.parentElement
      if (!cartao) return
      setM((antes) => {
        const novo = medir(cartao, largura)
        return antes && novo && antes.d === novo.d && antes.lx === novo.lx ? antes : novo
      })
    }
    refazer()
    // o botao muda de lugar sem o cartao mudar de tamanho (cabecalho que remonta, painel que chega): mede de novo a
    // cada segundo; a medida so troca quando muda de verdade
    const relogio = window.setInterval(refazer, 1000)
    const cartao = raiz.current?.parentElement
    const olho = new ResizeObserver(refazer)
    if (cartao) olho.observe(cartao)
    return () => {
      olho.disconnect()
      window.clearInterval(relogio)
    }
  }, [raiz, largura])
  if (!m) return null
  return (
    <svg className={`kv-conector${aviso ? ' aviso' : ''}`} aria-hidden="true">
      <path d={m.d} />
      <circle cx={m.bx} cy={m.by} r="4" />
      <circle cx={m.lx} cy={m.ly} r="4" />
    </svg>
  )
}
