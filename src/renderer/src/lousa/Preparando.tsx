// "Estamos preparando tudo" (Fatia 51): por cima do terminal enquanto o agente abre. O main diz a fase
// (terminais/preparo.ts); os passos mostram so o que acontece de verdade. Demorou, da para ver o terminal.
import { useEffect, useState } from 'react'
import type { FasePreparo } from '../../../shared/preparo'
import { Icone } from '../componentes/Icone'
import { Luvinha } from '../componentes/Luvinha'
import '../estilos/preparando.css'

/** Quando aparece o "Ver o terminal": antes disso quase sempre ja abriu. */
const DEMOROU_MS = 8_000
const SUMIR_MS = 220

/** A fase do terminal montado agora (`chave` muda quando ele reabre); null = nada por cima. */
export function usePreparo(quadroId: string, chave: string): { fase: FasePreparo | null; mudar(fase: FasePreparo | null): void; ver(): void } {
  const [estado, setEstado] = useState<{ chave: string; fase: FasePreparo } | null>(null)
  useEffect(
    () => window.lousa.preparo.aoMudar((id, fase) => id === quadroId && setEstado((e) => (e ? { ...e, fase } : e))),
    [quadroId],
  )
  return {
    fase: estado?.chave === chave ? estado.fase : null,
    mudar: (fase) => setEstado(fase && { chave, fase }),
    ver: () => void window.lousa.preparo.mostrar(quadroId),
  }
}

interface Props {
  fase: FasePreparo
  /** "Claude" ou "Codex". */
  agente: string
  pasta: string
  aoVer(): void
}

const ORDEM: FasePreparo[] = ['abrindo', 'confiando', 'ligando', 'pronto']

/** O passo ja passou, e o de agora ou ainda vem. */
function situacao(passo: FasePreparo, fase: FasePreparo): 'feito' | 'agora' | 'depois' {
  const [p, f] = [ORDEM.indexOf(passo), ORDEM.indexOf(fase)]
  return p < f ? 'feito' : p === f ? 'agora' : 'depois'
}

export function Preparando({ fase, agente, pasta, aoVer }: Props): React.JSX.Element | null {
  const acabou = fase === 'pronto' || fase === 'aberto'
  const [some, setSome] = useState(false)
  const [demorou, setDemorou] = useState(false)
  useEffect(() => {
    if (!acabou) return
    const t = window.setTimeout(() => setSome(true), SUMIR_MS)
    return () => window.clearTimeout(t)
  }, [acabou])
  useEffect(() => {
    const t = window.setTimeout(() => setDemorou(true), DEMOROU_MS)
    return () => window.clearTimeout(t)
  }, [])
  if (some) return null
  const passos: Array<[FasePreparo, string]> = [
    ['abrindo', `Abrindo o ${agente}`],
    ['confiando', `Confirmando a pasta ${pasta}`],
    ['ligando', 'Ligando as ferramentas e a conversa'],
  ]
  return (
    <div className={acabou ? 'preparando preparando-saindo' : 'preparando'} role="status" aria-live="polite">
      <div className="preparando-meio">
        <Luvinha tamanho={64} forma="aberta" gira />
        <strong className="preparando-titulo">Estamos preparando tudo</strong>
        <ul className="preparando-passos">
          {passos.map(([passo, texto]) => (
            <li key={passo} className={`preparando-${situacao(passo, fase)}`}>
              <span className="preparando-marca" aria-hidden="true">
                {situacao(passo, fase) === 'feito' && <Icone nome="check" tamanho={11} traco={3} />}
              </span>
              {texto}
            </li>
          ))}
        </ul>
        <button className={demorou ? 'preparando-ver nodrag' : 'preparando-ver nodrag preparando-ver-oculto'} tabIndex={demorou ? 0 : -1} onClick={aoVer}>
          Ver o terminal
        </button>
      </div>
    </div>
  )
}
