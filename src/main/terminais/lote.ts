// Saida dos terminais em lotes (Fatia 50). O agente trabalhando manda dezenas de pedacinhos por segundo, e cada um
// virava uma mensagem para a tela. O primeiro pedaco sai na hora (a letra digitada nao espera); os que chegam logo
// depois saem juntos.

/** Um lote por terminal a cada tanto (ms): menos que um quadro de 60 Hz. */
export const JANELA_DO_LOTE_MS = 12
/** Saida grande nao espera: o lote deste tamanho (letras) sai na hora. */
const LOTE_CHEIO = 64_000

interface Pendente {
  dados: string
  relogio: ReturnType<typeof setTimeout>
}

export class LoteDeSaida {
  private readonly pendentes = new Map<string, Pendente>()

  constructor(private readonly enviar: (terminalId: string, dados: string) => void) {}

  anotar(terminalId: string, dados: string): void {
    const p = this.pendentes.get(terminalId)
    if (!p) {
      this.enviar(terminalId, dados)
      this.abrirJanela(terminalId)
      return
    }
    p.dados += dados
    if (p.dados.length >= LOTE_CHEIO) this.despejar(terminalId)
  }

  /**
   * Manda ja o que espera. Antes de avisar que o terminal saiu, e antes de a tela receber o historico dele: o que
   * esta no historico nao pode chegar de novo depois.
   */
  despejar(terminalId: string): void {
    const p = this.pendentes.get(terminalId)
    if (!p) return
    clearTimeout(p.relogio)
    this.pendentes.delete(terminalId)
    if (p.dados) this.enviar(terminalId, p.dados)
  }

  private abrirJanela(terminalId: string): void {
    const relogio = setTimeout(() => {
      const dados = this.pendentes.get(terminalId)?.dados ?? ''
      this.pendentes.delete(terminalId)
      if (!dados) return
      this.enviar(terminalId, dados)
      this.abrirJanela(terminalId)
    }, JANELA_DO_LOTE_MS)
    this.pendentes.set(terminalId, { dados: '', relogio })
  }
}
