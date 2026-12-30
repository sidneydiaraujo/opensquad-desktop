/*
 * Tipo, traco, espessura, pontas e cor da seta: as fileiras do menu de uma linha (MenuConector) e, na barra da selecao,
 * as mesmas para todas as setas escolhidas de uma vez (Fatia 55). Valores diferentes: nada marcado.
 */
import type { JSX } from 'react'
import { CORES, type Conector } from '../../../../shared/blocos'
import type { CamposConector } from '../../../../shared/blocos/ops'
import type { NomeIcone } from '../../componentes/icones'
import { NOME_COR } from './barra'
import { DesenhoDaPonta } from './DefsPontas'
import { Linha, type Escolha } from './LinhaEscolha'
import { ESPESSURAS_MENU, ESTILOS, PONTAS, TRACOS, camposDaPonta, pontaDaSeta } from './opcoesConector'

/** Tipo da linha na ordem da foto (curva, degrau, reta); o nome vem de ESTILOS, o desenho dos icones do conjunto. */
const ICONE_TIPO: Record<Conector['estilo'], NomeIcone> = { curvo: 'curva', cotovelo: 'cotovelo', reto: 'reta' }
const TIPOS: ReadonlyArray<Escolha<Conector['estilo']>> = (['curvo', 'cotovelo', 'reto'] as const).flatMap((valor) => {
  const e = ESTILOS.find((x) => x.valor === valor)
  return e ? [{ valor, nome: e.nome, icone: ICONE_TIPO[valor] }] : []
})

/** Cada lado da seta escolhe a ponta dele, pelo desenho (Fatia 53). */
const pontas = (qual: 'de' | 'para') => PONTAS.map((p) => ({ ...p, desenho: <DesenhoDaPonta ponta={p.valor} qual={qual} /> }))
const COMECO = pontas('de')
const FIM = pontas('para')

export type MudarSetas = (campos: (c: Conector) => CamposConector) => void

export function LinhasDaSeta({ setas, mudar }: { setas: readonly Conector[]; mudar: MudarSetas }): JSX.Element {
  const comum = <T,>(de: (c: Conector) => T): T | null => {
    const valores = new Set(setas.map(de))
    return valores.size === 1 ? ([...valores][0] as T) : null
  }
  const cor = comum((c) => c.cor)
  return (
    <>
      <Linha rotulo="Tipo" grupo="Estilo" escolhas={TIPOS} atual={comum((c) => c.estilo)} escolher={(estilo) => mudar(() => ({ estilo }))} />
      <Linha rotulo="Traço" grupo="Traço" escolhas={TRACOS} atual={comum((c) => c.traco)} escolher={(traco) => mudar(() => ({ traco }))} />
      <Linha rotulo="Espessura" grupo="Espessura" escolhas={ESPESSURAS_MENU} atual={comum((c) => c.espessura ?? 'media')} escolher={(espessura) => mudar(() => ({ espessura }))} />
      <Linha rotulo="Começo" grupo="Começo" escolhas={COMECO} atual={comum((c) => pontaDaSeta(c, 'de'))} escolher={(p) => mudar((c) => camposDaPonta(c, 'de', p))} />
      <Linha rotulo="Fim" grupo="Fim" escolhas={FIM} atual={comum((c) => pontaDaSeta(c, 'para'))} escolher={(p) => mudar((c) => camposDaPonta(c, 'para', p))} />
      <div className="menu-conector-grupo" role="group" aria-label="Cor">
        <span className="menu-conector-nome">Cor</span>
        <span className="menu-conector-cores">
          {CORES.map((o) => (
            <button
              key={o}
              type="button"
              role="menuitemradio"
              aria-checked={o === cor}
              aria-label={NOME_COR[o]}
              title={NOME_COR[o]}
              className={`menu-conector-cor${o === cor ? ' atual' : ''}`}
              onClick={() => mudar(() => ({ cor: o }))}
            >
              <span className="barra-bolinha" style={{ background: `var(--bloco-${o})`, boxShadow: `inset 0 0 0 1.5px var(--bloco-contorno-${o})` }} />
            </button>
          ))}
        </span>
      </div>
    </>
  )
}
