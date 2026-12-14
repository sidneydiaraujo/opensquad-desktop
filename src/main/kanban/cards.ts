// Le os cards de um KANBAN.md (Fatia 47, D97). Puro: o texto entra, a lista de cards sai.
// Secao `## <emoji> Nome` = a etapa (indice em ETAPAS, achada pelo nome sem o emoji).
// Card: `- **nome** · tarefa · [skill: x ·] [motivo: y ·] HH:MM`. Linha que nao e card e secao desconhecida: ignoradas.
import type { IndiceEtapa } from '../../shared/ipcKanban'
import { ETAPAS } from './kanban'

export interface CardLido {
  etapa: IndiceEtapa
  nome: string
  tarefa: string
  skill?: string
  motivo?: string
  /** `HH:MM` como o agente escreveu; so informativo (o historico usa a hora em que o main viu). */
  hora?: string
}

/** Sem emoji, acento, caixa nem espaco sobrando: `🛠️ Executando` e `executando` sao a mesma etapa. */
export function nomeSemEmoji(texto: string): string {
  return texto
    .replace(/^[^\p{L}\p{N}]+/u, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** Nome de cada etapa pronto para comparar; a de bloqueio tambem vale so com a 1a parte ("Bloqueado"). */
const NOMES_DAS_ETAPAS: string[][] = ETAPAS.map((e) => {
  const inteiro = nomeSemEmoji(e)
  const primeira = inteiro.split(' / ')[0] ?? inteiro
  return primeira === inteiro ? [inteiro] : [inteiro, primeira.trim()]
})

/** O indice da etapa de um titulo de secao (o texto depois de `## `); null = secao que nao e etapa. */
export function etapaDaSecao(titulo: string): IndiceEtapa | null {
  const nome = nomeSemEmoji(titulo)
  const i = NOMES_DAS_ETAPAS.findIndex((nomes) => nomes.includes(nome))
  return i < 0 ? null : (i as IndiceEtapa)
}

const SECAO = /^##[ \t]+(.+?)[ \t]*$/
const TITULO = /^#[ \t]/
const CARD = /^[ \t]*[-*][ \t]+\*\*(.+?)\*\*[ \t]*·[ \t]*(.*?)[ \t]*$/
const HORA = /^\d{1,2}:\d{2}$/
const CAMPO = /^(skill|motivo)[ \t]*:[ \t]*(.*)$/i

/** As partes depois do nome: tarefa, campos opcionais (em qualquer ordem) e a hora no fim. */
function lerResto(resto: string): Pick<CardLido, 'tarefa' | 'skill' | 'motivo' | 'hora'> {
  const partes = resto.split(/[ \t]+·[ \t]+/).map((p) => p.trim())
  const tarefa: string[] = []
  const campos: Record<'skill' | 'motivo', string[]> = { skill: [], motivo: [] }
  let atual: 'skill' | 'motivo' | null = null
  let hora: string | undefined
  partes.forEach((parte, i) => {
    if (i === partes.length - 1 && i > 0 && HORA.test(parte)) {
      hora = parte
      return
    }
    // a hora sozinha, sem tarefa (`- **x** · 14:30`)
    if (partes.length === 1 && HORA.test(parte)) {
      hora = parte
      return
    }
    const campo = i > 0 ? CAMPO.exec(parte) : null
    if (campo) {
      atual = (campo[1] ?? '').toLowerCase() as 'skill' | 'motivo'
      campos[atual].push((campo[2] ?? '').trim())
    } else if (atual) campos[atual].push(parte) // um ' · ' dentro do motivo: continua o mesmo campo
    else tarefa.push(parte)
  })
  const skill = campos.skill.join(' · ').trim()
  const motivo = campos.motivo.join(' · ').trim()
  return {
    tarefa: tarefa.join(' · ').trim(),
    ...(skill ? { skill } : {}),
    ...(motivo ? { motivo } : {}),
    ...(hora ? { hora } : {}),
  }
}

/** Todos os cards do arquivo, na ordem em que aparecem. */
export function lerCards(texto: string): CardLido[] {
  const cards: CardLido[] = []
  let etapa: IndiceEtapa | null = null
  for (const linha of texto.split(/\r?\n/)) {
    const secao = SECAO.exec(linha)
    if (secao) {
      etapa = etapaDaSecao(secao[1] ?? '')
      continue
    }
    if (TITULO.test(linha)) {
      etapa = null // o titulo `#`: o que vem depois dele, antes de uma secao, nao e de etapa nenhuma
      continue
    }
    if (etapa === null) continue
    const card = CARD.exec(linha)
    if (!card) continue
    const nome = (card[1] ?? '').trim()
    if (!nome) continue
    cards.push({ etapa, nome, ...lerResto(card[2] ?? '') })
  }
  return cards
}
