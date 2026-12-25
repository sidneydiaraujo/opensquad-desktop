// Atualizar sozinho (D69): olha a pasta deste PC, confere o instalador e, com o Mãozinha parado,
// instala em silencio. A tela so ve a versao pronta e pode pedir "instalar agora".
import type { EstadoAgente } from '../../shared/model'
import { lerPronta, oQueFazer, estaParado, type Acao, type Pronta, type Tentativa } from './regras'

export const PRONTA_JSON = 'pronta.json'
export const TENTATIVA_JSON = 'tentativa.json'

export interface DepsAtualizador {
  pasta: string
  versaoAtual: string
  ler(arquivo: string): string | null
  escrever(arquivo: string, texto: string): void
  apagar(arquivo: string): void
  /** SHA-256 em hexadecimal minusculo; null se o arquivo nao existe. */
  hash(arquivo: string): Promise<string | null>
  /** Tamanho e data do arquivo, baratos de ler: mudou o carimbo, o hash e refeito. null se nao existe. */
  carimbo(arquivo: string): string | null
  semMexerMs(): number
  estadosDosAgentes(): (EstadoAgente | null)[]
  terminaisComPrograma(): Promise<number>
  agora(): number
  /** Chama o instalador e fecha o app (na prova, so anota). */
  instalar(instalador: string): void
  /** A versao pronta para a barra de cima; null tira o aviso. */
  avisar(pronta: { versao: string } | null): void
  log(mensagem: string): void
}

function json(texto: string | null): unknown {
  if (texto === null) return null
  try {
    return JSON.parse(texto)
  } catch {
    return null
  }
}

export class Atualizador {
  private avisada: string | null = null
  /** O ultimo hash calculado: ler o instalador inteiro (100 MB) a cada passada pesava com o PC em uso (D115). */
  private conferido: { arquivo: string; carimbo: string; hash: string | null } | null = null

  constructor(private readonly deps: DepsAtualizador) {}

  private caminho(nome: string): string {
    return `${this.deps.pasta}\\${nome}`
  }

  private mostrar(pronta: Pronta | null): void {
    const versao = pronta?.versao ?? null
    if (versao === this.avisada) return
    this.avisada = versao
    this.deps.avisar(versao ? { versao } : null)
  }

  private async hashDe(arquivo: string, deNovo: boolean): Promise<string | null> {
    const carimbo = this.deps.carimbo(arquivo)
    if (carimbo === null) return null
    const c = this.conferido
    if (!deNovo && c?.arquivo === arquivo && c.carimbo === carimbo) return c.hash
    const hash = await this.deps.hash(arquivo)
    this.conferido = { arquivo, carimbo, hash }
    return hash
  }

  /**
   * A pronta conferida (nome, versao e hash do instalador), ou null. `deNovo` le o instalador inteiro outra vez:
   * obrigatorio logo antes de instalar, para nunca rodar um arquivo trocado depois da primeira conferencia.
   */
  private async prontaConferida(deNovo = false): Promise<Pronta | null> {
    const pronta = lerPronta(json(this.deps.ler(this.caminho(PRONTA_JSON))))
    if (!pronta) return null
    const hash = await this.hashDe(this.caminho(pronta.arquivo), deNovo)
    if (hash !== pronta.sha256) {
      this.deps.log(`atualização ${pronta.versao} ignorada: instalador ausente ou com hash diferente`)
      return null
    }
    return pronta
  }

  private limpar(pronta: Pronta): void {
    for (const nome of [PRONTA_JSON, TENTATIVA_JSON, pronta.arquivo]) this.deps.apagar(this.caminho(nome))
  }

  private instalar(pronta: Pronta): void {
    const tentativa: Tentativa = { versao: pronta.versao, quando: this.deps.agora() }
    this.deps.escrever(this.caminho(TENTATIVA_JSON), JSON.stringify(tentativa))
    this.deps.log(`instalando a ${pronta.versao} (era a ${this.deps.versaoAtual})`)
    this.deps.instalar(this.caminho(pronta.arquivo))
  }

  /** Conferir os terminais abre um PowerShell por terminal: so depois que o resto ja diz que esta parado (D115). */
  private async parado(): Promise<boolean> {
    const p = { semMexerMs: this.deps.semMexerMs(), estadosDosAgentes: this.deps.estadosDosAgentes() }
    if (!estaParado({ ...p, terminaisComPrograma: 0 })) return false
    return estaParado({ ...p, terminaisComPrograma: await this.deps.terminaisComPrograma() })
  }

  /** Uma passada: ao abrir e a cada 2 min. */
  async varrer(): Promise<Acao> {
    const pronta = await this.prontaConferida()
    const tentativa = json(this.deps.ler(this.caminho(TENTATIVA_JSON))) as Tentativa | null
    const base = { pronta, versaoAtual: this.deps.versaoAtual, tentativa, agora: this.deps.agora() }
    let acao = oQueFazer({ ...base, parado: true })
    if (acao === 'instalar') acao = oQueFazer({ ...base, parado: await this.parado() })
    if (acao === 'limpar' && pronta) this.limpar(pronta)
    this.mostrar(acao === 'avisar' || acao === 'instalar' ? pronta : null)
    if (acao !== 'instalar') return acao
    const inteira = await this.prontaConferida(true)
    if (!inteira) {
      this.mostrar(null)
      return 'nada'
    }
    this.instalar(inteira)
    return acao
  }

  /** O botao "Instalar agora" da barra: sem esperar parar; lanca se nao ha versao nova conferida. */
  async instalarAgora(): Promise<void> {
    const pronta = await this.prontaConferida(true)
    const acao = oQueFazer({ pronta, versaoAtual: this.deps.versaoAtual, parado: true, tentativa: null, agora: this.deps.agora() })
    if (!pronta || acao !== 'instalar') throw new Error('Não há versão nova pronta')
    this.instalar(pronta)
  }

  /** A versao avisada agora (a tela pergunta ao abrir). */
  pronta(): { versao: string } | null {
    return this.avisada ? { versao: this.avisada } : null
  }
}
