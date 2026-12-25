// R3.13 (D62), F5b: quadro dormindo. O main fechou o terminal (parado ha 2 h, ou pela lua do cabecalho, D112); no lugar do terminal fica
// este veu listrado com a mao e o "Acordar". Acordar remonta o terminal: o main abre de novo e o Claude retoma a
// mesma conversa. A faixa de estado diz "Dormindo · acorda quando você escrever" (estadoDaFaixa.ts).
import { useEffect, useState } from 'react'
import type { Quadro } from '../../../shared/model'
import { Luvinha } from '../componentes/Luvinha'
import { avisarQueAcordou } from '../componentes/poseDaLuva'

export interface Sono {
  dormindo: boolean
  /** Quantas vezes acordou: entra na chave do terminal, para a saida do terminal antigo nao valer no novo. */
  despertares: number
  acordar(): void
}

/** Dormindo agora? Comeca do salvo (o app aberto de novo nao acorda ninguem) e escuta o main. */
export function useDormindo(quadro: Quadro): Sono {
  const [dormindo, setDormindo] = useState(!!quadro.dormindo)
  const [despertares, setDespertares] = useState(0)
  useEffect(
    () =>
      window.lousa.agentes.aoDormir((id) => {
        if (id === quadro.id) setDormindo(true)
      }),
    [quadro.id],
  )
  return {
    dormindo,
    despertares,
    acordar: () => {
      if (!dormindo) return
      setDormindo(false)
      setDespertares((d) => d + 1)
      avisarQueAcordou(quadro.id) // a luvinha do topo reabre se era a ultima dormindo
    },
  }
}

/** As linhas borradas do veu: so desenho (o terminal ja fechou; nao ha texto para mostrar). */
const LINHAS = [62, 78, 54, 70]

export function CapaDormindo({ aoAcordar }: { aoAcordar(): void }): React.JSX.Element {
  return (
    <div className="quadro-dormindo nodrag" role="status" aria-label="Dormindo: o terminal fechou para liberar memória e processador. Acordar abre de novo.">
      <div className="quadro-dormindo-borrado" aria-hidden="true">
        {LINHAS.map((largura, i) => (
          <span key={i} style={{ width: `${largura}%` }} />
        ))}
      </div>
      <div className="quadro-dormindo-meio">
        <Luvinha tamanho={34} forma="fechada" respira={false} className="quadro-dormindo-mao" />
        <button className="quadro-dormindo-acordar" onClick={aoAcordar}>
          Acordar
        </button>
      </div>
    </div>
  )
}
