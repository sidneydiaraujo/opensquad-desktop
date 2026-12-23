// Acompanha o agente abrindo (Fatia 51): responde sozinho a pergunta "voce confia nesta pasta?" e diz a tela quando
// tirar o "Estamos preparando tudo". Pedido do Sidney em 23/12/2026 (D105): a pasta ja foi escolhida por ele no Mãozinha.
// So essa pergunta e respondida, so com a pasta do quadro escrita nela e so depois de ver a opcao "sim" marcada: no
// Claude a marcada e "No, exit". Permissao de comando ou de edicao nunca passa por aqui.
import type { FasePreparo } from '../../shared/preparo'
import type { Provedor } from '../../shared/model'
import { Telinha } from './telinha'

/** Depois disto, quieto e sem estar pronto: o agente espera alguma coisa que so o usuario responde. */
export const QUIETO_MS = 10_000
/** Nunca segura a tela mais que isto. */
export const LIMITE_MS = 30_000
/** A caixa do Codex aparece antes da pergunta da pasta: so vale depois deste tempo sem pergunta (com e sem o arquivo da conversa). */
export const FIRME_CODEX_MS = 2_500
const FIRME_SEM_ARQUIVO_MS = 5_000
/** Pronto pela caixa: a pergunta da pasta ainda pode chegar atrasada e e respondida por este tempo. */
export const ATRASO_CODEX_MS = 20_000
/** Espera o "sim" ficar marcado depois da seta. */
const MARCAR_MS = 8_000
/** A tecla dada antes de o Claude comecar a ouvir se perde (prova `preparo`): repete, so com o "nao" ainda marcado. */
const REPETIR_MS = 1_200
const BATIDA_MS = 250

