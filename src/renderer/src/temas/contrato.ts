// Contrato de tema (D84, D86, D87): todo token de cor e de sombra que muda com o tema, e os pares de
// contraste que a interface usa. `claro.ts` e `escuro.ts` preenchem o tipo `Tema`; `aplicar.ts` escreve
// cada um em `<html>` como `--<nome>`; `contraste.test.ts` confere todos os pares nos dois temas.
//
// TABELA DE RENOME (antigo -> novo), aplicada de uma vez pelo script de renome em todo CSS/TS/TSX da tela.
// Os nomes novos sao os do prototipo (docs/discovery/front-novo/proposta-c/estilo.css).
//   --fundo, --lousa      -> --chao          (fundo da lousa e de tudo que fica "embaixo" dos paineis)
//   --lousa-pontos        -> --ponto         (pontinhos da lousa)
//   --painel              -> --papel         (barras, menus, lateral, cabecalho)
//   --cartao              -> --papel-2       (cartoes, campos, itens em destaque leve)
//   --borda               -> --linha
//   --borda-forte         -> --linha-forte
//   --texto               -> --tinta
//   --apagado             -> --tinta-2
//   --apagado-2           -> --tinta-3       (o mais quieto: numero de linha, conta sem login)
//   --quadro              -> --term-bg       (so era usado como fundo de area de terminal e de diff)
//   --brilho              -> --trab          (agente trabalhando)
//   --brilho-borda        -> --trab-borda
//   --destaque            -> --marca         (selecao, foco, link, cor da marca)
//   --principal           -> --marca         (botao principal: no prototipo e a cor da marca)
//   --principal-hover     -> --marca-hover
//   --principal-texto     -> --marca-tx
//   --ambar               -> --esp           (esperando voce, alerta)
//   --texto-no-ambar      -> --esp-tx
//   --sombra-flutuante    -> --sombra-2
//   --raio-pilula         -> --r-pilula
//   --cabecalho-fonte     -> --f-titulo
// Casos especiais do script (texto sobre preenchimento, nao fundo "embaixo"):
//   `color: var(--fundo)` -> `color: var(--marca-tx)`  (menu-conector.css, novo.css)
//   `.rotulo-excluir:hover { color: var(--texto) }` (sobre --perigo) -> `var(--marca-tx)`  (time.css)
// Mantem o nome (o prototipo nao tem, ganham valor claro e escuro): --perigo, --perigo-fundo,
// --perigo-borda, --ok-borda, --pasta, --diff-mais(-fundo), --diff-menos(-fundo), --time-1..5,
// --cabecalho-texto, --acao-ampliar, --acao-fechar. Tambem mantem o nome, mas o valor do prototipo
// muda com o tema: --ok. Raios (--raio-p/m/g, --raio), fontes e movimento ficam em estilos/tokens.css.

import { CORES, type Cor } from '../../../shared/blocos'

export const TEMAS_NOMES = ['claro', 'escuro'] as const
export type NomeTema = (typeof TEMAS_NOMES)[number]

/** Cores dos blocos (F18a): `bloco-<cor>` e o fundo; `bloco-contorno-<cor>` e o contorno da forma e da amostra. */
export type TokenBloco = `bloco-${Cor}` | `bloco-contorno-${Cor}`
export const TOKENS_BLOCO: readonly TokenBloco[] = [
  ...CORES.map((c) => `bloco-${c}` as const),
  ...CORES.map((c) => `bloco-contorno-${c}` as const),
]

/** Cores. O nome do token CSS e `--<nome>`. */
const TOKENS_COR_BASE = [
  // chao e papeis
  'chao', 'ponto', 'papel', 'papel-2', 'papel-3', 'linha', 'linha-forte',
  // tinta (texto)
  'tinta', 'tinta-2', 'tinta-3',
  // estados: cor do texto/contorno e fundo suave
  'trab', 'trab-bg', 'trab-borda', 'esp', 'esp-bg', 'esp-tx', 'ok', 'ok-bg', 'ok-borda',
  'dorme', 'dorme-bg', 'perigo', 'perigo-fundo', 'perigo-borda',
  // terminal (segue o tema, F1b)
  'term-bg', 'term-tx', 'term-dim',
  // marca e nota
  'marca', 'marca-tx', 'marca-hover', 'nota', 'nota-tx',
  // so do app
  'pasta', 'diff-mais', 'diff-mais-fundo', 'diff-menos', 'diff-menos-fundo',
  'time-1', 'time-2', 'time-3', 'time-4', 'time-5',
  'cabecalho-texto', 'acao-ampliar', 'acao-fechar',
  // selo GRATIS da conta (D90): cinza-esverdeado neutro, nunca coral nem laranja
  'selo-gratis-fundo', 'selo-gratis-tinta',
] as const
export type TokenCor = (typeof TOKENS_COR_BASE)[number] | TokenBloco
export const TOKENS_COR: readonly TokenCor[] = [...TOKENS_COR_BASE, ...TOKENS_BLOCO]

