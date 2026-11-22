// Regras do atualizar sozinho (D69), puras: a versao pronta na pasta deste PC, se o Mãozinha esta
// parado e o que fazer agora.
import type { EstadoAgente } from '../../shared/model'

export interface Pronta {
  versao: string
  arquivo: string // 'Maozinha Setup 0.4.17.exe', sempre dentro da pasta de atualizacao
  sha256: string
}

const VERSAO = /^\d+\.\d+\.\d+$/
const ARQUIVO = /^Maozinha Setup (\d+\.\d+\.\d+)\.exe$/
const HASH = /^[0-9a-f]{64}$/

/** Negativo se a < b, zero se iguais, positivo se a > b ('0.4.10' > '0.4.9'). */
export function compararVersoes(a: string, b: string): number {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (d !== 0) return d
  }
  return 0
}

/** O `pronta.json` conferido: versao x.y.z, nome do instalador da mesma versao e hash; senao null. */
export function lerPronta(dado: unknown): Pronta | null {
  if (typeof dado !== 'object' || dado === null) return null
  const { versao, arquivo, sha256 } = dado as Record<string, unknown>
  if (typeof versao !== 'string' || !VERSAO.test(versao)) return null
  if (typeof arquivo !== 'string' || ARQUIVO.exec(arquivo)?.[1] !== versao) return null
  if (typeof sha256 !== 'string' || !HASH.test(sha256.toLowerCase())) return null
  return { versao, arquivo, sha256: sha256.toLowerCase() }
}

export const PARADO_MS = 10 * 60_000

/** Agente trabalhando ou esperando voce segura a atualizacao; terminal comum com programa tambem. */
export function estaParado(p: { semMexerMs: number; estadosDosAgentes: (EstadoAgente | null)[]; terminaisComPrograma: number }): boolean {
  if (p.semMexerMs < PARADO_MS) return false
  if (p.terminaisComPrograma > 0) return false
  return !p.estadosDosAgentes.some((e) => e === 'trabalhando' || e === 'esperando')
}

export const ESPERA_NOVA_TENTATIVA_MS = 6 * 60 * 60_000

export interface Tentativa {
  versao: string
  quando: number
}

export type Acao = 'nada' | 'limpar' | 'avisar' | 'instalar'

/**
 * nada: nenhuma pronta. limpar: a pronta nao e mais nova (ja instalada). avisar: mostra na barra e
 * espera parar (ou a tentativa da mesma versao foi ha menos de 6 h). instalar: parado e na hora.
 */
export function oQueFazer(p: { pronta: Pronta | null; versaoAtual: string; parado: boolean; tentativa: Tentativa | null; agora: number }): Acao {
  if (!p.pronta) return 'nada'
  if (compararVersoes(p.pronta.versao, p.versaoAtual) <= 0) return 'limpar'
  const recente = p.tentativa?.versao === p.pronta.versao && p.agora - p.tentativa.quando < ESPERA_NOVA_TENTATIVA_MS
  if (recente || !p.parado) return 'avisar'
  return 'instalar'
}

/** NSIS do electron-builder: em silencio e abrindo o app no fim. */
export const ARGUMENTOS_DO_INSTALADOR = ['/S', '--force-run'] as const
