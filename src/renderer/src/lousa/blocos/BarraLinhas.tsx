/*
 * O que a barra da selecao muda nas linhas (Fatia 55): o contorno das formas e dos frames e todas as setas escolhidas.
 * Os dois paineis ficam abertos depois de uma escolha: quem engrossa costuma tambem trocar o traco.
 */
import type { JSX, ReactNode } from 'react'
import type { Conector } from '../../../../shared/blocos'
import { Icone } from '../../componentes/Icone'
import '../../estilos/menu-conector.css'
import { Controle, type Grupo } from './BarraPecas'
import { Linha } from './LinhaEscolha'
import { LinhasDaSeta, type MudarSetas } from './LinhasDaSeta'
import { ESPESSURAS_MENU, TRACOS } from './opcoesConector'

function Painel({ nome, fechar, children }: { nome: string; fechar(): void; children: ReactNode }): JSX.Element {
  return (
    <div
      className="conta-menu menu-conector barra-painel"
      role="group"
      aria-label={nome}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return
        e.preventDefault()
        e.stopPropagation()
        fechar()
      }}
    >
      {children}
    </div>
  )
}

const unico = <T,>(v: readonly T[]): T | null => (v.length === 1 ? (v[0] as T) : null)

/** Traco e espessura do contorno: formas e frames juntos. */
export function GrupoContorno({ r, aberto, abrir, fechar, mudar }: Grupo): JSX.Element | null {
  if (!r.contornos) return null
  const { tracos, espessuras } = r.contornos
  return (
    <span data-menu="contorno">
      <Controle nome="contorno" titulo="Contorno: traço e espessura" aberto={aberto} abrir={abrir}
        menu={
          <Painel nome="Contorno" fechar={fechar}>
            <Linha rotulo="Traço" grupo="Traço do contorno" escolhas={TRACOS} atual={unico(tracos)} escolher={(bordaTraco) => mudar({ bordaTraco })} />
            <Linha rotulo="Espessura" grupo="Espessura do contorno" escolhas={ESPESSURAS_MENU} atual={unico(espessuras)} escolher={(bordaEspessura) => mudar({ bordaEspessura })} />
          </Painel>
        }
      >
        <Icone nome="contorno" />
      </Controle>
    </span>
  )
}

/** Todas as setas da selecao de uma vez. */
export function GrupoSetas({ setas, mudar, aberto, abrir, fechar }: { setas: readonly Conector[]; mudar: MudarSetas } & Pick<Grupo, 'aberto' | 'abrir' | 'fechar'>): JSX.Element | null {
  if (setas.length === 0) return null
  const titulo = setas.length === 1 ? 'A seta da seleção' : `As ${setas.length} setas da seleção`
  return (
    <span data-menu="setas">
      <Controle nome="setas" titulo={titulo} aberto={aberto} abrir={abrir}
        menu={
          <Painel nome={titulo} fechar={fechar}>
            <p className="barra-painel-titulo">{titulo}</p>
            <LinhasDaSeta setas={setas} mudar={mudar} />
          </Painel>
        }
      >
        <Icone nome="setas" />
      </Controle>
    </span>
  )
}
