// "Pastas | Histórico" no alto da lateral (D48): as duas ficam montadas, so uma aparece. O "‹" recolhe
// a lateral inteira (A32).
export type AbaLateral = 'pastas' | 'historico'

const ROTULOS: Record<AbaLateral, string> = { pastas: 'Pastas', historico: 'Histórico' }

interface Props {
  aba: AbaLateral
  aoTrocar(aba: AbaLateral): void
  aoRecolher(): void
}

export function AbasLateral({ aba, aoTrocar, aoRecolher }: Props): React.JSX.Element {
  return (
    <div className="abas-lateral" role="tablist" aria-label="Lateral">
      <button className="lateral-recolher" title="Recolher a lateral" aria-label="Recolher a lateral" onClick={aoRecolher}>
        ‹
      </button>
      {(Object.keys(ROTULOS) as AbaLateral[]).map((a) => (
        <button
          key={a}
          role="tab"
          aria-selected={aba === a}
          className={aba === a ? 'aba-lateral aba-lateral-ativa' : 'aba-lateral'}
          onClick={() => aoTrocar(a)}
        >
          {ROTULOS[a]}
        </button>
      ))}
    </div>
  )
}
