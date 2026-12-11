// A ilha do centro do topo (F7): contadores por estado e as colunas do painel que abre no clique. Funcoes
// puras; as regras de quem chama atencao (atencao.ts) e de quem esta pronto (prontos.ts) sao as de sempre,
// aqui so se juntam para a apresentacao.
import type { Quadro } from '../../../shared/model'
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
