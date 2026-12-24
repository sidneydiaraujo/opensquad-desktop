// O que o menu da linha (T39.5) manda ao main e quais linhas estao selecionadas. Puro: so dados, sem React.
import type { EdgeChange } from '@xyflow/react'
import { LIMITES_BLOCOS, type Conector, type DesenhoPonta } from '../../../../shared/blocos'
import type { CamposConector, Op } from '../../../../shared/blocos/ops'

export const ESTILOS: ReadonlyArray<{ valor: Conector['estilo']; nome: string }> = [
  { valor: 'curvo', nome: 'Curva' },
  { valor: 'reto', nome: 'Reta' },
  { valor: 'cotovelo', nome: 'Cotovelo' },
]

export type Ponta = DesenhoPonta | 'nenhuma'
export const PONTAS: ReadonlyArray<{ valor: Ponta; nome: string }> = [
  { valor: 'nenhuma', nome: 'Nenhuma' },
  { valor: 'seta', nome: 'Seta' },
  { valor: 'aberta', nome: 'Seta aberta' },
  { valor: 'bola', nome: 'Bolinha' },
  { valor: 'losango', nome: 'Losango' },
  { valor: 'traco', nome: 'Traço' },
]

type Qual = 'de' | 'para'
const tem = (c: Conector, qual: Qual): boolean => c.setas === 'ambas' || c.setas === (qual === 'de' ? 'inicio' : 'fim')

/** A ponta de um lado da seta, como o menu a mostra (Fatia 53). */
export const pontaDaSeta = (c: Conector, qual: Qual): Ponta => (tem(c, qual) ? ((qual === 'de' ? c.pontaDe : c.pontaPara) ?? 'seta') : 'nenhuma')

/** Trocar um lado sem mexer no outro. */
export function camposDaPonta(c: Conector, qual: Qual, ponta: Ponta): CamposConector {
  const [de, para] = [qual === 'de' ? ponta !== 'nenhuma' : tem(c, 'de'), qual === 'para' ? ponta !== 'nenhuma' : tem(c, 'para')]
  const setas = de && para ? 'ambas' : de ? 'inicio' : para ? 'fim' : 'nenhuma'
  return ponta === 'nenhuma' ? { setas } : { setas, [qual === 'de' ? 'pontaDe' : 'pontaPara']: ponta }
}

export const ESPESSURAS_MENU: ReadonlyArray<{ valor: NonNullable<Conector['espessura']>; nome: string }> = [
  { valor: 'fina', nome: 'Fina' },
  { valor: 'media', nome: 'Média' },
  { valor: 'grossa', nome: 'Grossa' },
]

export const TRACOS: ReadonlyArray<{ valor: Conector['traco']; nome: string }> = [
  { valor: 'cheio', nome: 'Cheio' },
  { valor: 'tracejado', nome: 'Tracejado' },
  { valor: 'pontilhado', nome: 'Pontilhado' },
]

export const LETRAS_ROTULO: ReadonlyArray<{ valor: NonNullable<Conector['letra']>; nome: string; texto: string }> = [
  { valor: 'p', nome: 'Letra pequena', texto: 'P' },
  { valor: 'm', nome: 'Letra média', texto: 'M' },
  { valor: 'g', nome: 'Letra grande', texto: 'G' },
]

/** Rotulo como o campo do menu o guarda: sem espaco nas pontas e no limite do documento. */
export const rotuloLimpo = (texto: string): string => texto.trim().slice(0, LIMITES_BLOCOS.letras.rotulo)

/**
 * Uma op `ajustarConector` so com o que muda; nada muda, nada vai (um clique no item ja marcado nao gasta um
 * passo do Ctrl+Z). Rotulo vazio apaga o rotulo.
 */
export function ajusteDoMenu(c: Conector, campos: CamposConector): Op | null {
  const muda: Record<string, unknown> = {}
  for (const chave of ['cor', 'estilo', 'traco', 'setas'] as const) {
    const valor = campos[chave]
    if (valor !== undefined && valor !== c[chave]) muda[chave] = valor
  }
  if (campos.espessura !== undefined && campos.espessura !== (c.espessura ?? 'media')) muda.espessura = campos.espessura
  for (const ponta of ['pontaDe', 'pontaPara'] as const) if (campos[ponta] !== undefined && campos[ponta] !== (c[ponta] ?? 'seta')) muda[ponta] = campos[ponta]
  if (campos.letra !== undefined && campos.letra !== (c.letra ?? 'p')) muda.letra = campos.letra
  if (campos.dobra === null && c.dobra) muda.dobra = null
  if (campos.rotulo !== undefined) {
    const novo = rotuloLimpo(campos.rotulo)
    if (novo !== (c.rotulo ?? '')) muda.rotulo = novo
  }
  return Object.keys(muda).length > 0 ? { op: 'ajustarConector', id: c.id, campos: muda as CamposConector } : null
}

/**
 * Linhas selecionadas depois das mudancas que o React Flow manda (clique numa linha, clique no vazio, clique num
 * no). So conta o que `ehConector` aceita: a linha do time nunca fica selecionada. Devolve o mesmo Set quando
 * nada muda, para a tela nao remontar as arestas.
 */
export function selecaoDasArestas(
  atual: ReadonlySet<string>,
  mudancas: ReadonlyArray<EdgeChange>,
  ehConector: (id: string) => boolean,
): ReadonlySet<string> {
  const nova = new Set(atual)
  for (const m of mudancas) {
    if (m.type === 'select' && m.selected && ehConector(m.id)) nova.add(m.id)
    else if ((m.type === 'select' && !m.selected) || m.type === 'remove') nova.delete(m.id)
  }
  const igual = nova.size === atual.size && [...nova].every((id) => atual.has(id))
  return igual ? atual : nova
}
