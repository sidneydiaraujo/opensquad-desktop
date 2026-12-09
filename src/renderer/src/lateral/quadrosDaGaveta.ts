// As listas da gaveta "Quadros e pastas" (F8b, foto gaveta-quadros.png): por conta, por repositorio, o
// repositorio compartilhado e as pastas recentes, ja filtradas pela busca e na ordem em que aparecem.
// Funcoes puras; a tela (GavetaQuadros.tsx) so desenha e leva os cliques ao foco.ts.
import type { Perfil, Quadro, Repo } from '../../../shared/model'
import { abaDaConta } from '../lousa/abaDaConta'
import { dadosDaFaixa } from '../lousa/estadoDaFaixa'
import type { MapaAtencao } from '../lousa/atencao'
import { casa } from './filtro'

/** O que a bolinha do quadro diz: azul trabalhando, ambar esperando, verde pronto, vermelho erro, cinza o resto. */
export type TomDoQuadro = 'trab' | 'esp' | 'ok' | 'erro' | 'nenhum'

/** So o que a gaveta le da conta (o `PerfilComConta` inteiro serve). */
export type PerfilDaGaveta = Pick<Perfil, 'id' | 'nome' | 'provedor' | 'compartilhado'>

export interface ItemQuadro {
  quadroId: string
  nome: string
  tom: TomDoQuadro
  /** "P · Claude": a letra da conta e o provedor, em cinza a direita. */
  sigla: string
  /** O nome inteiro da conta, para o balao ao passar o mouse. */
  conta: string
  dormindo: boolean
}

export interface ItemRepo {
  repoId: string
  /** A pasta ("lousa-ia"); cópia: "lousa-ia · designer-b" (pasta de origem e ramo). */
  nome: string
  ramo: boolean
  /** "4 quadros" (pasta) ou "1 ramo" (cópia, que e sempre um ramo so). */
  detalhe: string
  /** Para onde o clique leva: o primeiro quadro da pasta; null = nenhum quadro, o clique abre um novo. */
  primeiroQuadroId: string | null
}

export interface ItemCompartilhado {
  perfilId: string
  conta: string
  url: string
  pasta: string
  /** A pasta da copia na lateral (a arvore de arquivos); null = ainda nao baixada. */
  repoId: string | null
}

export interface ListasDaGaveta {
  porConta: ItemQuadro[]
  porRepositorio: ItemRepo[]
  compartilhados: ItemCompartilhado[]
  recentes: ItemRepo[]
  /** A caixa "Trazer um repositorio da rede" fica sempre que nao ha busca (e e por onde se descobre a funcao). */
  mostrarCompartilhado: boolean
}

export interface EntradaDaGaveta {
  quadros: readonly Quadro[]
  repos: readonly Repo[]
  perfis: readonly PerfilDaGaveta[]
  mapa: MapaAtencao
  termo: string
}

