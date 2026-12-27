import { useMemo, useState } from 'react'
import { contarNos, filhosDe, NumeroCru } from './dados'

/** Quantos filhos aparecem por vez: uma lista de milhares nao trava o leitor. */
const POR_VEZ = 100
/** Acima disto "Abrir tudo" fica desligado. */
const TETO_ABRIR_TUDO = 3_000

type Padrao = 'inicio' | 'tudo' | 'nada'

function Valor({ valor }: { valor: unknown }): React.JSX.Element {
  if (valor instanceof NumeroCru) return <span className="cod-numero">{valor.escrito}</span>
  if (typeof valor === 'string') return <span className="cod-texto">{JSON.stringify(valor)}</span>
  return <span className={typeof valor === 'number' ? 'cod-numero' : 'cod-palavra'}>{String(valor)}</span>
}

function No({ chave, valor, nivel, padrao }: { chave: string | null; valor: unknown; nivel: number; padrao: Padrao }): React.JSX.Element {
  const filhos = filhosDe(valor)
  const [aberto, setAberto] = useState(() => padrao === 'tudo' || nivel === 0 || (padrao === 'inicio' && nivel === 1 && (filhos?.length ?? 0) <= 20))
  const [ate, setAte] = useState(POR_VEZ)
  const nome = chave !== null && <span className="cod-nome">{chave}: </span>
  if (!filhos || filhos.length === 0) {
    return (
      <div className="json-linha">
        {nome}
        {filhos ? <span className="json-conta">{Array.isArray(valor) ? '[ ] vazia' : '{ } vazio'}</span> : <Valor valor={valor} />}
      </div>
    )
  }
  const conta = Array.isArray(valor) ? `[ ${filhos.length} ${filhos.length === 1 ? 'item' : 'itens'} ]` : `{ ${filhos.length} ${filhos.length === 1 ? 'campo' : 'campos'} }`
  return (
    <div>
      <button type="button" className="json-linha json-abre" aria-expanded={aberto} onClick={() => setAberto((a) => !a)}>
        {nome}
        <span className="json-conta">{conta}</span>
      </button>
      {aberto && (
        <div className="json-filhos">
          {filhos.slice(0, ate).map(([k, v]) => (
            <No key={k} chave={k} valor={v} nivel={nivel + 1} padrao={padrao} />
          ))}
          {filhos.length > ate && (
            <button type="button" className="leitor-mais" onClick={() => setAte((n) => n + POR_VEZ)}>
              Mostrar mais ({filhos.length - ate} escondidos)
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/** O JSON em partes que abrem e fecham (D116). */
export function ArvoreJson({ valor }: { valor: unknown }): React.JSX.Element {
  const [vez, setVez] = useState<{ n: number; padrao: Padrao }>({ n: 0, padrao: 'inicio' })
  const grande = useMemo(() => contarNos(valor, TETO_ABRIR_TUDO) >= TETO_ABRIR_TUDO, [valor])
  const por = (padrao: Padrao): void => setVez(({ n }) => ({ n: n + 1, padrao }))
  return (
    <>
      <div className="leitor-barra">
        <button type="button" className="leitor-alterna" disabled={grande} title={grande ? 'Arquivo grande: abra só a parte que interessa' : undefined} onClick={() => por('tudo')}>
          Abrir tudo
        </button>
        <button type="button" className="leitor-alterna" onClick={() => por('nada')}>
          Fechar tudo
        </button>
      </div>
      <div className="leitor-json">
        <No key={vez.n} chave={null} valor={valor} nivel={0} padrao={vez.padrao} />
      </div>
    </>
  )
}
