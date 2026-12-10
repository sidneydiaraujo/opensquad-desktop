// A abertura do app (F17, foto carregando.png): por cima de tudo, no fundo da lousa, a luva aberta girando,
// "Abrindo a Mãozinha" e quantos quadros voltam. Some com um fade curto quando a lousa carregou pela primeira vez
// (depois de um minimo, para dar tempo de ler) e, de qualquer jeito, em ate 4 s: ela nunca fica na frente.
// Nao tira nada do DOM do app (o smoke procura "Sidi v..." no texto da tela) e nunca pega clique.
import { useEffect, useState } from 'react'
import '../estilos/luvinha.css'
import { Luvinha } from './Luvinha'
import { fraseDaAbertura } from './poseDaLuva'

/** Ela nunca passa disto. */
const LIMITE_MS = 4000
/** O minimo na tela depois do app abrir, para a frase dar tempo de ser lida. */
const MINIMO_MS = 600
const FADE_MS = 250

interface Props {
  /** A lousa carregou pela primeira vez (o App ja sabe: aoMudarPastas). */
  carregou: boolean
  /** Quadros salvos; so vale depois de `carregou`. */
  quadros: number
}

type Fase = 'aberta' | 'saindo' | 'fim'

export function Abertura({ carregou, quadros }: Props): React.JSX.Element | null {
  const [fase, setFase] = useState<Fase>('aberta')
  const [minimoPassou, setMinimoPassou] = useState(false)

  useEffect(() => {
    const minimo = window.setTimeout(() => setMinimoPassou(true), MINIMO_MS)
    const limite = window.setTimeout(() => setFase((f) => (f === 'aberta' ? 'saindo' : f)), LIMITE_MS)
    return () => {
      window.clearTimeout(minimo)
      window.clearTimeout(limite)
    }
  }, [])

  useEffect(() => {
    if (carregou && minimoPassou) setFase((f) => (f === 'aberta' ? 'saindo' : f))
  }, [carregou, minimoPassou])

  useEffect(() => {
    if (fase !== 'saindo') return
    const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const fim = window.setTimeout(() => setFase('fim'), reduzido ? 0 : FADE_MS)
    return () => window.clearTimeout(fim)
  }, [fase])

  if (fase === 'fim') return null
  return (
    <div className={fase === 'saindo' ? 'abertura abertura-saindo' : 'abertura'} data-sobre-lousa role="status">
      <div>
        <Luvinha tamanho={96} forma="aberta" gira />
        <b className="abertura-titulo">Abrindo a Mãozinha</b>
        <small className="abertura-frase">{fraseDaAbertura(carregou ? quadros : null)}</small>
      </div>
    </div>
  )
}
