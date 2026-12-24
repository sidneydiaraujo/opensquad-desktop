/*
 * Tamanho da letra, negrito e "encolher ate caber" na barra da selecao (Fatias 52 e 53).
 *   ┌ A⁻ │ 14 │ A⁺  B ┐   o numero abre os tamanhos prontos; com letras diferentes, aparece "–"
 */
import type { JSX } from 'react'
import { LETRAS } from '../../../../shared/blocos/letra'
import { Icone } from '../../componentes/Icone'
import { Acao, Controle, MenuBarra, type Grupo } from './BarraPecas'

export function GrupoLetra({ r, aberto, abrir, fechar, mudar, letra, andarLetra, caber }: Grupo & { letra(px: number): void; andarLetra(sentido: 1 | -1): void; caber(): void }): JSX.Element | null {
  if (!r.letras) return null
  const atual = r.letras.length === 1 ? r.letras[0]! : null
  const negrito = !!r.negritos?.every(Boolean)
  const cabe = !!r.cabem?.every(Boolean)
  const itens = LETRAS.map((px) => ({
    chave: String(px),
    rotulo: `Letra ${px}`,
    atual: !cabe && px === atual,
    conteudo: <span>{px}</span>,
    escolher: () => letra(px),
  }))
  return (
    <span data-menu="tamanho">
      <Acao titulo="Diminuir a letra" fazer={() => andarLetra(-1)}><Icone nome="letra-menor" /></Acao>
      <Controle nome="tamanho" titulo="Tamanho da letra" classe="barra-letra" aberto={aberto} abrir={abrir}
        menu={<MenuBarra classe="barra-menu-letras" itens={itens} fechar={fechar} />}
      >
        <span className="barra-letra-px">{cabe ? 'auto' : (atual ?? '–')}</span>
      </Controle>
      <Acao titulo="Aumentar a letra" fazer={() => andarLetra(1)}><Icone nome="letra-maior" /></Acao>
      {r.negritos && (
        <button type="button" className={`barra-botao barra-negrito${negrito ? ' ligado' : ''}`} aria-pressed={negrito} title="Negrito (Ctrl+B)" aria-label="Negrito" onClick={() => mudar({ negrito: !negrito })}>
          B
        </button>
      )}
      {r.cabem && (
        <button type="button" className={`barra-botao${cabe ? ' ligado' : ''}`} aria-pressed={cabe} title="Encolher a letra até caber" aria-label="Encolher a letra até caber" onClick={caber}>
          <Icone nome="caber" />
        </button>
      )}
    </span>
  )
}
