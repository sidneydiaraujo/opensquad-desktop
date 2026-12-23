// Lista de arquivos de cada pasta salva (Fatia 50). Antes, cada nome citado no terminal varria a pasta inteira com
// leitura sincrona no main, e o app parava de responder. Agora a varredura e assincrona, uma por pasta de cada vez, e
// fica guardada: quem pergunta recebe a lista guardada na hora e ela se refaz por tras quando envelhece.
import type { ItemArquivo } from '../../shared/model'
import { entraNaBusca, visivel } from './regras'

/** Filhos diretos da pasta (caminho absoluto), sem bloquear. Atalho para pasta vem como pasta com `atalho`. */
export type ListarSemTravar = (caminho: string) => Promise<Array<ItemArquivo & { atalho?: boolean }>>

/** Teto de itens visitados numa pasta: a pasta do usuario inteira nao vira uma lista sem fim. */
export const TETO_DO_INDICE = 40_000
/** Lista mais velha que isto se refaz por tras (quem perguntou nao espera). */
export const VALIDADE_DO_INDICE_MS = 20_000
/** Nome que nao foi achado refaz a lista antes de desistir, se ela tiver mais que isto... */
export const FRESCO_MS = 3_000
/** ...e mais que tantas vezes o tempo que a varredura levou: pasta enorme nao vira varredura sem parar. */
const FOLGA_DA_VARREDURA = 20
/** Pastas lidas ao mesmo tempo. */
const JUNTAS = 16

interface Lista {
  arquivos: string[]
  /** Nome do arquivo em minusculas -> caminhos: achar um nome nao percorre a lista inteira. */
  porNome: Map<string, string[]>
  levou: number
  feitaEm: number
  teto: number
  /** Quantos itens a varredura olhou; igual ao teto = ficou coisa de fora. */
  visitas: number
}

/** Anda em largura (a raiz primeiro), pulando git, dependencias, builds e atalhos de pasta, ate `teto` itens. */
export async function varrer(raiz: string, listar: ListarSemTravar, teto: number): Promise<{ arquivos: string[]; visitas: number }> {
  const arquivos: string[] = []
  let nivel = ['']
  let visitas = 0
  while (nivel.length > 0 && visitas < teto) {
    const proximo: string[] = []
    for (let i = 0; i < nivel.length && visitas < teto; i += JUNTAS) {
      const pastas = nivel.slice(i, i + JUNTAS)
      const listas = await Promise.all(pastas.map((p) => listar(p ? `${raiz}/${p}` : raiz).catch(() => [])))
      listas.forEach((itens, n) => {
        for (const item of itens) {
          if (visitas >= teto) return
          visitas++
          const relativo = pastas[n] ? `${pastas[n]}/${item.nome}` : item.nome
          if (!item.pasta) {
            if (visivel(item.nome)) arquivos.push(relativo)
          } else if (!item.atalho && entraNaBusca(item.nome)) proximo.push(relativo)
        }
      })
    }
    nivel = proximo
  }
  return { arquivos, visitas }
}

const nomeDe = (relativo: string): string => relativo.slice(relativo.lastIndexOf('/') + 1).toLowerCase()

function agruparPorNome(arquivos: string[]): Map<string, string[]> {
  const porNome = new Map<string, string[]>()
  for (const a of arquivos) {
    const iguais = porNome.get(nomeDe(a))
    if (iguais) iguais.push(a)
    else porNome.set(nomeDe(a), [a])
  }
  return porNome
}

/** Quem e `fim` ou termina com ele ("main/x.ts" acha "src/main/x.ts", nunca "src/domain/x.ts"). */
function terminamCom(lista: Lista, fim: string): string[] {
  const procurado = fim.toLowerCase()
  return (lista.porNome.get(nomeDe(fim)) ?? []).filter((a) => `/${a.toLowerCase()}`.endsWith(`/${procurado}`))
}

export class IndiceArquivos {
  private readonly listas = new Map<string, Lista>()
  private readonly fazendo = new Map<string, Promise<Lista>>()

  constructor(
    private readonly listar: ListarSemTravar,
    private readonly agora: () => number = Date.now,
  ) {}

  /** Arquivos da pasta (relativos, com /). Espera so na primeira vez; depois devolve o guardado e refaz por tras. */
  async obter(raiz: string, teto = TETO_DO_INDICE): Promise<string[]> {
    return (await this.lista(raiz, teto)).arquivos
  }

  /**
   * Arquivos que terminam com `fim`. Nao achou e a lista ja tem um tempinho: refaz antes de desistir (o agente
   * cita o arquivo que acabou de criar).
   */
  async terminamCom(raiz: string, fim: string): Promise<string[]> {
    const lista = await this.lista(raiz, TETO_DO_INDICE)
    const achados = terminamCom(lista, fim)
    if (achados.length > 0 || this.agora() - lista.feitaEm < Math.max(FRESCO_MS, lista.levou * FOLGA_DA_VARREDURA)) return achados
    return terminamCom(await this.refazer(raiz, lista.teto), fim)
  }

  private async lista(raiz: string, teto: number): Promise<Lista> {
    const lista = this.listas.get(raiz)
    if (!lista || !this.serve(lista, teto)) return this.refazer(raiz, teto)
    const velha = Math.max(VALIDADE_DO_INDICE_MS, lista.levou * FOLGA_DA_VARREDURA)
    if (this.agora() - lista.feitaEm > velha) void this.refazer(raiz, lista.teto)
    return lista
  }

  /** A guardada serve se foi feita com teto igual ou maior, ou se a varredura terminou antes do teto. */
  private serve(lista: Lista, teto: number): boolean {
    return lista.teto >= teto || lista.visitas < lista.teto
  }

  private refazer(raiz: string, teto: number): Promise<Lista> {
    const chave = `${teto}|${raiz}`
    const andando = this.fazendo.get(chave)
    if (andando) return andando
    const comecou = this.agora()
    const nova = varrer(raiz, this.listar, teto)
      .then((r) => {
        const lista: Lista = { ...r, porNome: agruparPorNome(r.arquivos), feitaEm: this.agora(), levou: this.agora() - comecou, teto }
        this.listas.set(raiz, lista)
        return lista
      })
      .finally(() => this.fazendo.delete(chave))
    this.fazendo.set(chave, nova)
    return nova
  }
}
