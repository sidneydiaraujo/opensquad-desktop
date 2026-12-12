// Preferencias da tela em <userData>\preferencias.json (Fatia 46): o main guarda tudo na memoria e junta
// gravacoes seguidas numa escrita so (poucos ms depois). Quem chama `gravar` so recebe a resposta quando o
// valor ja esta no disco; `despejar` forca a escrita agora (botao Salvar, fechar, atualizar). Sem Electron:
// o arquivo entra por `Arquivo`, e o relogio por `agendar`, para o teste nao esperar de verdade.
import {
  completarPreferencias,
  lerTextoDasPreferencias,
  textoDasPreferencias,
  type ChavePreferencia,
  type Preferencias,
} from '../../shared/preferencias'

export interface Arquivo {
  /** O texto do arquivo, ou null se ele nao existe. */
  ler(): string | null
  /** Grava tudo de uma vez (temporario + renomear); lanca se nao deu. */
  gravar(texto: string): void
}

export interface Relogio {
  agendar(fn: () => void, ms: number): unknown
  cancelar(id: unknown): void
}

const RELOGIO_REAL: Relogio = {
  agendar: (fn, ms) => setTimeout(fn, ms),
  cancelar: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
}

/** Quanto esperar por outra mudanca antes de escrever; curto para uma queda do app perder quase nada. */
export const ATRASO_GRAVAR_MS = 150

interface Espera {
  id: unknown
  promessa: Promise<void>
  ok(): void
  falhou(erro: unknown): void
}

export class ServicoPreferencias {
  private valores: Preferencias
  private existe: boolean
  private espera: Espera | null = null

  constructor(
    private readonly arquivo: Arquivo,
    private readonly relogio: Relogio = RELOGIO_REAL,
    private readonly atrasoMs: number = ATRASO_GRAVAR_MS,
  ) {
    const texto = this.lerArquivo()
    this.existe = texto !== null
    this.valores = lerTextoDasPreferencias(texto)
  }

  private lerArquivo(): string | null {
    try {
      return this.arquivo.ler()
    } catch {
      return null
    }
  }

  /** Tudo o que esta guardado; `existe` falso so na primeira abertura (a tela leva o que tinha no navegador). */
  tudo(): { existe: boolean; valores: Preferencias } {
    return { existe: this.existe, valores: { ...this.valores } }
  }

  /** Primeira abertura: o que a tela tinha entra so onde faltava, e o arquivo nasce na hora. */
  migrar(antigas: unknown): void {
    this.valores = completarPreferencias(this.valores, antigas)
    this.existe = true
    this.arquivo.gravar(textoDasPreferencias(this.valores))
  }

  /** Muda um campo na memoria e agenda a escrita; a promessa fecha quando o disco tem o valor (ou falha). */
  gravar(chave: ChavePreferencia, valor: string): Promise<void> {
    this.valores[chave] = valor
    this.existe = true
    if (this.espera) return this.espera.promessa
    let ok!: () => void
    let falhou!: (erro: unknown) => void
    const promessa = new Promise<void>((resolve, reject) => {
      ok = resolve
      falhou = reject
    })
    promessa.catch(() => undefined) // quem chamou recebe o erro; aqui so nao deixa a rejeicao solta
    this.espera = { id: this.relogio.agendar(() => this.escrever(), this.atrasoMs), promessa, ok, falhou }
    return promessa
  }

  temPendencia(): boolean {
    return this.espera !== null
  }

  /** Escreve agora o que estiver esperando; sem nada esperando, responde na hora. */
  despejar(): Promise<void> {
    const espera = this.espera
    if (!espera) return Promise.resolve()
    this.relogio.cancelar(espera.id)
    this.escrever()
    return espera.promessa
  }

  private escrever(): void {
    const espera = this.espera
    if (!espera) return
    this.espera = null
    try {
      this.arquivo.gravar(textoDasPreferencias(this.valores))
      espera.ok()
    } catch (erro) {
      espera.falhou(erro)
    }
  }
}
