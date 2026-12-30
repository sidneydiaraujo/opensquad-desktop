// O que aparece por fora do bloco (Fatia 53): etiquetas na borda de baixo, cadeado no canto e o botao do ramo a direita.
import type { JSX } from 'react'
import { NOME_ETIQUETA, type Bloco, type Cor, type Etiqueta } from '../../../../shared/blocos'
import { useUmOuDois } from './umOuDois'
import type { ComoRecolher } from './recolher'
import { Icone } from '../../componentes/Icone'
import '../../estilos/esquema.css'

export const COR_ETIQUETA: Record<Etiqueta, Cor> = { feito: 'verde', fazendo: 'azul', duvida: 'laranja', urgente: 'vermelho' }

/** Ramo do bloco: quantos a vista vem logo depois dele e, se esta recolhido, quantos guarda. */
export interface Ramo {
  filhos: number
  guardados: number
}

export function EnfeitesBloco({ bloco, ramo, aoRecolher }: { bloco: Bloco; ramo?: Ramo; aoRecolher(como: ComoRecolher): void }): JSX.Element {
  const etiquetas = bloco.tipo === 'frame' ? [] : (bloco.etiquetas ?? [])
  const fechado = !!ramo?.guardados
  const dica = fechado
    ? `${ramo.guardados === 1 ? 'Um bloco escondido' : `${ramo.guardados} blocos escondidos`}. Um clique mostra o próximo; dois cliques escondem tudo`
    : 'Um clique esconde o que vem à frente; dois cliques escondem tudo'
  const clicar = useUmOuDois(() => aoRecolher('passo'), () => aoRecolher('tudo'))
  return (
    <>
      {etiquetas.length > 0 && (
        <span className="bloco-fichas">
          {etiquetas.map((e) => (
            <span key={e} className="bloco-ficha" data-etiqueta={e}>
              <i style={{ background: `var(--bloco-contorno-${COR_ETIQUETA[e]})` }} />
              {NOME_ETIQUETA[e]}
            </span>
          ))}
        </span>
      )}
      {bloco.travado && (
        <span className="bloco-tranca" title="Travado: clique no bloco para destravar">
          <Icone nome="cadeado" tamanho={12} />
        </span>
      )}
      {ramo && (fechado || ramo.filhos > 0) && (
        <button type="button" className={`bloco-ramo nodrag nopan${fechado ? ' fechado' : ''}`} title={dica} aria-label={dica} onDoubleClick={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            // pelo teclado (detail 0) nao ha dois cliques: Shift+Enter esconde tudo
            if (e.detail > 0) clicar()
            else aoRecolher(e.shiftKey ? 'tudo' : 'passo')
          }}
        >
          {fechado ? `+${ramo.guardados}` : '−'}
        </button>
      )}
    </>
  )
}
