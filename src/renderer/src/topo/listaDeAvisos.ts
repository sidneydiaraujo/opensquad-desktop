// Avisos do canto de cima (F16, foto avisos.png): o que os agentes pedem (pergunta, permissao, erro,
// terminou) e as contas perto do limite viram uma lista unica, do mais novo ao mais antigo. Funcoes puras:
// a tela (Avisos.tsx) so desenha e cuida do tempo.
import type { Ligacao, Quadro, UsoConta } from '../../../shared/model'
import { timeDe } from '../../../shared/time'
import { usoVigente } from '../../../shared/uso'
import { chamaAtencao, type Atencao, type MapaAtencao } from '../lousa/atencao'
import { ALERTA, nivelDoUso, quandoZera, VELHO_MS } from './uso'

export type TipoAviso = 'pergunta' | 'erro' | 'terminou' | 'limite'

export interface Aviso {
  /** Estavel: `quadro:<id>:<estado>:<quando>` ou `conta:<perfilId>:<nivel>`. */
  id: string
  tipo: TipoAviso
  /** O papel ou titulo do quadro, ou o nome da conta (usado para juntar avisos num cartao so). */
  nome: string
  titulo: string
  texto: string
  /** So nos avisos de um quadro: o "Ver quadro" leva a ele. */
  quadroId?: string
  /** Quando chegou (ms). */
  quando: number
}

/** Um cartao na tela: um aviso, ou varios do mesmo tipo que chegaram colados (ver `juntar`). */
export interface Cartao {
  /** O id do primeiro aviso do grupo (estavel enquanto o grupo cresce). */
  id: string
  tipo: TipoAviso
  titulo: string
  texto: string
  /** O quadro do primeiro aviso do grupo: e para la que o clique leva. */
  quadroId?: string
  /** Quando chegou o mais novo do grupo. */
  quando: number
  /** Os ids de todos os avisos do cartao, do mais antigo ao mais novo. */
  ids: string[]
}

/** Avisos do mesmo tipo com ate 5 s entre um e outro viram um cartao so. */
export const JANELA_JUNTAR_MS = 5_000
/** No maximo 3 cartoes empilhados na tela; o resto fica so na lista do icone. */
export const MAX_NA_TELA = 3
/** Aviso mais velho que isto nao e "novo": nao vira cartao (o app abriu agora, o dado e de antes). */
export const JANELA_NOVO_MS = 30_000

const TEXTO_LIMITE = 140

function cortar(texto: string): string {
  const limpo = texto.replace(/\s+/g, ' ').trim()
  return limpo.length > TEXTO_LIMITE ? `${limpo.slice(0, TEXTO_LIMITE - 1)}…` : limpo
}

/** Titulo e texto de um agente esperando o Sidney, pelo motivo (permissao, pergunta, login). */
function conteudoDaEspera(nome: string, motivo: string | undefined, mensagem: string | undefined): Pick<Aviso, 'titulo' | 'texto'> {
  switch (motivo) {
    case 'permissao':
      return { titulo: `${nome} pede permissão`, texto: mensagem ? cortar(mensagem) : 'Está esperando você liberar.' }
    case 'pergunta':
      return { titulo: `${nome} pergunta`, texto: mensagem ? cortar(mensagem) : 'Está esperando a sua resposta.' }
    case 'login':
      return { titulo: `${nome} precisa entrar de novo`, texto: mensagem ? cortar(mensagem) : 'A conta saiu; entre de novo no quadro.' }
    default:
      return { titulo: `${nome} espera você`, texto: mensagem ? cortar(mensagem) : 'Está parado esperando você.' }
  }
}

/** Os avisos que os agentes mandaram e o Sidney ainda nao viu (esperando, terminou, erro). */
/** O "terminou" que nao avisa: de um membro do time, ou do lider enquanto alguem do time trabalha. */
function terminouCalado(mapa: MapaAtencao, a: Atencao, id: string, ligacoes: Ligacao[]): boolean {
  if (a.aviso.estado !== 'terminou') return false
  if (ligacoes.some((l) => l.para === id)) return true
  return timeDe(ligacoes, id).some((outro) => mapa.get(outro)?.aviso.estado === 'trabalhando')
}

/** Num time, quem avisa o "terminou" e o lider, quando o time inteiro parou (como a fila de prontos, A26). */
export function avisosDaAtencao(mapa: MapaAtencao, quadros: Quadro[], ligacoes: Ligacao[] = []): Aviso[] {
  const lista: Aviso[] = []
  for (const q of quadros) {
    const a = mapa.get(q.id)
    if (!a || !chamaAtencao(a) || terminouCalado(mapa, a, q.id, ligacoes)) continue
    const nome = q.papel || q.titulo
    const { estado, motivo, mensagem } = a.aviso
    const base = { id: `quadro:${q.id}:${estado}:${a.quando}`, nome, quadroId: q.id, quando: a.quando }
    if (estado === 'esperando') lista.push({ ...base, tipo: 'pergunta', ...conteudoDaEspera(nome, motivo, mensagem) })
    else if (estado === 'terminou')
      lista.push({ ...base, tipo: 'terminou', titulo: `${nome} terminou`, texto: mensagem ? cortar(mensagem) : 'Pronto para você ver.' })
    else if (estado === 'erro')
      lista.push({ ...base, tipo: 'erro', titulo: `${nome} deu erro`, texto: mensagem ? cortar(mensagem) : 'Algo deu errado. Veja no quadro.' })
  }
  return maisNovoPrimeiro(lista)
}

const maisNovoPrimeiro = (lista: Aviso[]): Aviso[] => [...lista].sort((a, b) => b.quando - a.quando)