/** Sombras (`box-shadow` inteiro): ilha/cartao e o que flutua sobre a lousa. */
export const TOKENS_SOMBRA = ['sombra-1', 'sombra-2'] as const
export type TokenSombra = (typeof TOKENS_SOMBRA)[number]

export const TOKENS_DO_TEMA = [...TOKENS_COR, ...TOKENS_SOMBRA] as const
export type TokenDoTema = (typeof TOKENS_DO_TEMA)[number]

export type Tema = Record<TokenDoTema, string>

export const MIN_TEXTO = 4.5
export const MIN_CONTORNO = 3

export interface ParContraste {
  texto: TokenCor
  fundo: TokenCor
  /** 4,5 para texto; 3 para contorno, icone e linha de estado. */
  minimo: number
  /** Fundo com alfa e misturado sobre este token (padrao: `chao`). */
  sobre?: TokenCor
}

const t = (texto: TokenCor, fundo: TokenCor, sobre?: TokenCor): ParContraste => ({
  texto,
  fundo,
  minimo: MIN_TEXTO,
  ...(sobre ? { sobre } : {}),
})
const c = (texto: TokenCor, fundo: TokenCor, sobre?: TokenCor): ParContraste => ({
  texto,
  fundo,
  minimo: MIN_CONTORNO,
  ...(sobre ? { sobre } : {}),
})

const PAPEIS: readonly TokenCor[] = ['chao', 'papel', 'papel-2', 'papel-3']
const ESTADOS: readonly TokenCor[] = ['trab', 'esp', 'ok', 'dorme']
const BG_DO: Partial<Record<TokenCor, TokenCor>> = {
  trab: 'trab-bg',
  esp: 'esp-bg',
  ok: 'ok-bg',
  dorme: 'dorme-bg',
  perigo: 'perigo-fundo',
}

/** Todo par texto x fundo que a interface usa. Nunca afrouxe o minimo para passar: ajuste o valor. */
export const PARES_CONTRASTE: readonly ParContraste[] = [
  // tinta sobre chao e papeis
  ...(['tinta', 'tinta-2', 'tinta-3'] as const).flatMap((tinta) => PAPEIS.map((p) => t(tinta, p))),
  // terminal
  t('term-tx', 'term-bg'),
  t('term-dim', 'term-bg'),
  t('tinta', 'term-bg'), // campo de nome do quadro
  t('tinta-2', 'term-bg'), // linha igual do diff
  // estados: texto sobre o chao, o papel e o proprio fundo suave (sobre o chao e sobre o papel)
  ...[...ESTADOS, 'perigo' as const].flatMap((e) => {
    const bg = BG_DO[e] as TokenCor
    return [t(e, 'chao'), t(e, 'papel'), t(e, bg), t(e, bg, 'papel')]
  }),
  // estados como contorno ou linha (borda do quadro, bolinha, linha de contexto)
  ...[...ESTADOS, 'perigo' as const].flatMap((e) => [c(e, 'chao'), c(e, 'papel')]),
  // marca: texto do botao principal, foco/selecao como contorno, e como texto nos menus (papel)
  t('marca-tx', 'marca'),
  t('marca-tx', 'marca-hover'),
  t('marca', 'papel'),
  c('marca', 'chao'),
  c('marca', 'papel-2'),
  // texto sobre preenchimento de estado e de acao (botao "esperando", hover de ampliar e fechar)
  t('esp-tx', 'esp'),
  t('marca-tx', 'perigo'),
  t('marca-tx', 'acao-ampliar'),
  t('marca-tx', 'acao-fechar'),
  // acao do cabecalho do quadro e texto do cabecalho
  t('acao-ampliar', 'papel'),
  t('acao-ampliar', 'papel-2'),
  t('acao-fechar', 'papel'),
  t('acao-fechar', 'papel-2'),
  t('cabecalho-texto', 'papel'),
  t('cabecalho-texto', 'papel-2'),
  // selo GRATIS (D90): texto sobre o proprio fundo opaco
  t('selo-gratis-tinta', 'selo-gratis-fundo'),
  // nota
  t('nota-tx', 'nota'),
  // diff (linhas sobre o fundo de terminal)
  t('diff-mais', 'diff-mais-fundo', 'term-bg'),
  t('diff-menos', 'diff-menos-fundo', 'term-bg'),
  // pasta (icone) e cores de time (linhas entre quadros)
  c('pasta', 'papel'),
  c('pasta', 'papel-2'),
  // blocos (F18a): texto do sticky (`--bloco-tinta` = `nota-tx`) sobre cada fundo; contorno contra o papel e o chao
  ...CORES.flatMap((cor) => [
    t('nota-tx', `bloco-${cor}`),
    c(`bloco-contorno-${cor}`, 'papel'),
    c(`bloco-contorno-${cor}`, 'chao'),
  ]),
  ...(['time-1', 'time-2', 'time-3', 'time-4', 'time-5'] as const).flatMap((tm) => [c(tm, 'chao'), c(tm, 'papel')]),
]
