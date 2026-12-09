// Gaveta da lateral (F8a): uma por vez, por cima da lousa, aberta pelos 3 botoes no alto da barra vertical.
// Qual esta aberta fica neste PC (localStorage); a preferencia antiga `lousa.lateralRecolhida` continua valendo
// (recolhida = fechada) e e gravada junto, para nada que a le quebrar. A barra (que mora dentro da lousa) e a
// Lateral nao se conhecem: as duas falam com este modulo, no mesmo padrao de ouvintes do foco.ts.
import { armazemPadrao, type Guardar } from '../preferencia'
import { gravarRecolhida, lerRecolhida } from './recolher'

export type Gaveta = 'quadros' | 'historico' | 'arquivos'

/** Na ordem em que os botoes aparecem na barra (foto inicio.png). */
export const GAVETAS: readonly Gaveta[] = ['quadros', 'historico', 'arquivos']

/** Sem escolha gravada a lateral abre como sempre abriu: na arvore de arquivos. */
export const GAVETA_PADRAO: Gaveta = 'arquivos'

const CHAVE = 'lousa.gaveta'
const FECHADA = 'fechada'

export const ehGaveta = (v: unknown): v is Gaveta => GAVETAS.some((g) => g === v)

/** A gaveta gravada; `null` = fechada. Nada gravado: vale a antiga "recolhida" ou, sem ela, a padrao. */
export function lerGaveta(armazem: Guardar | null = armazemPadrao()): Gaveta | null {
  try {
    const v = armazem?.getItem(CHAVE)
    if (v === FECHADA) return null
    if (ehGaveta(v)) return v
  } catch {
    // sem armazenamento: cai na preferencia antiga, que tambem nao quebra
  }
  return lerRecolhida(armazem) ? null : GAVETA_PADRAO
}

export function gravarGaveta(gaveta: Gaveta | null, armazem: Guardar | null = armazemPadrao()): void {
  try {
    armazem?.setItem(CHAVE, gaveta ?? FECHADA)
  } catch {
    // vale so ate fechar o app
  }
  gravarRecolhida(gaveta === null, armazem)
}

/** Clicar na gaveta que ja esta aberta fecha; em outra, troca. */
export const alternarEntre = (atual: Gaveta | null, pedida: Gaveta): Gaveta | null => (atual === pedida ? null : pedida)

export interface Gavetas {
  atual(): Gaveta | null
  /** `null` fecha. Pedido igual ao estado de agora nao avisa ninguem. */
  abrir(gaveta: Gaveta | null): void
  /** O clique do botao da barra: abre, troca ou fecha. */
  alternar(gaveta: Gaveta): void
  /** O Ctrl+K "lateral": fecha a aberta; fechada, reabre a ultima que esteve aberta. */
  recolherOuMostrar(): void
  aoMudar(cb: (gaveta: Gaveta | null) => void): () => void
}

export function criarGavetas(armazem: Guardar | null = armazemPadrao()): Gavetas {
  let atual = lerGaveta(armazem)
  let ultima: Gaveta = atual ?? GAVETA_PADRAO
  const ouvintes = new Set<(gaveta: Gaveta | null) => void>()
  const abrir = (gaveta: Gaveta | null): void => {
    if (gaveta === atual) return
    atual = gaveta
    if (gaveta) ultima = gaveta
    gravarGaveta(gaveta, armazem)
    for (const ouvinte of ouvintes) ouvinte(gaveta)
  }
  return {
    atual: () => atual,
    abrir,
    alternar: (gaveta) => abrir(alternarEntre(atual, gaveta)),
    recolherOuMostrar: () => abrir(atual ? null : ultima),
    aoMudar(cb) {
      ouvintes.add(cb)
      return () => ouvintes.delete(cb)
    },
  }
}

const compartilhadas = criarGavetas()

export const gavetaAtual = compartilhadas.atual
export const abrirGaveta = compartilhadas.abrir
export const alternarGaveta = compartilhadas.alternar
export const recolherOuMostrarGaveta = compartilhadas.recolherOuMostrar
export const aoMudarGaveta = compartilhadas.aoMudar
