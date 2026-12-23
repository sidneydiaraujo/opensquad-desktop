// Compactar a conversa de um agente (T18.1, D24). A tela so manda o id do quadro; o texto que vai
// para o terminal e fixo e quem decide se pode e o main, pelo ultimo estado do OSC 7501 e pelo
// sinal de pronto (D49), e so com o claude.exe rodando (sem ele, o texto cairia no PowerShell). O Codex compacta pelo
// proprio /compact dele (T48.8): nao ha como conferir o processo, mas sem o menu do comando nada e enviado.
import { podeDigitar } from '../../shared/compactar'
import { GUARDAR_CAIXA, PAUSA_ENTER_MS, TEXTO_MENU_COMPACT } from '../../shared/contratoClaude'
import { apertarEnter } from '../../shared/digitar'
import type { AvisoAgente, Quadro } from '../../shared/model'

// A pausa antes do Enter (D21) e o Ctrl+S sao itens do contrato com o Claude (R4.21). O rascunho do
// Sidney fica guardado (A28): o Ctrl+S guarda a caixa e a limpa; depois do /compact o proprio Claude
// devolve o rascunho ("Draft restored").
export { GUARDAR_CAIXA }
const COMANDO = '/compact'
/** Backspace, uma vez por letra do comando: desfaz o que a Lousa digitou. */
const APAGAR = '\x7f'.repeat(COMANDO.length)
/** Quanto a Lousa espera o menu do comando aparecer depois de digitar /compact. */
export const ESPERA_MENU_MS = 2000
export const TEXTO_SEM_MENU =
  'Não deu para compactar sem mexer no que está escrito na caixa do agente. Nada foi enviado; tente de novo.'

// sequencias de terminal (OSC e CSI) viram espaco antes de procurar o texto do menu
const ESC = String.fromCharCode(27)
const BEL = String.fromCharCode(7)
const SEQUENCIA = new RegExp(`${ESC}(\\][^${BEL}]*${BEL}|\\[[0-9;?<>=]*[ -/]*[@-~])`, 'g')

/**
 * A caixa ficou so com "/compact"? O Claude abre o menu de comandos com a descricao dele. Com um
 * rascunho antigo devolvido pelo Ctrl+S (caixa vazia e algo guardado antes), o texto nao comeca
 * com "/" e o menu nao abre: a Lousa nao aperta Enter.
 */
export function mostraMenuDoCompact(saida: string): boolean {
  return semSequencias(saida).includes(TEXTO_MENU_COMPACT)
}

/**
 * O menu de comandos do Codex 0.175 com o /compact: "summarize conversation to prevent hitting the context limit". Com
 * o quadro estreito a frase pode vir cortada; o comeco basta. Com um rascunho na caixa, o "/compact" vai para o fim
 * dele e o menu nao abre.
 */
export const TEXTO_MENU_COMPACT_CODEX = 'summarize conversation'

export function mostraMenuDoCompactCodex(saida: string): boolean {
  return semSequencias(saida).includes(TEXTO_MENU_COMPACT_CODEX)
}

/**
 * O rascunho do Codex 0.175 (D108): UM Ctrl+C com texto na caixa limpa a caixa e guarda o texto no historico dela; a
 * seta para cima traz de volta. Com a caixa vazia ele so avisa "ctrl + c again to quit": o segundo sairia do Codex,
 * por isso a Lousa nunca manda dois.
 */
const GUARDAR_CODEX = '\x03'
const CIMA = '\x1b[A'
export const ESPERA_CODEX_MS = 1000
const junto = (saida: string): string => saida.replace(SEQUENCIA, '').replace(/\s+/g, '')
/** Nao havia rascunho (o aviso de sair) ou nem e o Codex que esta ali (o PowerShell deu outra linha). */
const semRascunho = (saida: string): boolean => /againtoquit/i.test(junto(saida)) || /PS [A-Z]:\\/.test(semSequencias(saida))
const mostraComando = (saida: string): boolean => junto(saida).includes(COMANDO)

