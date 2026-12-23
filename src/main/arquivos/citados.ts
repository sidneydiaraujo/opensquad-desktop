// Qual arquivo o agente citou no terminal (R1.6, refeito na Fatia 50). A tela manda o texto e o main procura SO dentro
// das pastas salvas; a resposta e sempre {repoId, relativo}, e abrir confere tudo de novo (ServicoArquivos.absoluto).
import type { Repo } from '../../shared/model'
import { dentroDe, ehAbsoluto, juntar, limparCitado, type AchadoCitado } from '../../shared/citado'

export interface DepsCitados {
  repos(): Repo[]
  home: string
  /** O arquivo existe, dentro da pasta salva? */
  existe(repoId: string, relativo: string): Promise<boolean>
  /** Quando foi salvo por ultimo (ms); 0 se nao der para ver. */
  mudouEm(repo: Repo, relativo: string): Promise<number>
  indice: { terminamCom(raiz: string, fim: string): Promise<string[]> }
}

/** Nome repetido em mais pastas que isto nao vira link: seria chute. */
const MAXIMO_DE_IGUAIS = 12

export class ProcuradorDeCitados {
  constructor(private readonly deps: DepsCitados) {}

  /**
   * Um resultado por texto, na mesma ordem; null = nao vira link. `repoIds`: a pasta do quadro e o projeto dele;
   * `pastas`: as pastas citadas logo acima ("Os arquivos estao em C:\x\docs:"), da mais perto para a mais longe.
   */
  async achar(repoIds: string[], textos: string[], pastas: string[]): Promise<Array<AchadoCitado | null>> {
    const todos = this.deps.repos()
    const daqui = repoIds.map((id) => todos.find((r) => r.id === id)).filter((r): r is Repo => r !== undefined)
    return Promise.all(textos.map((t) => this.um(t, todos, daqui, pastas).catch(() => null)))
  }

  private async um(texto: string, todos: Repo[], daqui: Repo[], pastas: string[]): Promise<AchadoCitado | null> {
    const limpo = limparCitado(texto, this.deps.home)
    if (!limpo) return null
    if (ehAbsoluto(limpo)) return this.absoluto(limpo, todos)
    const solto = !limpo.includes('/')
    // nome solto: a pasta citada logo acima vale mais que a raiz; caminho com pasta: a raiz primeiro
    const tentativas = [() => this.naRaiz(limpo, todos, daqui), () => this.nasPastas(limpo, todos, daqui, pastas)]
    if (solto) tentativas.reverse()
    for (const tentar of tentativas) {
      const achado = await tentar()
      if (achado) return achado
    }
    return limpo.startsWith('../') ? null : this.pelaLista(limpo, daqui)
  }

  /** Caminho inteiro: a pasta salva mais funda que o contem, mesmo que nao seja a do quadro. */
  private async absoluto(limpo: string, todos: Repo[]): Promise<AchadoCitado | null> {
    const donos = todos
      .map((repo) => ({ repo, relativo: dentroDe(repo.caminho, limpo) }))
      .filter((d): d is { repo: Repo; relativo: string } => !!d.relativo)
      .sort((a, b) => b.repo.caminho.length - a.repo.caminho.length)
    for (const { repo, relativo } of donos) {
      if (await this.deps.existe(repo.id, relativo)) return { repoId: repo.id, relativo }
    }
    return null
  }

  private async naRaiz(limpo: string, todos: Repo[], daqui: Repo[]): Promise<AchadoCitado | null> {
    return this.nasPastas(limpo, todos, daqui, [''])
  }

  private async nasPastas(limpo: string, todos: Repo[], daqui: Repo[], pastas: string[]): Promise<AchadoCitado | null> {
    for (const citada of pastas) {
      const pasta = limparCitado(citada, this.deps.home)
      const bases = ehAbsoluto(pasta) ? [pasta] : daqui.map((r) => `${r.caminho.replace(/\\/g, '/')}/${pasta}`)
      for (const base of bases) {
        const inteiro = juntar(base, limpo)
        const achado = inteiro ? await this.absoluto(inteiro, todos) : null
        if (achado) return achado
      }
    }
    return null
  }

  /** Quem termina com o texto citado; repetido, o que mudou por ultimo (e quase sempre o que o agente acabou de mexer). */
  private async pelaLista(limpo: string, daqui: Repo[]): Promise<AchadoCitado | null> {
    for (const repo of daqui) {
      const iguais = await this.deps.indice.terminamCom(repo.caminho, limpo)
      if (iguais.length > MAXIMO_DE_IGUAIS) return null
      const escolhido = await this.maisNovo(repo, iguais)
      if (escolhido) return { repoId: repo.id, relativo: escolhido }
    }
    return null
  }

  private async maisNovo(repo: Repo, iguais: string[]): Promise<string | null> {
    const vivos: Array<{ relativo: string; em: number }> = []
    for (const relativo of iguais) {
      // a lista pode ter segundos de idade: so vale o que ainda existe
      if (await this.deps.existe(repo.id, relativo)) {
        vivos.push({ relativo, em: iguais.length > 1 ? await this.deps.mudouEm(repo, relativo) : 0 })
      }
    }
    return vivos.sort((a, b) => b.em - a.em)[0]?.relativo ?? null
  }
}
