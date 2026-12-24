// Peças dos testes do esquema (Fatia 53).
import type { Bloco, Conector, DocumentoBlocos } from '../../../../shared/blocos'
import { conectorPadrao } from '../../../../shared/blocos/conector'
import type { AcoesBloco } from '../blocos/nosDeBlocos'

type Extra = Record<string, unknown>
const base = (id: string, x: number, y: number, largura: number, altura: number) => ({ id, caixa: { x, y, largura, altura }, z: 1, rev: 0, origem: { de: 'usuario' as const } })
export const forma = (id: string, x: number, y: number, extra: Extra = {}): Bloco => ({ ...base(id, x, y, 180, 80), tipo: 'forma', forma: 'arredondado', texto: id, cor: 'azul', borda: 'azul', ...extra }) as Bloco
export const frame = (id: string, x: number, y: number, largura: number, altura: number, extra: Extra = {}): Bloco => ({ ...base(id, x, y, largura, altura), tipo: 'frame', titulo: id, cor: 'cinza', ...extra }) as Bloco
export const seta = (id: string, de: string, para: string, extra: Partial<Conector> = {}): Conector => ({ ...conectorPadrao(id, { tipo: 'bloco', id: de }, { tipo: 'bloco', id: para }), ...extra })
export const documento = (blocos: Bloco[], conectores: Conector[] = []): DocumentoBlocos => ({ versao: 1, blocos, conectores }) as DocumentoBlocos

const nada = (): undefined => undefined
export const acoesDeTeste: AcoesBloco = { salvarTexto: nada, clonar: nada, filho: nada, irmao: nada, desistir: nada, negritar: nada, recolher: nada, abrirGrupo: nada }
