// Converte o estado salvo em nos do React Flow (T3.4b, D13: so quadros, soltos; D14: a pasta da o nome). Funcao pura.
import type { Node } from '@xyflow/react'
import type { Caixa, EstadoTela, PerfilComConta, QuandoAjusta, Quadro, Repo, TipoQuadro, Viewport } from '../../../shared/model'
import type { BlocoNo } from './blocos/nosDeBlocos'
import type { SiteNo } from './sites/nosDeSites'
import { projetoDo } from './projeto'

export interface AcoesLousa {
  removerQuadro(quadroId: string): void
  trocarConta(quadroId: string, perfilId: string): Promise<void>
  /** Caminho clicado no terminal (T8.3): abre no leitor ou no programa do Windows. */
  abrirArquivo(repoId: string, relativo: string): void
  /** Enquadra o quadro na tela; de novo, volta a vista de antes (T8.4). */
  ampliar(quadroId: string): void
  /** Papel no time (T29.1); vazio tira. */
  definirPapel(quadroId: string, papel: string): Promise<void>
  /** Agente ou terminal livre embaixo deste, na mesma pasta e conta, fora do time (A20). */
  abrirAoLado(quadro: Quadro, tipo: TipoQuadro): Promise<void>
  /** Liga ou desliga o kanban do agente (A24); o main reabre o agente quando ele parar. */
  ligarKanban(quadroId: string, ligado: boolean): Promise<QuandoAjusta>
  /** Liga ou desliga o Remote Control do agente (A33); tambem reabre quando ele parar. */
  ligarCelular(quadroId: string, ligado: boolean): Promise<QuandoAjusta>
}

/** Todo no da lousa: quadro (terminal ou agente), bloco do espaco de planejamento (a nota virou bloco, T38.7) ou quadro de site (CG-D). */
export type NoLousa = QuadroNo | BlocoNo | SiteNo

export type QuadroNo = Node<
  {
    quadro: Quadro
    perfil: PerfilComConta | undefined
    repo: Repo
    /** O projeto em que o agente mexe, achado sozinho (D65); null = a propria pasta. */
    projeto: Repo | null
    /** Nome no cabecalho: o projeto ou a pasta, numerado se tiver mais de um quadro nele. */
    rotulo: string
    /** Contas para onde este quadro pode ir (mesmo provedor: a conversa vai junto). */
    contas: PerfilComConta[]
    /** Agente Claude: tem as bolinhas do time (T28.2, D39). */
    noTime: boolean
    acoes: AcoesLousa
  },
  'quadro'
>

/** Arrastar o cartao da conta para a lousa carrega o id da conta neste tipo. */
export const TIPO_ARRASTE_CONTA = 'application/x-lousa-conta'

const numero = (v: unknown): number | undefined => (typeof v === 'number' ? v : undefined)

/** Posicao e tamanho atuais de um no; depois de redimensionar, width/height mandam no style. */
export function caixaDoNo(no: Node): Caixa {
  return {
    x: no.position.x,
    y: no.position.y,
    largura: no.width ?? numero(no.style?.width) ?? no.measured?.width ?? 0,
    altura: no.height ?? numero(no.style?.height) ?? no.measured?.height ?? 0,
  }
}

/** Quadro de pasta que ja nao existe some (remover a pasta fecha os quadros dela). */
export function montarNos(estado: EstadoTela, acoes: AcoesLousa): QuadroNo[] {
  const repos = new Map(estado.repos.map((r) => [r.id, r]))
  const porPasta = new Map<string, number>()
  return estado.quadros.flatMap((quadro): QuadroNo[] => {
    const repo = repos.get(quadro.repoId)
    if (!repo) return []
    const projeto = projetoDo(quadro, repos)
    const nome = (projeto ?? repo).nome
    const ordem = (porPasta.get(nome) ?? 0) + 1
    porPasta.set(nome, ordem)
    const perfil = estado.perfis.find((p) => p.id === quadro.perfilId)
    return [
      {
        id: quadro.id,
        type: 'quadro',
        position: { x: quadro.caixa.x, y: quadro.caixa.y },
        style: { width: quadro.caixa.largura, height: quadro.caixa.altura },
        dragHandle: '.cabecalho-quadro',
        data: {
          quadro,
          perfil,
          repo,
          projeto,
          rotulo: ordem === 1 ? nome : `${nome} ${ordem}`,
          contas: estado.perfis.filter((p) => !perfil || p.provedor === perfil.provedor),
          noTime: quadro.tipo === 'agente' && perfil?.provedor === 'claude',
          acoes,
        },
      },
    ]
  })
}

/** A area visivel (aprox. 1200x800 px de tela) cruza algum quadro? */
export function algumQuadroVisivel(quadros: Quadro[], v: Viewport): boolean {
  const x0 = -v.x / v.zoom
  const y0 = -v.y / v.zoom
  const x1 = x0 + 1200 / v.zoom
  const y1 = y0 + 800 / v.zoom
  return quadros.some(({ caixa: c }) => c.x < x1 && c.x + c.largura > x0 && c.y < y1 && c.y + c.altura > y0)
}
