// Quadros de site (CG-D, D91): a lista salva no estado e as views vivas. Nao e um `Quadro`: sem pasta,
// conta de CLI, terminal, MCP nem time, entao fica fora do "mandar ao agente" e do time sem nenhum `if`.
// A view e a pagina de verdade ficam atras de dependencias injetadas (view.ts): o teste roda sem Electron.
import type { Caixa, EstadoSalvo, Posicao, QuadroSite, SiteId } from '../../shared/model'
import type { RetanguloSite } from '../../shared/ipcSite'
import { lugarLivre } from '../../shared/lugar'
import type { Armazem } from '../estado/armazem'
import { contaValida, siteValido } from './conta'
import { retanguloValido, zoomValido } from './retangulo'

/** O que o servico pede a uma view. A implementacao de verdade e a `WebContentsView` de view.ts. */
export interface ViewDeSite {
  /** Posicao e tamanho em cima da janela, em numeros inteiros. */
  definirBounds(r: RetanguloSite): void
  definirZoom(zoom: number): void
  definirVisivel(visivel: boolean): void
  recarregar(): void
}

export interface DepsServicoSites {
  armazem: Armazem
  novoId(): string
  /** Cria a view do site (ja comecando a carregar). So e chamada quando o quadro vai aparecer. */
  criarView(site: QuadroSite): ViewDeSite
  /** Poe a view na janela. */
  adicionar(view: ViewDeSite): boolean // false = sem janela: o servico fecha a view na hora
  /** Tira a view da janela e fecha a pagina (libera a memoria). */
  tirar(view: ViewDeSite): void
}

const LARGURA = 720
const ALTURA = 520
const MARGEM = 24

/** A direita do quadro mais a direita, na mesma altura; lousa vazia comeca em (40, 40). */
function proximaPosicao(caixas: Caixa[]): Posicao {
  const ultimo = caixas.reduce<Caixa | undefined>(
    (m, c) => (!m || c.x + c.largura > m.x + m.largura ? c : m),
    undefined,
  )
  return ultimo ? { x: ultimo.x + ultimo.largura + MARGEM, y: ultimo.y } : { x: 40, y: 40 }
}

const caixaBoa = (c: Caixa): boolean =>
  [c.x, c.y, c.largura, c.altura].every(Number.isFinite) && c.largura >= 50 && c.altura >= 50

export class ServicoSites {
  private readonly views = new Map<string, ViewDeSite>()

  constructor(private readonly deps: DepsServicoSites) {}

  listar(): QuadroSite[] {
    return this.deps.armazem.carregar().sites ?? []
  }

  /** Sem `posicao`, entra a direita do mais a direita; com ela, no lugar livre mais perto (nunca em cima de outro). */
  criar(qual: SiteId, conta: string, posicao?: Posicao): QuadroSite {
    if (!siteValido(qual)) throw new Error('Site desconhecido')
    if (!contaValida(conta)) throw new Error('Apelido inválido: use minúsculas, números e hífen (1 a 30)')
    const estado = this.deps.armazem.carregar()
    const ocupadas = this.ocupadas(estado)
    const site: QuadroSite = {
      id: this.deps.novoId(),
      qual,
      conta,
      caixa: { ...lugarLivre(ocupadas, posicao ?? proximaPosicao(ocupadas), { largura: LARGURA, altura: ALTURA }), largura: LARGURA, altura: ALTURA },
    }
    estado.sites = [...(estado.sites ?? []), site]
    this.deps.armazem.salvar(estado)
    return site
  }

  private ocupadas(estado: EstadoSalvo): Caixa[] {
    return [...estado.quadros.map((q) => q.caixa), ...(estado.sites ?? []).map((s) => s.caixa)]
  }

  /** Fecha a view e apaga o quadro. Id que nao existe: nada. */
  remover(id: string): void {
    this.fecharView(id)
    const estado = this.deps.armazem.carregar()
    if (!estado.sites?.some((s) => s.id === id)) return
    estado.sites = estado.sites.filter((s) => s.id !== id)
    this.deps.armazem.salvar(estado)
  }

  /** Guarda a caixa do quadro na lousa. Caixa fora do razoavel ou id que nao existe: nada. */
  mover(id: string, caixa: Caixa): void {
    if (!caixaBoa(caixa)) return
    const estado = this.deps.armazem.carregar()
    const site = estado.sites?.find((s) => s.id === id)
    if (!site) return
    site.caixa = { x: caixa.x, y: caixa.y, largura: caixa.largura, altura: caixa.altura }
    this.deps.armazem.salvar(estado)
  }

  /**
   * Poe a view em cima do retangulo. Na primeira vez cria a view; num site que dormia, cria de novo e
   * tira o `dormindo`. Retangulo ou zoom fora do razoavel nao chegam a view.
   * Caminho quente (CG-D2c): com a view ja viva o site nao dorme (`dormir` e `remover` tiram a view do mapa), entao
   * so se ajusta retangulo, zoom e visivel, SEM ler o estado do disco. O disco so e lido para criar ou acordar.
   */
  mostrar(id: string, retangulo: unknown, zoom: unknown): void {
    const z = zoomValido(zoom)
    if (!retanguloValido(retangulo) || z === null) return
    const view = this.views.get(id) ?? this.abrirView(id)
    if (!view) return
    view.definirBounds({
      x: Math.round(retangulo.x),
      y: Math.round(retangulo.y),
      largura: Math.max(1, Math.round(retangulo.largura)),
      altura: Math.max(1, Math.round(retangulo.altura)),
    })
    view.definirZoom(z)
    view.definirVisivel(true)
  }

  /** Caminho frio do `mostrar`: le o estado, cria a view, poe na janela e tira o `dormindo`. */
  private abrirView(id: string): ViewDeSite | null {
    const estado = this.deps.armazem.carregar()
    const site = estado.sites?.find((s) => s.id === id)
    if (!site) return null
    const view = this.deps.criarView(site)
    if (!this.deps.adicionar(view)) {
      this.deps.tirar(view) // sem janela, a pagina nao fica rodando escondida (revisao de seguranca m2)
      return null
    }
    this.views.set(id, view)
    if (site.dormindo) {
      delete site.dormindo
      this.deps.armazem.salvar(estado)
    }
    return view
  }

  /** Some sem perder a pagina. */
  esconder(id: string): void {
    this.views.get(id)?.definirVisivel(false)
  }

  /** Fecha a pagina e libera a memoria; o quadro fica, marcado `dormindo`. */
  dormir(id: string): void {
    const estado = this.deps.armazem.carregar()
    const site = estado.sites?.find((s) => s.id === id)
    if (!site) return
    this.fecharView(id)
    if (site.dormindo) return
    site.dormindo = true
    this.deps.armazem.salvar(estado)
  }

  recarregar(id: string): void {
    this.views.get(id)?.recarregar()
  }

  /** Ao fechar a janela: tira todas as views. O estado salvo nao muda (os quadros voltam na proxima abertura). */
  fecharTudo(): void {
    for (const id of [...this.views.keys()]) this.fecharView(id)
  }

  private fecharView(id: string): void {
    const view = this.views.get(id)
    if (!view) return
    this.views.delete(id)
    this.deps.tirar(view)
  }
}