// eslint-disable-next-line no-control-regex
const SETA_OU_ESC = /^\x1b(?:[[O][A-DHF])?$/

const junto = (t: string): string => t.replace(/[\s│]+/g, '').toLowerCase()

/** O Claude encurta caminho comprido: `C:\\Users\\eu\\pro… [+50 chars] …\\app`. Vale se comeco, fim e tamanho batem. */
function caminhoEncurtado(texto: string, cwd: string): boolean {
  const [tela, alvo] = [texto.toLowerCase(), cwd.toLowerCase()]
  for (const m of tela.matchAll(/… \[\+(\d+) chars\] …/g)) {
    const pulo = Number(m[1])
    const [antes, depois] = [tela.slice(0, m.index), tela.slice(m.index + m[0].length)]
    for (let h = 1; h + pulo < alvo.length; h++) if (antes.endsWith(alvo.slice(0, h)) && depois.startsWith(alvo.slice(h + pulo))) return true
  }
  return false
}

/** A pergunta de confianca desta pasta esta na tela? A pasta pode vir cortada em linhas ou com ~. Puro. */
export function perguntaDaPasta(provedor: Provedor, texto: string, cwd: string, home: string): boolean {
  const pergunta = provedor === 'claude' ? /trust/i.test(texto) && /Yes, (?:I trust|proceed)/i.test(texto) : /Trust and continue/i.test(texto)
  if (!pergunta) return false
  const tela = junto(texto)
  const curto = cwd.toLowerCase().startsWith(home.toLowerCase()) ? `~${cwd.slice(home.length)}` : cwd
  return tela.includes(junto(cwd)) || caminhoEncurtado(texto, cwd) || (provedor === 'codex' && tela.includes(junto(curto)))
}

/** Qual opcao esta marcada na tela. Puro. */
export function opcaoMarcada(provedor: Provedor, texto: string): 'sim' | 'nao' | null {
  const opcoes = provedor === 'claude' ? /[>❯›]\s*(?:\d\.\s*)?(Yes|No)\b/g : /[>❯›]\s*(?:\d\.\s*)?(Trust and continue|Back to)/g
  const ultima = [...texto.matchAll(opcoes)].at(-1)?.[1]
  if (!ultima) return null
  return /^(Yes|Trust)/.test(ultima) ? 'sim' : 'nao'
}

/** Login, programa que falta, atualizacao: o usuario precisa ver o terminal ja. Puro. */
export function precisaDoUsuario(texto: string): boolean {
  return /Sign in with|Select login method|Choose the (?:text )?(?:style|theme)|CommandNotFoundException|Update now/i.test(texto)
}

const CAIXA_CODEX = /Ask Codex to do anything|\? for shortcuts/i

interface Abrindo {
  provedor: Provedor
  cwd: string
  fase: FasePreparo
  tela: Telinha
  desde: number
  ultimaSaida: number
  caixaDesde: number | null
  /** Quando pediu para marcar o "sim"; null = ainda nao mexeu. */
  marcouEm: number | null
  ultimaTecla: number
  confiou: boolean
  segurado: string
  /** O Codex ja criou o arquivo da conversa. */
  temArquivo: boolean
  /** Ja liberado para o usuario; so espera a pergunta atrasada ate esta hora (ms). */
  liberadoAte: number | null
  relogio: ReturnType<typeof setInterval>
}

export interface DepsPreparo {
  home: string
  escrever(terminalId: string, dados: string): void
  avisar(terminalId: string, fase: FasePreparo): void
  anotar(mensagem: string): void
  agora?(): number
}

export class PreparoDosAgentes {
  private readonly abrindo = new Map<string, Abrindo>()

  constructor(private readonly deps: DepsPreparo) {}

  private agora(): number {
    return this.deps.agora?.() ?? Date.now()
  }

  /** O agente vai abrir agora neste terminal. */
  comecar(terminalId: string, provedor: Provedor, cwd: string, tamanho: { cols: number; rows: number }): void {
    this.esquecer(terminalId)
    const agora = this.agora()
    const relogio = setInterval(() => this.passo(terminalId), BATIDA_MS)
    relogio.unref?.()
    this.abrindo.set(terminalId, {
      provedor,
      cwd,
      fase: 'abrindo',
      tela: new Telinha(tamanho.cols, tamanho.rows),
      desde: agora,
      ultimaSaida: agora,
      caixaDesde: null,
      marcouEm: null,
      ultimaTecla: 0,
      confiou: false,
      segurado: '',
      temArquivo: false,
      liberadoAte: null,
      relogio,
    })
  }

  /** A fase para quem monta a tela agora; null = nada abrindo. */
  fase(terminalId: string): FasePreparo | null {
    const a = this.abrindo.get(terminalId)
    return a && a.liberadoAte === null ? a.fase : null
  }

  aoDados(terminalId: string, dados: string): void {
    const a = this.abrindo.get(terminalId)
    if (!a) return
    a.tela.escrever(dados)
    a.ultimaSaida = this.agora()
  }

  redimensionar(terminalId: string, cols: number, rows: number): void {
    this.abrindo.get(terminalId)?.tela.tamanho(cols, rows)
  }

  /** A linha de status do Claude rodou: pronto. No Codex e o arquivo da conversa, que pode vir antes da pergunta. */
  pronto(terminalId: string): void {
    const a = this.abrindo.get(terminalId)
    if (a?.provedor === 'codex') a.temArquivo = true
    else this.terminar(terminalId, 'pronto')
  }

  /**
   * O que o usuario digita enquanto abre fica guardado e entra quando o agente estiver pronto: um Enter na hora da
   * pergunta escolheria "No, exit". Devolve true se guardou.
   */
  segurar(terminalId: string, dados: string, digitou = true): boolean {
    const a = this.abrindo.get(terminalId)
    if (!a || a.liberadoAte !== null) return false
    // Esc e setas mudariam a opcao da pergunta: somem. O resto que comeca com ESC e resposta do proprio terminal: passa
    if (!digitou) return SETA_OU_ESC.test(dados)
    a.segurado = (a.segurado + dados).slice(0, 4_000)
    return true
  }

  /** O usuario pediu para ver o terminal, ou ele saiu. */
  mostrar(terminalId: string): void {
    this.terminar(terminalId, 'aberto')
  }

  esquecer(terminalId: string): void {
    const a = this.abrindo.get(terminalId)
    if (a) clearInterval(a.relogio)
    this.abrindo.delete(terminalId)
  }

  private terminar(terminalId: string, fase: 'pronto' | 'aberto'): void {
    const a = this.abrindo.get(terminalId)
    if (!a) return
    // o Codex continua vigiado um pouco: a pergunta da pasta pode vir depois da caixa
    if (fase === 'pronto' && a.provedor === 'codex' && !a.confiou) a.liberadoAte = this.agora() + ATRASO_CODEX_MS
    else this.esquecer(terminalId)
    this.deps.avisar(terminalId, fase)
    // no "aberto" a tela mudou de assunto (login, erro): o que foi digitado para o agente nao vai para la
    if (fase === 'pronto' && a.segurado) this.deps.escrever(terminalId, a.segurado)
  }

  private mudar(terminalId: string, a: Abrindo, fase: FasePreparo): void {
    if (a.fase === fase || a.liberadoAte !== null) return
    a.fase = fase
    this.deps.avisar(terminalId, fase)
  }

  private passo(terminalId: string): void {
    const a = this.abrindo.get(terminalId)
    if (!a) return
    if (a.liberadoAte !== null && (a.confiou || this.agora() > a.liberadoAte)) return this.esquecer(terminalId)
    const texto = a.tela.texto()
    if (this.confiar(terminalId, a, texto)) return
    if (a.liberadoAte !== null) return
    if (precisaDoUsuario(texto) || this.demorou(a, texto)) return this.mostrar(terminalId)
    if (texto.trim()) this.mudar(terminalId, a, 'ligando')
    if (a.provedor === 'codex' && this.caixaFirme(a, texto)) this.terminar(terminalId, 'pronto')
  }

  private demorou(a: Abrindo, texto: string): boolean {
    const agora = this.agora()
    return agora - a.desde > LIMITE_MS || (texto.trim() !== '' && agora - a.ultimaSaida > QUIETO_MS)
  }

  private caixaFirme(a: Abrindo, texto: string): boolean {
    if (!CAIXA_CODEX.test(texto)) return false
    a.caixaDesde ??= this.agora()
    return this.agora() - a.caixaDesde > (a.confiou || a.temArquivo ? FIRME_CODEX_MS : FIRME_SEM_ARQUIVO_MS)
  }

  /** Cuida da pergunta da pasta; true = esta no meio dela, nada mais a fazer nesta batida. */
  private confiar(terminalId: string, a: Abrindo, texto: string): boolean {
    if (a.confiou) return false
    if (a.marcouEm === null && !perguntaDaPasta(a.provedor, texto, a.cwd, this.deps.home)) return false
    this.mudar(terminalId, a, 'confiando')
    if (opcaoMarcada(a.provedor, texto) === 'sim') {
      a.confiou = true
      a.caixaDesde = null
      this.deps.anotar(`confiança da pasta respondida sozinha: ${terminalId}`)
      this.deps.escrever(terminalId, '\r')
      return true
    }
    const agora = this.agora()
    a.marcouEm ??= agora
    if (agora - a.marcouEm > MARCAR_MS) this.mostrar(terminalId) // nao viu o "sim" marcado: nenhum Enter, o usuario responde
    else if (agora - a.ultimaTecla > REPETIR_MS) {
      a.ultimaTecla = agora
      // Claude: seta para baixo ate o "Yes"; Codex: o numero da opcao so marca
      this.deps.escrever(terminalId, a.provedor === 'claude' ? '\x1b[B' : '1')
    }
    return true
  }
}
