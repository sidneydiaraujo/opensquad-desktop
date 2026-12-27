import { useState } from 'react'

const POR_VEZ = 300

/** CSV em tabela (D116): a primeira linha e o cabecalho, que fica parado no alto ao rolar. */
export function Tabela({ linhas }: { linhas: string[][] }): React.JSX.Element {
  const [ate, setAte] = useState(POR_VEZ)
  const [cabeca = [], ...resto] = linhas
  if (linhas.length === 0) return <p className="leitor-vazio">Tabela vazia.</p>
  return (
    <div className="leitor-tabela">
      <table>
        <thead>
          <tr>
            <th aria-label="Linha" />
            {cabeca.map((c, i) => (
              <th key={i}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {resto.slice(0, ate).map((linha, n) => (
            <tr key={n}>
              <td className="tabela-numero">{n + 1}</td>
              {linha.map((c, i) => (
                <td key={i}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {resto.length > ate && (
        <button type="button" className="leitor-mais" onClick={() => setAte((n) => n + POR_VEZ)}>
          Mostrar mais ({resto.length - ate} linhas escondidas)
        </button>
      )}
    </div>
  )
}
