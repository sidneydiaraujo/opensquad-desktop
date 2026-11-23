// Trocar o esforco do agente sem reabrir, ate trabalhando (D70). O `/effort high` digitado gravaria
// o nivel como padrao da conta (D49); o seletor do `/effort` sem argumento tem a tecla "so nesta
// sessao". A Lousa guarda o rascunho (Ctrl+S, como no /compact), digita `/effort`, so aperta Enter
// com o menu do comando na tela, anda no seletor ate o nivel e aperta `s`. O Claude devolve o rascunho.
import { podeDigitar } from '../../shared/compactar'
import {
  GUARDAR_CAIXA,
  PAUSA_ENTER_MS,
  TECLA_SO_ESTA_SESSAO,
  TEXTO_MENU_EFFORT,
  TEXTO_SELETOR_EFFORT,
} from '../../shared/contratoClaude'
import { apertarEnter } from '../../shared/digitar'
import { ESFORCOS, type EstadoAgente, type Esforco } from '../../shared/model'

const COMANDO = '/effort'
const APAGAR = '\x7f'.repeat(COMANDO.length)
const ESQUERDA = '\x1b[D'
const DIREITA = '\x1b[C'
/** Quanto a Lousa espera o menu do comando e depois o seletor aparecerem. */
export const ESPERA_TELA_MS = 2500
/** Pausa entre as setas: juntas, o Claude pode ler como uma tecla so. */
export const PAUSA_SETA_MS = 60

// sequencias de terminal viram nada; o Claude as vezes troca espaco por "ande o cursor"
const ESC = String.fromCharCode(27)
const BEL = String.fromCharCode(7)
const SEQUENCIA = new RegExp(`${ESC}(\\][^${BEL}]*${BEL}|\\[[0-9;?<>=]*[ -/]*[@-~])`, 'g')

/** O texto aparece na saida do terminal? Compara sem sequencias e sem espacos. */
export function mostraTexto(saida: string, texto: string): boolean {
  return saida.replace(SEQUENCIA, '').replace(/\s+/g, '').includes(texto.replace(/\s+/g, ''))
}

/** Quem procura o texto na saida que chega (para o aguardarSaida). */
const procurar =
  (texto: string) =>
  (saida: string): boolean =>
    mostraTexto(saida, texto)

/**
 * As setas do seletor: todas para a esquerda (ele para no low), depois para a direita ate o nivel.
 * O max vai ate o fim, porque nem todo modelo tem todos os niveis no meio.
 */
export function teclasDoSeletor(alvo: Esforco): string[] {
  const direita = alvo === 'max' ? ESFORCOS.length : ESFORCOS.indexOf(alvo)
  return [...Array<string>(ESFORCOS.length).fill(ESQUERDA), ...Array<string>(direita).fill(DIREITA)]
}

/** Ao vivo vale parado, pronto sem estado ou trabalhando; esperando voce (permissao, pergunta), nao. */
export function podeAoVivo(estado: EstadoAgente | undefined, pronto: boolean): boolean {
  return podeDigitar(estado, pronto) || estado === 'trabalhando'
}

export interface DepsEsforco {
  escrever(terminalId: string, dados: string): void
  esperar(ms: number): Promise<void>
  /** Espera a saida do terminal satisfazer `achou` em ate `ms` (so o que chega daqui para a frente). */
  aguardarSaida(terminalId: string, achou: (saida: string) => boolean, ms: number): Promise<boolean>
}

/**
 * Digita a troca no agente. false = nao deu (sem o menu do comando: apaga o que digitou e devolve a
 * caixa; sem o seletor: o comando ja foi, nao aperta mais nada). Quem chama ja conferiu o estado e
 * o claude.exe rodando.
 */
export async function trocarEsforcoAoVivo(deps: DepsEsforco, id: string, alvo: Esforco): Promise<boolean> {
  deps.escrever(id, GUARDAR_CAIXA)
  await deps.esperar(PAUSA_ENTER_MS)
  const menu = deps.aguardarSaida(id, procurar(TEXTO_MENU_EFFORT), ESPERA_TELA_MS)
  deps.escrever(id, COMANDO)
  if (!(await menu)) {
    deps.escrever(id, APAGAR)
    await deps.esperar(PAUSA_ENTER_MS)
    deps.escrever(id, GUARDAR_CAIXA)
    return false
  }
  const seletor = deps.aguardarSaida(id, procurar(TEXTO_SELETOR_EFFORT), ESPERA_TELA_MS)
  await apertarEnter({ escrever: (dados) => deps.escrever(id, dados), esperar: deps.esperar })
  if (!(await seletor)) return false
  for (const tecla of teclasDoSeletor(alvo)) {
    deps.escrever(id, tecla)
    await deps.esperar(PAUSA_SETA_MS)
  }
  deps.escrever(id, TECLA_SO_ESTA_SESSAO)
  return true
}
