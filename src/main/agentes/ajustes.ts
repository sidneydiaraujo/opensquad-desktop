// Trocar modelo e esforco de um agente aberto (T19.1, D25, D49, D70). O `/model` e o `/effort high`
// do Claude gravam a escolha como padrao da CONTA (o VSCode e os outros quadros dela mudariam junto);
// por isso o modelo reabre o agente, ja com `--model`/`--effort` do quadro salvo, na mesma conversa
// (`--resume`), so com ele parado. O esforco sozinho troca ao vivo, ate trabalhando, pelo seletor do
// `/effort` "so nesta sessao" (D70); se nao der, cai no reabrir.
import { podeDigitar } from '../../shared/compactar'
import type { AjusteAgente, AvisoAgente, Esforco, QuandoAjusta } from '../../shared/model'
import { podeAoVivo } from './esforcoAoVivo'

export interface DepsAjustes {
  aberto(terminalId: string): boolean
  aviso(terminalId: string): AvisoAgente | null
  /** O Claude ja desenhou a linha de status neste terminal (D49). */
  pronto(terminalId: string): boolean
  /** O claude.exe ainda roda no terminal? (ele nao avisa quando sai; terminais/filhos.ts) */
  temClaude(terminalId: string): Promise<boolean>
}

export interface DepsFilaAjustes extends DepsAjustes {
  /** Fecha o terminal do quadro e pede a tela para abrir de novo (o comando le o quadro salvo). */
  reabrir(quadroId: string): void
  /** Digita a troca de esforco no agente (agentes/esforcoAoVivo.ts); false = nao deu. Sem ele, so reabre. */
  esforcoAoVivo?(quadroId: string, esforco: Esforco): Promise<boolean>
}

/** O que espera o agente: reabrir (modelo, kanban, ou o ao vivo nao deu) ou so o esforco ao vivo. */
interface Pendente {
  reabrir: boolean
  esforco?: Esforco
}

export class FilaAjustes {
  /** Quadros com troca esperando. O valor novo ja esta salvo no quadro. */
  private readonly pendentes = new Map<string, Pendente>()
  /** Trocas ao vivo digitando agora, uma de cada vez por quadro. */
  private readonly digitando = new Map<string, Promise<boolean>>()

  constructor(private readonly deps: DepsFilaAjustes) {}

  /** O quadro ja guardou a mudanca; aqui so se decide como e quando ela chega ao agente. */
  async pedir(quadroId: string, mudanca: AjusteAgente): Promise<QuandoAjusta> {
    if (!this.deps.aberto(quadroId)) {
      this.pendentes.delete(quadroId)
      return 'naAbertura'
    }
    const soEsforco =
      mudanca.modelo === undefined &&
      mudanca.kanban === undefined &&
      mudanca.celular === undefined &&
      !this.pendentes.get(quadroId)?.reabrir
    if (soEsforco && mudanca.esforco) {
      if (await this.aoVivo(quadroId, mudanca.esforco)) {
        this.pendentes.delete(quadroId)
        return 'aoVivo'
      }
      // da para digitar e nao deu: cai no reabrir. Esperando voce: tenta de novo quando ele seguir
      if (!this.podeTentarAoVivo(quadroId)) {
        this.pendentes.set(quadroId, { reabrir: false, esforco: mudanca.esforco })
        return 'quandoParar'
      }
    }
    if (await this.podeReabrir(quadroId)) {
      this.reabrir(quadroId)
      return 'agora'
    }
    this.pendentes.set(quadroId, { reabrir: true })
    return 'quandoParar'
  }

  /** Chamado a cada estado novo: o agente seguiu (esforco ao vivo) ou parou (reabrir). */
  aoEstado(quadroId: string, aviso: AvisoAgente): Promise<void> {
    const pendente = this.pendentes.get(quadroId)
    if (!pendente) return Promise.resolve()
    const vivo = !pendente.reabrir && aviso.estado === 'trabalhando'
    if (!vivo && !podeDigitar(aviso.estado, false)) return Promise.resolve()
    return this.tentar(quadroId)
  }

  /** O Claude acabou de ficar pronto (primeira linha de status): troca pedida na abertura vale agora. */
  aoPronto(quadroId: string): Promise<void> {
    return this.pendentes.has(quadroId) ? this.tentar(quadroId) : Promise.resolve()
  }

  /** O terminal do quadro fechou: a troca ja vai no comando da proxima abertura. */
  esquecer(quadroId: string): void {
    this.pendentes.delete(quadroId)
  }

  /** Tem troca esperando ou digitando (o compactar sozinho espera). */
  pendente(quadroId: string): boolean {
    return this.pendentes.has(quadroId) || this.digitando.has(quadroId)
  }

  private async tentar(quadroId: string): Promise<void> {
    const pendente = this.pendentes.get(quadroId)
    if (!pendente) return
    if (!pendente.reabrir && pendente.esforco) {
      if (await this.aoVivo(quadroId, pendente.esforco)) {
        this.pendentes.delete(quadroId)
        return
      }
      if (!this.podeTentarAoVivo(quadroId)) return
      // tentou e nao deu: espera parar e reabre, sem digitar de novo a cada estado
      pendente.reabrir = true
    }
    if (await this.podeReabrir(quadroId)) this.reabrir(quadroId)
  }

  private podeTentarAoVivo(quadroId: string): boolean {
    return podeAoVivo(this.deps.aviso(quadroId)?.estado, this.deps.pronto(quadroId))
  }

  /** Digita a troca se o agente esta num estado que aceita e o claude.exe roda. Nunca lanca. */
  private async aoVivo(quadroId: string, esforco: Esforco): Promise<boolean> {
    const digitar = this.deps.esforcoAoVivo
    if (!digitar || !this.podeTentarAoVivo(quadroId) || !(await this.deps.temClaude(quadroId))) return false
    const anterior = this.digitando.get(quadroId) ?? Promise.resolve(true)
    const agora = anterior.then(() => digitar(quadroId, esforco)).catch(() => false)
    this.digitando.set(quadroId, agora)
    try {
      return await agora
    } finally {
      if (this.digitando.get(quadroId) === agora) this.digitando.delete(quadroId)
    }
  }

  /**
   * Parado (ou pronto e ainda sem estado): reabre. Sem claude.exe (saiu, ficou o PowerShell):
   * reabre tambem, e o agente volta com o modelo novo. Trabalhando, esperando voce ou na
   * pergunta de confianca da pasta: nao. Parado ja basta: perguntar ao Windows custa ~3 s e
   * nao muda a resposta (A15).
   */
  private async podeReabrir(quadroId: string): Promise<boolean> {
    if (podeDigitar(this.deps.aviso(quadroId)?.estado, this.deps.pronto(quadroId))) return true
    return !(await this.deps.temClaude(quadroId))
  }

  private reabrir(quadroId: string): void {
    this.pendentes.delete(quadroId)
    this.deps.reabrir(quadroId)
  }
}
