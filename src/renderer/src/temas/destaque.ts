// Cor de destaque (F2): seis cores da marca, cada uma com o tom do tema claro e o do escuro. A troca mexe so
// nos tokens da marca (`--marca`, `--marca-hover`, `--marca-tx`): botao principal, ferramenta ativa, foco e
// selecao. Cor de estado (`--trab`, `--esp`, `--ok`, `--perigo`) nunca muda com o destaque.
// Valores do prototipo (proposta-c/app.js, `CORES`: claro / escuro). Desvios do prototipo:
//   turquesa claro: #0E8F9B -> #0D838E (F1a: 3,87 -> 4,51 com o texto branco do botao).
// Os outros onze tons passam do minimo (D87) como o prototipo os deu; nenhum foi mexido. O prototipo nao
// define o hover: aqui e o tom ~12% mais escuro no tema claro e ~14% mais claro no escuro (o grafite claro
// clareia, porque escurecer um quase preto nao se ve). O turquesa guarda o hover que ja existia.
// `marca-tx` (texto sobre a marca): branco no claro e #0D1416 no escuro, como no prototipo.
import type { NomeTema } from './contrato'

export const DESTAQUES_NOMES = ['turquesa', 'azul', 'roxo', 'rosa', 'verde', 'grafite'] as const
export type NomeDestaque = (typeof DESTAQUES_NOMES)[number]

export const DESTAQUE_PADRAO: NomeDestaque = 'turquesa'

export const TOKENS_DESTAQUE = ['marca', 'marca-hover', 'marca-tx'] as const
export type TokenDestaque = (typeof TOKENS_DESTAQUE)[number]
export type TonsDoDestaque = Record<TokenDestaque, string>

const TX_CLARO = '#FFFFFF'
const TX_ESCURO = '#0D1416'

const tom = (marca: string, hover: string, tx: string): TonsDoDestaque => ({
  marca,
  'marca-hover': hover,
  'marca-tx': tx,
})

export const DESTAQUES: Record<NomeDestaque, Record<NomeTema, TonsDoDestaque>> = {
  turquesa: {
    claro: tom('#0D838E', '#0B737D', TX_CLARO),
    escuro: tom('#2CC5D2', '#4AD3DE', TX_ESCURO),
  },
  azul: {
    claro: tom('#2D5FD3', '#2854BA', TX_CLARO),
    escuro: tom('#7FA0FF', '#91ADFF', TX_ESCURO),
  },
  roxo: {
    claro: tom('#6A4FF0', '#5D46D3', TX_CLARO),
    escuro: tom('#A08FFF', '#AD9FFF', TX_ESCURO),
  },
  rosa: {
    claro: tom('#C2367A', '#AB306B', TX_CLARO),
    escuro: tom('#F07AB0', '#F28DBB', TX_ESCURO),
  },
  verde: {
    claro: tom('#1C7F4F', '#197046', TX_CLARO),
    escuro: tom('#5FCF94', '#76D6A3', TX_ESCURO),
  },
  grafite: {
    claro: tom('#2B2D35', '#44464D', TX_CLARO),
    escuro: tom('#D9D7D0', '#DEDDD7', TX_ESCURO),
  },
}

/** Nome do destaque de verdade, ou `null`. */
export function destaqueValido(texto: string | null | undefined): NomeDestaque | null {
  return DESTAQUES_NOMES.find((n) => n === texto) ?? null
}

/** Os tons da marca para este destaque neste tema. */
export function tonsDoDestaque(destaque: NomeDestaque, tema: NomeTema): TonsDoDestaque {
  return DESTAQUES[destaque][tema]
}
