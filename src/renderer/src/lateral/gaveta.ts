// Gaveta da lateral (F8a): uma por vez, por cima da lousa, aberta pelos 3 botoes no alto da barra vertical.
// Qual esta aberta fica neste PC (preferencias da tela); a preferencia antiga `lousa.lateralRecolhida` continua valendo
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
const CHAVE_FIXA = 'lousa.gavetaFixa'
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

/** A gaveta esta fixa (alfinete)? Vale para a lateral toda, por PC. Sem nada gravado: solta. */
export function lerFixa(armazem: Guardar | null = armazemPadrao()): boolean {
  try {
    return armazem?.getItem(CHAVE_FIXA) === 'sim'
  } catch {
    return false
  }
}

export function gravarFixa(fixa: boolean, armazem: Guardar | null = armazemPadrao()): void {
  try {
    armazem?.setItem(CHAVE_FIXA, fixa ? 'sim' : 'nao')
  } catch {
    // vale so ate fechar o app
  }
}

/** O que abre ao iniciar o app: com a fixa ligada, a gravada; solta, nenhuma (o app sempre abre com ela fechada). */
export const gavetaAoIniciar = (fixa: boolean, gravada: Gaveta | null): Gaveta | null => (fixa ? gravada : null)

/** Um clique numa area vazia da lousa: fecha a gaveta solta; a fixa fica onde esta. */
export const gavetaAposCliqueNaLousa = (fixa: boolean, atual: Gaveta | null): Gaveta | null => (fixa ? atual : null)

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
  fixa(): boolean
  /** O alfinete: fixa ou solta a lateral (vale para qualquer gaveta). Pedido igual ao estado de agora nao avisa. */
  fixar(fixa: boolean): void
  aoMudarFixa(cb: (fixa: boolean) => void): () => void
  /** Clique numa area vazia da lousa: fecha a gaveta se ela estiver solta. */
  cliqueNaLousa(): void
}

export function criarGavetas(armazem: Guardar | null = armazemPadrao()): Gavetas {
  let fixa = lerFixa(armazem)
  const gravada = lerGaveta(armazem)
  let atual = gavetaAoIniciar(fixa, gravada)
  let ultima: Gaveta = gravada ?? GAVETA_PADRAO
  const ouvintes = new Set<(gaveta: Gaveta | null) => void>()
  const ouvintesFixa = new Set<(fixa: boolean) => void>()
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
    fixa: () => fixa,
    fixar(nova) {
      if (nova === fixa) return
      fixa = nova
      gravarFixa(nova, armazem)
      for (const ouvinte of ouvintesFixa) ouvinte(nova)
    },
    aoMudarFixa(cb) {
      ouvintesFixa.add(cb)
      return () => ouvintesFixa.delete(cb)
    },
    cliqueNaLousa: () => abrir(gavetaAposCliqueNaLousa(fixa, atual)),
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
export const gavetaFixa = compartilhadas.fixa
export const fixarGaveta = compartilhadas.fixar
export const aoMudarGavetaFixa = compartilhadas.aoMudarFixa
export const cliqueNaLousa = compartilhadas.cliqueNaLousa

/**
 * `<html data-gaveta-fixa="sim">` so com a lateral fixa E uma gaveta aberta: e quando a lousa comeca depois dela
 * (estilos/lousa.css). Marcado aqui, ao carregar o modulo, para a primeira pintura da lousa ja sair no lugar certo
 * (senao a vista salva, que ja conta com a gaveta, daria um salto).
 */
export const marcaFixa = (fixa: boolean, gaveta: Gaveta | null): 'sim' | 'nao' => (fixa && gaveta ? 'sim' : 'nao')

if (typeof document !== 'undefined') {
  const marcar = (): void => {
    document.documentElement.dataset.gavetaFixa = marcaFixa(compartilhadas.fixa(), compartilhadas.atual())
  }
  marcar()
  compartilhadas.aoMudar(marcar)
  compartilhadas.aoMudarFixa(marcar)
}