/** O ramo sem o prefixo da Lousa: "lousa/designer-b" vira "designer-b". */
export const ramoCurto = (branch: string): string => branch.replace(/^lousa\//, '')

export function tomDoQuadro(q: Pick<Quadro, 'id' | 'dormindo'>, mapa: MapaAtencao): TomDoQuadro {
  // quem dorme nao mostra o ultimo aviso (a mesma regra da faixa do quadro, F5b)
  if (q.dormindo) return 'nenhum'
  const tom = dadosDaFaixa(mapa.get(q.id)?.aviso)?.tom
  return tom === 'trab' || tom === 'esp' || tom === 'ok' || tom === 'erro' ? tom : 'nenhum'
}

function itemDoQuadro(q: Quadro, perfil: PerfilDaGaveta | undefined, mapa: MapaAtencao): ItemQuadro {
  const aba = abaDaConta(perfil)
  return {
    quadroId: q.id,
    nome: q.papel || q.titulo,
    tom: tomDoQuadro(q, mapa),
    sigla: perfil ? `${aba.letra} · ${aba.provedor}` : 'conta removida',
    conta: aba.nome,
    dormindo: !!q.dormindo,
  }
}

/** Quadros agrupados pela ordem das contas (as do mesmo perfil ficam juntas); dentro da conta, a ordem da lousa. */
function porConta({ quadros, perfis, mapa, termo }: EntradaDaGaveta): ItemQuadro[] {
  const ordem = new Map(perfis.map((p, i) => [p.id, i]))
  const semConta = perfis.length
  return quadros
    .map((q, i) => ({ q, i, perfil: perfis.find((p) => p.id === q.perfilId) }))
    .sort((a, b) => (ordem.get(a.q.perfilId) ?? semConta) - (ordem.get(b.q.perfilId) ?? semConta) || a.i - b.i)
    .map(({ q, perfil }) => itemDoQuadro(q, perfil, mapa))
    .filter((i) => casa(`${i.nome} ${i.sigla} ${i.conta}`, termo))
}

function itemDoRepo(r: Repo, repos: readonly Repo[], quadros: readonly Quadro[]): ItemRepo {
  const doRepo = quadros.filter((q) => q.repoId === r.id)
  const origem = r.copia ? (repos.find((o) => o.id === r.copia?.origemId)?.nome ?? r.copia.apelido) : null
  return {
    repoId: r.id,
    nome: r.copia && origem ? `${origem} · ${ramoCurto(r.copia.branch)}` : r.nome,
    ramo: !!r.copia,
    detalhe: r.copia ? '1 ramo' : `${doRepo.length} ${doRepo.length === 1 ? 'quadro' : 'quadros'}`,
    primeiroQuadroId: doRepo[0]?.id ?? null,
  }
}

/** Repositorio com quadro vai para "Por repositorio"; sem quadro, para as recentes (a copia do compartilhado tem secao propria). */
function repositorios({ repos, quadros, termo }: EntradaDaGaveta): Pick<ListasDaGaveta, 'porRepositorio' | 'recentes'> {
  const itens = repos.map((r) => ({ r, item: itemDoRepo(r, repos, quadros) })).filter(({ r, item }) => casa(`${item.nome} ${r.nome}`, termo))
  const comQuadro = itens.filter(({ item }) => item.primeiroQuadroId !== null)
  // as recentes mais novas primeiro (a lista de repos cresce para o fim), como o "Novo quadro"
  const semQuadro = itens.filter(({ r, item }) => item.primeiroQuadroId === null && !r.compartilhadoDe).reverse()
  return { porRepositorio: comQuadro.map(({ item }) => item), recentes: semQuadro.map(({ item }) => item) }
}

function compartilhados({ repos, perfis, termo }: EntradaDaGaveta): ItemCompartilhado[] {
  return perfis.flatMap((p) => {
    if (!p.compartilhado) return []
    const conta = abaDaConta(p).nome
    const item: ItemCompartilhado = {
      perfilId: p.id,
      conta,
      url: p.compartilhado.url,
      pasta: p.compartilhado.pasta,
      repoId: repos.find((r) => r.compartilhadoDe === p.id)?.id ?? null,
    }
    return casa(`${conta} ${item.url} ${item.pasta} repositório compartilhado`, termo) ? [item] : []
  })
}

export function listasDaGaveta(entrada: EntradaDaGaveta): ListasDaGaveta {
  const semBusca = entrada.termo.trim() === ''
  const lista = compartilhados(entrada)
  return {
    porConta: porConta(entrada),
    ...repositorios(entrada),
    compartilhados: lista,
    mostrarCompartilhado: semBusca || lista.length > 0,
  }
}

/** Sem nada para mostrar com a busca ligada: a tela diz "Nada com ...". */
export const listasVazias = (l: ListasDaGaveta): boolean =>
  l.porConta.length === 0 && l.porRepositorio.length === 0 && l.recentes.length === 0 && l.compartilhados.length === 0
