// Secao Atalhos (F9a, foto ajustes-atalhos.png): a lista de config/atalhos.ts, uma tecla por cápsula.
import { ATALHOS } from './atalhos'

export function Teclas({ teclas }: { teclas: readonly string[] }): React.JSX.Element {
  return <span className="config-teclas">{teclas.map((t, i) => (t === '/' ? <span key={i}>/</span> : <kbd key={i}>{t}</kbd>))}</span>
}

export function SecaoAtalhos(): React.JSX.Element {
  return (
    <ul className="config-atalhos">
      {ATALHOS.map((a) => (
        <li key={a.nome}>
          <span>{a.nome}</span>
          <Teclas teclas={a.teclas} />
        </li>
      ))}
    </ul>
  )
}
