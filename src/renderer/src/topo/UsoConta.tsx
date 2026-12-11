// Uso da sessao (5 h) e da semana de cada conta Claude (T20.2): o dado vem dos agentes da conta (T20.1),
// com uma inscricao so, fora do React. A tag do topo (TagUsoPro), o painel da ilha, os Ajustes e o Novo quadro leem daqui.
import { useEffect, useState, useSyncExternalStore } from 'react'
import type { PerfilComConta, UsoConta } from '../../../shared/model'
import '../estilos/uso.css'
import { contasPro, vistaDoUso, type ContaPro, type VistaUso } from './uso'

let mapa: ReadonlyMap<string, UsoConta> = new Map()
const ouvintes = new Set<() => void>()
let inscrito = false

function guardar(uso: UsoConta): void {
  const atual = mapa.get(uso.perfilId)
  if (atual && atual.quando > uso.quando) return
  mapa = new Map(mapa).set(uso.perfilId, uso)
  for (const ouvinte of ouvintes) ouvinte()
}

function inscrever(ouvinte: () => void): () => void {
  if (!inscrito) {
    inscrito = true
    window.lousa.perfis.aoUso(guardar)
    window.lousa.perfis
      .uso()
      .then((lista) => lista.forEach(guardar))
      .catch(() => {
        // sem uso: nenhuma conta e PRO ainda
      })
  }
  ouvintes.add(ouvinte)
  return () => ouvintes.delete(ouvinte)
}

/** Redesenha de tempos em tempos: "zera em", "visto há" e o 0% de quem ja zerou andam sozinhos. */
function useTique(ms = 30_000): void {
  const [, setTique] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTique((t) => t + 1), ms)
    return () => clearInterval(id)
  }, [ms])
}

/** O uso de uma conta so (Contas nos Ajustes, Novo quadro); null = sem dado de limite ainda. */
export function useUsoConta(perfilId: string): VistaUso | null {
  const uso = useSyncExternalStore(inscrever, () => mapa).get(perfilId)
  useTique()
  return vistaDoUso(uso, Date.now())
}

/** As contas PRO (com dado de limite de uso), cada uma com a sua vista; muda quando o uso chega e a cada tique. */
export function useContasPro(perfis: readonly PerfilComConta[]): Array<ContaPro<PerfilComConta>> {
  const usos = useSyncExternalStore(inscrever, () => mapa)
  useTique()
  // a hora de agora, nao a do ultimo tique: o dado que acabou de chegar tambem conta certo
  return contasPro(perfis, usos, Date.now())
}

/** As linhas do uso no balao da conta: "Sessão 42% · zera em 2h10", "Semana 18% · zera sex 09:00", "visto agora". */
export function UsoNoBalao({ vista }: { vista: VistaUso }): React.JSX.Element {
  return (
    <div className={`uso-balao${vista.velho ? ' uso-velho' : ''}`}>
      {vista.linhas.map((l) => (
        <div key={l}>{l}</div>
      ))}
      <div className="apagado">{vista.visto}</div>
    </div>
  )
}
