/*
 * Tamanho da letra, negrito e arrumar os blocos na barra da selecao (Fatia 52).
 *   ┌ A⁻ │ 14 │ A⁺  B ┐   o numero abre os tamanhos prontos; com letras diferentes, aparece "–"
 */
import type { JSX } from 'react'
import { LETRAS } from '../../../../shared/blocos/letra'
import { Icone } from '../../componentes/Icone'
import type { NomeIcone } from '../../componentes/icones'
import { ARRUMACOES, type Arrumacao } from './arrumar'
import { Acao, Controle, MenuBarra, type Grupo } from './BarraPecas'

export function GrupoLetra({ r, aberto, abrir, fechar, mudar, letra, andarLetra }: Grupo & { letra(px: number): void; andarLetra(sentido: 1 | -1): void }): JSX.Element | null {
  if (!r.letras) return null
  const atual = r.letras.length === 1 ? r.letras[0]! : null
  const negrito = !!r.negritos?.every(Boolean)
  const itens = LETRAS.map((px) => ({
    chave: String(px),
    rotulo: `Letra ${px}`,
    atual: px === atual,
    conteudo: <span>{px}</span>,
    escolher: () => letra(px),
  }))
  return (
    <span data-menu="tamanho">
      <Acao titulo="Diminuir a letra" fazer={() => andarLetra(-1)}><Icone nome="letra-menor" /></Acao>
      <Controle nome="tamanho" titulo="Tamanho da letra" classe="barra-letra" aberto={aberto} abrir={abrir}
        menu={<MenuBarra classe="barra-menu-letras" itens={itens} fechar={fechar} />}
      >
        <span className="barra-letra-px">{atual ?? '–'}</span>
      </Controle>
      <Acao titulo="Aumentar a letra" fazer={() => andarLetra(1)}><Icone nome="letra-maior" /></Acao>
      {r.negritos && (
        <button type="button" className={`barra-botao barra-negrito${negrito ? ' ligado' : ''}`} aria-pressed={negrito} title="Negrito" aria-label="Negrito" onClick={() => mudar({ negrito: !negrito })}>
          B
        </button>
      )}
    </span>
  )
}

const ICONE: Record<Arrumacao, NomeIcone> = {
  esquerda: 'arr-esquerda', centro: 'arr-centro', direita: 'arr-direita', cima: 'arr-cima', meio: 'arr-meio', baixo: 'arr-baixo',
  'distribuir-h': 'arr-vao-h', 'distribuir-v': 'arr-vao-v', 'mesma-largura': 'arr-largura', 'mesma-altura': 'arr-altura',
}

/** Alinhar, distribuir e igualar: aparece com dois ou mais blocos escolhidos. */
export function GrupoArrumar({ quantos, aberto, abrir, fechar, arrumar }: Pick<Grupo, 'aberto' | 'abrir' | 'fechar'> & { quantos: number; arrumar(como: Arrumacao): void }): JSX.Element | null {
  if (quantos < 2) return null
  const itens = ARRUMACOES.map((a) => ({
    chave: a.id,
    rotulo: quantos < a.minimo ? `${a.nome} (precisa de ${a.minimo} blocos)` : a.nome,
    atual: false,
    conteudo: <Icone nome={ICONE[a.id]} />,
    escolher: () => arrumar(a.id),
  }))
  return (
    <span data-menu="arrumar">
      <Controle nome="arrumar" titulo="Alinhar e distribuir" aberto={aberto} abrir={abrir}
        menu={<MenuBarra classe="barra-menu-arrumar" itens={itens} fechar={fechar} />}
      >
        <Icone nome="arr-esquerda" />
      </Controle>
    </span>
  )
}