/** "Volta em 48 min." / "Volta em 2h10." / "Volta sex 09:00."; vazio se o Claude nao disse. */
function textoVolta(zeraEm: number | null, agora: number): string {
  if (zeraEm === null) return ''
  const quando = quandoZera(zeraEm, agora)
  return zeraEm - agora < 24 * 3_600_000 ? ` Volta em ${quando}.` : ` Volta ${quando}.`
}

/**
 * Contas Claude perto do limite (a partir do ALERTA do uso): um aviso por conta, no limite mais cheio.
 * Dado com mais de 1 h nao conta (a conta pode ter gastado mais em outro lugar). `perfis`: o nome de cada conta.
 */
export function avisosDoUso(usos: Iterable<UsoConta>, perfis: ReadonlyArray<{ id: string; nome: string }>, agora: number): Aviso[] {
  const lista: Aviso[] = []
  for (const bruto of usos) {
    if (agora - bruto.quando > VELHO_MS) continue
    const perfil = perfis.find((p) => p.id === bruto.perfilId)
    if (!perfil) continue
    const uso = usoVigente(bruto, agora)
    const candidatos = [
      { nome: 'da cota de 5 h', limite: uso.cincoHoras },
      { nome: 'da cota da semana', limite: uso.semana },
    ].flatMap((c) => (c.limite && c.limite.usado >= ALERTA ? [{ nome: c.nome, limite: c.limite }] : []))
    const pior = candidatos.sort((a, b) => b.limite.usado - a.limite.usado)[0]
    if (!pior) continue
    lista.push({
      id: `conta:${perfil.id}:${nivelDoUso(pior.limite.usado)}`,
      tipo: 'limite',
      nome: perfil.nome,
      titulo: `Conta ${perfil.nome} perto do limite`,
      texto: `${pior.limite.usado}% ${pior.nome}.${textoVolta(pior.limite.zeraEm, agora)}`,
      quando: uso.quando,
    })
  }
  return maisNovoPrimeiro(lista)
}

/** Os dois tipos de aviso numa lista so, do mais novo ao mais antigo. */
export function todosOsAvisos(daAtencao: Aviso[], doUso: Aviso[]): Aviso[] {
  return maisNovoPrimeiro([...daAtencao, ...doUso])
}

/**
 * Avisa o Sidney com um cartao? Nao avisa o quadro que ele ja esta olhando (o foco), nem o que ja e velho
 * (o dado e de antes: so entra na lista do icone).
 */
export function deveAvisar(aviso: Aviso, ctx: { foco: string | null; agora: number }): boolean {
  if (aviso.quadroId !== undefined && aviso.quadroId === ctx.foco) return false
  return ctx.agora - aviso.quando <= JANELA_NOVO_MS
}

function titulosJuntos(tipo: TipoAviso, n: number): string {
  switch (tipo) {
    case 'pergunta':
      return `${n} agentes esperam você`
    case 'erro':
      return `${n} agentes deram erro`
    case 'terminou':
      return `${n} agentes terminaram`
    case 'limite':
      return `${n} contas perto do limite`
  }
}

/** "A, B e C"; passando de 3, "A, B, C e mais 2". */
export function listaDeNomes(nomes: string[]): string {
  if (nomes.length <= 1) return nomes[0] ?? ''
  if (nomes.length <= 3) return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1] as string}`
  return `${nomes.slice(0, 3).join(', ')} e mais ${nomes.length - 3}`
}

/** Um cartao a partir de um grupo de avisos (um só, ou vários já do mesmo tipo). */
export function cartaoDe(grupo: Aviso[]): Cartao {
  const primeiro = grupo[0] as Aviso
  const ultimo = grupo[grupo.length - 1] as Aviso
  const base = { id: primeiro.id, tipo: primeiro.tipo, quando: ultimo.quando, ids: grupo.map((a) => a.id) }
  if (grupo.length === 1) {
    return { ...base, titulo: primeiro.titulo, texto: primeiro.texto, ...(primeiro.quadroId ? { quadroId: primeiro.quadroId } : {}) }
  }
  return {
    ...base,
    titulo: titulosJuntos(primeiro.tipo, grupo.length),
    texto: listaDeNomes(grupo.map((a) => a.nome)),
    ...(primeiro.quadroId ? { quadroId: primeiro.quadroId } : {}),
  }
}

/**
 * Cartoes da tela: avisos do mesmo tipo que chegaram em sequencia (ate 5 s entre um e outro) viram um so
 * ("3 agentes terminaram"; o clique leva ao primeiro). Do mais novo ao mais antigo.
 */
export function juntar(avisos: Aviso[]): Cartao[] {
  const porTipo = new Map<TipoAviso, Aviso[]>()
  for (const a of [...avisos].sort((x, y) => x.quando - y.quando)) {
    porTipo.set(a.tipo, [...(porTipo.get(a.tipo) ?? []), a])
  }
  const cartoes: Cartao[] = []
  for (const doTipo of porTipo.values()) {
    let grupo: Aviso[] = []
    for (const a of doTipo) {
      const ultimo = grupo[grupo.length - 1]
      if (ultimo && a.quando - ultimo.quando > JANELA_JUNTAR_MS) {
        cartoes.push(cartaoDe(grupo))
        grupo = []
      }
      grupo.push(a)
    }
    if (grupo.length > 0) cartoes.push(cartaoDe(grupo))
  }
  return cartoes.sort((a, b) => b.quando - a.quando)
}

/** Os cartoes empilhados na tela: os 3 mais novos; o resto fica so na lista do icone. */
export function naTela(cartoes: Cartao[]): Cartao[] {
  return cartoes.slice(0, MAX_NA_TELA)
}
