// Ligar dois lugares com uma seta (Fatia 53): avisa quando ja ha uma igual ou no sentido contrario, e abre o ramo se a
// seta nova esconderia o bloco em que ela chega.
import type { Conector, DocumentoBlocos, Ponta } from '../../../../shared/blocos'
import { conectorPadrao, jaLigados, sentido } from '../../../../shared/blocos/conector'
import { aplicarOps, type CamposConector, type Op } from '../../../../shared/blocos/ops'
import { ocultos } from '../../../../shared/blocos/ramos'
import type { Enviar } from '../blocos/useDesfazer'
import { escolha } from './janelas'
import { opsMostrar } from './procurar'

export interface Repetida {
  seta: Conector
  como: 'igual' | 'contraria'
}

/** A seta que ja liga estes dois lugares, se houver, e se ela aponta para o mesmo lado. */
export function setaRepetida(conectores: readonly Conector[], de: Ponta, para: Ponta): Repetida | null {
  let contraria: Conector | null = null
  for (const seta of conectores) {
    const [ida, volta] = [jaLigados([seta], de, para), jaLigados([seta], para, de)]
    if (!ida && !volta) continue
    const s = sentido(seta)
    if (s === 'ambas' || (ida ? s !== 'inicio' : s === 'inicio')) return { seta, como: 'igual' }
    contraria = seta
  }
  return contraria && { seta: contraria, como: 'contraria' }
}

/** A ponta que falta, com o mesmo desenho da que ja existe. */
export function camposDaDupla(c: Conector): CamposConector {
  return c.setas === 'inicio' ? { setas: 'ambas', pontaPara: c.pontaDe ?? 'seta' } : { setas: 'ambas', pontaDe: c.pontaPara ?? 'seta' }
}

/** Troca o comeco pelo fim, com os desenhos. null = seta sem ponta nenhuma, nada a inverter. */
export function camposInvertidos(c: Conector): CamposConector | null {
  if (c.setas === 'nenhuma') return null
  const setas = c.setas === 'fim' ? 'inicio' : c.setas === 'inicio' ? 'fim' : 'ambas'
  return { setas, pontaDe: c.pontaPara ?? 'seta', pontaPara: c.pontaDe ?? 'seta' }
}

/** A seta e, se ela puser um bloco dentro de um ramo recolhido, o abrir do ramo: ninguem some ao ser ligado. */
export function opsLigar(doc: DocumentoBlocos, conector: Conector): Op[] {
  const ops: Op[] = [{ op: 'ligar', conector }]
  const depois = aplicarOps(doc, ops).doc
  const antes = ocultos(doc)
  const some = [...ocultos(depois)].find((id) => !antes.has(id))
  return some ? [...ops, ...opsMostrar(depois, some)] : ops
}

interface Deps {
  docRef: { current: DocumentoBlocos }
  enviar: Enviar
  escolherSeta(id: string): void
  novoId(): string
}

export type Ligar = (de: Ponta, para: Ponta, opcoes?: { escolher?: boolean }) => void

export function criarLigar({ docRef, enviar, escolherSeta, novoId }: Deps): Ligar {
  const ligar = (de: Ponta, para: Ponta, extra: Partial<Conector>, marcar: boolean): void => {
    const conector = { ...conectorPadrao(novoId(), de, para), ...extra }
    void enviar(opsLigar(docRef.current, conector)).then((r) => r && r.inversas.length > 0 && marcar && escolherSeta(conector.id))
  }
  return (de, para, { escolher: marcar = false } = {}) => {
    const r = setaRepetida(docRef.current.conectores, de, para)
    if (!r) return ligar(de, para, {}, marcar)
    const { seta, como } = r
    escolherSeta(seta.id)
    // a segunda nasce curvada: por cima da primeira, ninguem a veria
    const criar = { nome: 'Criar mesmo assim', fazer: () => ligar(de, para, { dobra: { ao: 0.5, fora: 40 } }, true) }
    if (como === 'igual') return escolha.por({ texto: 'Estes dois já têm uma seta igual.', botoes: [criar] })
    const dupla = { nome: 'Virar seta dupla', fazer: () => void enviar([{ op: 'ajustarConector', id: seta.id, campos: camposDaDupla(seta) }]) }
    escolha.por({ texto: 'Já existe uma seta no sentido contrário.', botoes: [dupla, criar] })
  }
}
