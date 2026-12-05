// Blocos do espaco de planejamento (F1, fatia 37): tipos e limites. So tipos e constantes puras,
// sem Node nem Electron: o main valida, a tela desenha. Desenho em docs/discovery/espaco-planejamento/03-arquitetura.md.
import type { Caixa } from './model'

export type { Caixa }

export type Cor = 'amarelo' | 'laranja' | 'vermelho' | 'rosa' | 'roxo' | 'azul' | 'verde' | 'cinza' | 'branco' | 'giz'
export type TipoForma = 'retangulo' | 'arredondado' | 'elipse' | 'losango' | 'cilindro' | 'hexagono' | 'paralelogramo'
export type Lado = 'cima' | 'baixo' | 'esquerda' | 'direita'
export type TamanhoTexto = 'p' | 'm' | 'g' | 'titulo'

export type OrigemBloco =
  | { de: 'usuario' }
  | { de: 'agente'; quadroId: string; lote: string }
  | { de: 'template'; templateId: string }

interface BlocoBase {
  id: string // 'b_' + aleatorio
  caixa: Caixa
  z: number // camada entre blocos (os quadros ficam sempre acima)
  rev: number // sobe a cada mudanca de conteudo (texto, cor, forma); nao sobe ao mover
  origem: OrigemBloco
}

export type BlocoSticky = BlocoBase & { tipo: 'sticky'; texto: string; cor: Cor }
export type BlocoForma = BlocoBase & { tipo: 'forma'; forma: TipoForma; texto: string; cor: Cor; borda: Cor }
export type BlocoTexto = BlocoBase & { tipo: 'texto'; texto: string; tamanho: TamanhoTexto }
export type BlocoFrame = BlocoBase & { tipo: 'frame'; titulo: string; cor: Cor }
export type Bloco = BlocoSticky | BlocoForma | BlocoTexto | BlocoFrame
export type TipoBloco = Bloco['tipo']

export type Ponta = { tipo: 'bloco'; id: string; lado?: Lado } | { tipo: 'quadro'; id: string; lado?: Lado }

export interface Conector {
  id: string
  de: Ponta
  para: Ponta
  rotulo?: string // ate 200
  cor: Cor
  estilo: 'reto' | 'curvo' | 'cotovelo'
  traco: 'cheio' | 'tracejado'
  setas: 'fim' | 'inicio' | 'ambas' | 'nenhuma'
  origem: OrigemBloco
}

export interface DocumentoBlocos {
  versao: 1
  blocos: Bloco[]
  conectores: Conector[]
  notasMigradas?: true
}

export const LIMITES_BLOCOS = {
  blocos: 2000,
  conectores: 3000,
  opsPorChamada: 200,
  bytesDocumento: 8 * 1024 * 1024,
  coordenada: 1_000_000,
  ladoMinimo: 8,
  letras: { sticky: 1000, forma: 2000, texto: 20000, frame: 120, rotulo: 200 },
} as const

const LETRAS_ID = 'abcdefghijklmnopqrstuvwxyz'

/** 'b_' + 10 letras sorteadas por crypto.getRandomValues (global no Node 20+ e na tela). */
export function novoIdBloco(): string {
  const bytes = new Uint8Array(10)
  globalThis.crypto.getRandomValues(bytes)
  let id = 'b_'
  for (const byte of bytes) id += LETRAS_ID[byte % LETRAS_ID.length]
  return id
}

export function documentoVazio(): DocumentoBlocos {
  return { versao: 1, blocos: [], conectores: [] }
}