async function compactarCodex(deps: DepsCompactar, id: string): Promise<void> {
  if (await digitarComando(deps, id, mostraMenuDoCompactCodex)) {
    deps.aoCompactarCodex(id)
    return enter(deps, id)
  }
  await deps.esperar(PAUSA_ENTER_MS)
  const vazia = deps.aguardarSaida(id, semRascunho, ESPERA_CODEX_MS)
  deps.escrever(id, GUARDAR_CODEX)
  if (await vazia) throw new Error(TEXTO_SEM_MENU)
  if (!(await digitarComando(deps, id, mostraMenuDoCompactCodex))) {
    await deps.esperar(PAUSA_ENTER_MS)
    deps.escrever(id, CIMA)
    throw new Error(TEXTO_SEM_MENU)
  }
  deps.aoCompactarCodex(id)
  await enter(deps, id)
  await deps.esperar(ESPERA_CODEX_MS)
  // o historico traz primeiro o proprio /compact; o rascunho e o anterior
  const comando = deps.aguardarSaida(id, mostraComando, ESPERA_CODEX_MS)
  deps.escrever(id, CIMA)
  if (await comando) deps.escrever(id, CIMA)
}

const semSequencias = (saida: string): string => saida.replace(SEQUENCIA, ' ').replace(/\s+/g, ' ')

export interface DepsCompactar {
  quadro(quadroId: string): Quadro
  /** O terminal do quadro (id = quadroId) esta rodando? */
  aberto(terminalId: string): boolean
  aviso(terminalId: string): AvisoAgente | null
  /** O Claude ja desenhou a linha de status neste terminal (D49). */
  pronto(terminalId: string): boolean
  /** O claude.exe ainda roda no terminal? Ele nao avisa quando sai (D39). */
  temClaude(terminalId: string): Promise<boolean>
  /** O quadro e de uma conta Codex (T48.8)? */
  ehCodex(quadroId: string): boolean
  /** O Codex vai compactar: o fim desse turno nao e um "terminou" (vigia do Codex). */
  aoCompactarCodex(quadroId: string): void
  escrever(terminalId: string, dados: string): void
  esperar(ms: number): Promise<void>
  /** Espera a saida do terminal satisfazer `achou` em ate `ms` (so o que chega daqui para a frente). */
  aguardarSaida(terminalId: string, achou: (saida: string) => boolean, ms: number): Promise<boolean>
}

/** Digita /compact e espera o menu; sem menu, apaga o que digitou e devolve false. */
async function digitarComando(deps: DepsCompactar, id: string, achou: (saida: string) => boolean): Promise<boolean> {
  const menu = deps.aguardarSaida(id, achou, ESPERA_MENU_MS)
  deps.escrever(id, COMANDO)
  if (await menu) return true
  deps.escrever(id, APAGAR)
  return false
}

const enter = (deps: DepsCompactar, id: string): Promise<void> =>
  apertarEnter({ escrever: (dados) => deps.escrever(id, dados), esperar: deps.esperar })

/**
 * Claude: guarda a caixa (Ctrl+S), digita `/compact` e so aperta Enter se o menu do comando aparecer. Sem menu, apaga
 * o que digitou e aperta Ctrl+S de novo: a caixa volta como estava. Codex: com rascunho o menu nao abre; ai a Lousa
 * guarda o rascunho, compacta e o devolve (`compactarCodex`). Lanca com a frase para a tela se nao puder.
 */
export async function compactar(deps: DepsCompactar, quadroId: string): Promise<void> {
  const quadro = deps.quadro(quadroId)
  if (quadro.tipo !== 'agente') throw new Error('Só um agente compacta a conversa')
  if (!deps.aberto(quadro.id)) throw new Error('O terminal do agente não está aberto')
  if (!podeDigitar(deps.aviso(quadro.id)?.estado, deps.pronto(quadro.id))) throw new Error('Espere o agente parar')
  if (deps.ehCodex(quadro.id)) {
    return compactarCodex(deps, quadro.id)
  }
  if (!(await deps.temClaude(quadro.id))) throw new Error('O Claude não está rodando neste quadro')
  deps.escrever(quadro.id, GUARDAR_CAIXA)
  await deps.esperar(PAUSA_ENTER_MS)
  if (!(await digitarComando(deps, quadro.id, mostraMenuDoCompact))) {
    await deps.esperar(PAUSA_ENTER_MS)
    deps.escrever(quadro.id, GUARDAR_CAIXA)
    throw new Error(TEXTO_SEM_MENU)
  }
  await enter(deps, quadro.id)
}
