import { useState, type JSX, type KeyboardEvent as TeclaReact } from 'react'
import { LIMITES_BLOCOS, type Conector } from '../../../../shared/blocos'
import type { CamposConector } from '../../../../shared/blocos/ops'
import { Icone } from '../../componentes/Icone'
import { camposInvertidos } from '../esquema/ligar'
import { useCaberNaJanela, useFecharFora } from './flutuante'
import { Linha } from './LinhaEscolha'
import { LinhasDaSeta } from './LinhasDaSeta'
import { LETRAS_ROTULO } from './opcoesConector'
import '../../estilos/barra-selecao.css'
import '../../estilos/menu-conector.css'
import '../../estilos/time.css'

export interface PedidoMenuConector {
  id: string
  x: number // posicao do clique na tela
  y: number
  /** Duplo clique: o menu ja abre no campo do rotulo. */
  escrevendo: boolean
}

interface Props {
  conector: Conector
  x: number
  y: number
  escrevendo: boolean
  aoMudar(campos: CamposConector): void
  aoApagar(): void
  /** Encaixar um bloco no meio: so em seta entre dois blocos. */
  aoInserir?(): void
  aoFechar(): void
}

/** Campo do rotulo: Enter guarda (vazio apaga), Esc cancela. */
function CampoRotulo(p: { inicial: string; guardar(texto: string): void; cancelar(): void }): JSX.Element {
  const [texto, setTexto] = useState(p.inicial)
  const tecla = (e: TeclaReact<HTMLInputElement>): void => {
    if (e.key === 'Enter') p.guardar(texto)
    else if (e.key !== 'Escape') return
    else p.cancelar()
    // o Esc do campo nao fecha o menu inteiro (o ouvinte do documento nao o ve)
    e.preventDefault()
    e.stopPropagation()
  }
  return (
    <input
      className="menu-conector-campo"
      aria-label="Rótulo da linha"
      placeholder="Rótulo (vazio apaga)"
      autoFocus
      maxLength={LIMITES_BLOCOS.letras.rotulo}
      value={texto}
      onChange={(e) => setTexto(e.target.value)}
      onKeyDown={tecla}
    />
  )
}

/** Menu da linha do conector (T39.5): estilo, seta, traco, cor, rotulo e apagar. Cada item manda uma op. */
export function MenuConector({ conector: c, x, y, escrevendo, aoMudar, aoApagar, aoInserir, aoFechar }: Props): JSX.Element {
  const caixa = useFecharFora(aoFechar)
  const [campo, setCampo] = useState(escrevendo)
  const lugar = useCaberNaJanela(caixa, x, y)
  // aberto pelo duplo clique: cancelar o campo fecha o menu; aberto pelo clique, volta aos itens
  const invertida = camposInvertidos(c)
  const cancelar = escrevendo ? aoFechar : () => setCampo(false)
  return (
    <div ref={caixa} className="conta-menu menu-conector" role="menu" aria-label="Linha" style={lugar}>
      <LinhasDaSeta setas={[c]} mudar={(campos) => aoMudar(campos(c))} />
      <hr className="menu-linha-divisa" />
      {campo ? (
        <CampoRotulo
          inicial={c.rotulo ?? ''}
          guardar={(rotulo) => {
            aoMudar({ rotulo })
            aoFechar()
          }}
          cancelar={cancelar}
        />
      ) : (
        <button type="button" className="conta-menu-item" role="menuitem" onClick={() => setCampo(true)}>
          <Icone nome="lapis" tamanho={14} /> Escrever rótulo
        </button>
      )}
      {c.rotulo && !campo && (
        <Linha rotulo="Letra" grupo="Letra do rótulo" escolhas={LETRAS_ROTULO} atual={c.letra ?? 'p'} escolher={(letra) => aoMudar({ letra })} />
      )}
      {invertida && (
        <button type="button" className="conta-menu-item" role="menuitem" onClick={() => aoMudar(invertida)}>
          <Icone nome="troca" tamanho={14} /> Inverter a seta
        </button>
      )}
      {aoInserir && (
        <button type="button" className="conta-menu-item" role="menuitem" onClick={aoInserir}>
          <Icone nome="mais" tamanho={14} /> Bloco no meio
        </button>
      )}
      {c.dobra && (
        <button type="button" className="conta-menu-item" role="menuitem" onClick={() => aoMudar({ dobra: null })}>
          <Icone nome="reta" tamanho={14} /> Endireitar
        </button>
      )}
      <button type="button" className="conta-menu-item menu-linha-remover" role="menuitem" onClick={aoApagar}>
        <Icone nome="lixo" tamanho={14} /> Apagar linha
      </button>
    </div>
  )
}
