// A ilha do centro do topo (F7): contadores por estado, as colunas do painel que abre no clique e o
// nome da pasta do chip da ilha da esquerda. Funcoes puras; as regras de quem chama atencao (atencao.ts)
// e de quem esta pronto (prontos.ts) sao as de sempre, aqui so se juntam para a apresentacao.
import type { Quadro, Repo } from '../../../shared/model'
import { pedeAcao, seloDoAviso, type MapaAtencao } from '../lousa/atencao'
import { filaDeProntos, type DadosProntos } from './prontos'

/** O estado que a ilha destaca: o que pede o Sidney vem antes do que so anda sozinho. */
export type DestaqueIlha = 'esperando' | 'trabalhando' | 'pronto' | null

export interface ItemIlha {
  quadroId: string
  /** O papel no time, senao o titulo ("Claude 3"). */
  nome: string
  /** A conta do quadro: a bolinha com a letra. */
  perfilId: string
  /** O que o agente disse por ultimo (ou o motivo da espera); vazio quando nao disse nada. */
  frase: string
  /** Prontos: o agente dormiu (R3.13) em vez de terminar. */
  dormindo?: boolean
}

export interface ResumoIlha {
  contagens: { trabalhando: number; esperando: number; prontos: number }
  destaque: DestaqueIlha
  colunas: { esperando: ItemIlha[]; trabalhando: ItemIlha[]; prontos: ItemIlha[] }
}

const nomeDo = (q: Quadro): string => q.papel || q.titulo

/** Esperando: a frase do agente; sem ela, o motivo ("pergunta para você", "erro"). */
function fraseDaEspera(mapa: MapaAtencao, id: string): string {
  const aviso = mapa.get(id)?.aviso
  if (!aviso) return ''
  return aviso.mensagem ?? seloDoAviso(aviso)?.texto ?? ''
}

export function resumoDaIlha(mapa: MapaAtencao, dados: DadosProntos): ResumoIlha {
  const porId = new Map(dados.quadros.map((q) => [q.id, q]))
  const item = (q: Quadro, frase: string): ItemIlha => ({ quadroId: q.id, nome: nomeDo(q), perfilId: q.perfilId, frase })

  const esperando = dados.quadros.filter((q) => pedeAcao(mapa.get(q.id))).map((q) => item(q, fraseDaEspera(mapa, q.id)))
  const trabalhando = dados.quadros
    .filter((q) => mapa.get(q.id)?.aviso.estado === 'trabalhando')
    .map((q) => item(q, mapa.get(q.id)?.aviso.mensagem ?? ''))
  const fila = filaDeProntos(mapa, dados)
  const prontos = fila.flatMap((p) => {
    const q = porId.get(p.quadroId)
    return q ? [item(q, mapa.get(q.id)?.aviso.mensagem ?? p.projeto)] : []
  })
  // quem dorme tambem parou: entra nos prontos, depois de quem terminou (o contador nao muda: e a fila de hoje)
  const dormindo = dados.quadros.filter((q) => q.dormindo).map((q) => ({ ...item(q, 'dormindo'), dormindo: true }))

  const contagens = { trabalhando: trabalhando.length, esperando: esperando.length, prontos: fila.length }
  const destaque: DestaqueIlha =
    contagens.esperando > 0
      ? 'esperando'
      : contagens.trabalhando > 0
        ? 'trabalhando'
        : contagens.prontos > 0
          ? 'pronto'
          : null
  return { contagens, destaque, colunas: { esperando, trabalhando, prontos: [...prontos, ...dormindo] } }
}

/** O nome que a tela mostra de uma pasta: numa copia (worktree), o da pasta original. */
function nomeDaPasta(repos: Repo[], repoId: string): string | null {
  const repo = repos.find((r) => r.id === repoId)
  if (!repo) return null
  const origem = repo.copia ? repos.find((r) => r.id === repo.copia?.origemId) : undefined
  return (origem ?? repo).nome
}

/** A pasta de um quadro: o projeto achado sozinho (D65) vale mais que a pasta livre em que ele abriu. */
const pastaDo = (q: Quadro): string => q.projeto ?? q.repoId

/**
 * Chip da ilha da esquerda: a pasta do quadro em foco; sem foco, a pasta com mais quadros (empate: a que
 * aparece primeiro na lousa); sem quadros, nada.
 */
export function pastaDoChip(quadros: Quadro[], repos: Repo[], focoId: string | null): string | null {
  const foco = focoId ? quadros.find((q) => q.id === focoId) : undefined
  if (foco) return nomeDaPasta(repos, pastaDo(foco))
  const contagem = new Map<string, number>()
  for (const q of quadros) {
    const nome = nomeDaPasta(repos, pastaDo(q))
    if (nome) contagem.set(nome, (contagem.get(nome) ?? 0) + 1)
  }
  let melhor: string | null = null
  for (const [nome, n] of contagem) if (melhor === null || n > (contagem.get(melhor) ?? 0)) melhor = nome
  return melhor
}
