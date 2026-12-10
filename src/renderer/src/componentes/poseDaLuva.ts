// Quando a luvinha abre e quando fecha (F17), e o que a abertura do app diz. Regras puras; quem desenha e o
// Luvinha.tsx. Fechada: ha quadro e todos dormem. Aberta e girando: nem todos dormem, inclusive com a lousa sem quadro (o app esta acordado; pedido do Sidney, 10/12).
import type { Quadro } from '../../../shared/model'

export interface PoseDaLuva {
  forma: 'aberta' | 'fechada'
  gira: boolean
}

/** `dormindo` ja vem resolvido (o salvo do quadro, ou o que o main avisou depois): ver LuvinhaDoApp. */
export function poseDaLuva(quadros: readonly { dormindo: boolean }[]): PoseDaLuva {
  if (quadros.length > 0 && quadros.every((q) => q.dormindo)) return { forma: 'fechada', gira: false }
  return { forma: 'aberta', gira: true }
}

/**
 * O que o main avisou (aoDormir) ou o Sidney fez (Acordar) vale mais que o salvo no quadro, que so muda quando a
 * lousa recarrega. `vivo` guarda o ultimo aviso por quadro.
 */
export function quadrosComSono(
  quadros: readonly Pick<Quadro, 'id' | 'dormindo'>[],
  vivo: ReadonlyMap<string, boolean>,
): { dormindo: boolean }[] {
  return quadros.map((q) => ({ dormindo: vivo.get(q.id) ?? !!q.dormindo }))
}

/** A segunda linha da abertura: so diz o que e verdade. `null` = a lousa ainda nao respondeu. */
export function fraseDaAbertura(quadros: number | null): string {
  if (quadros === null) return 'Procurando seus quadros salvos'
  if (quadros === 0) return 'Lousa em branco, pronta para o primeiro quadro'
  if (quadros === 1) return 'Voltando 1 quadro onde parou'
  return `Voltando ${quadros} quadros onde pararam`
}

/** O Acordar (lousa/Dormindo.tsx) avisa a luvinha do topo, que so ouve o "dormiu" do main. */
const EVENTO_ACORDOU = 'lousa:acordou'

export function avisarQueAcordou(quadroId: string): void {
  window.dispatchEvent(new CustomEvent<string>(EVENTO_ACORDOU, { detail: quadroId }))
}

export function aoAcordarAlguem(fn: (quadroId: string) => void): () => void {
  const ouvir = (e: Event): void => fn((e as CustomEvent<string>).detail)
  window.addEventListener(EVENTO_ACORDOU, ouvir)
  return () => window.removeEventListener(EVENTO_ACORDOU, ouvir)
}
