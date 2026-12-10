// Escolher a forma antes de desenhar (T43.2): a regra pura e a "ultima forma" da tela. A ultima forma vive so na
// tela (memoria deste app aberto), nunca no documento: o bloco desenhado guarda a forma dele, e so.
import { useSyncExternalStore } from 'react'
import type { TipoForma } from '../../../../shared/blocos'

/** Sem escolha nenhuma ainda, a forma e o retangulo (o de antes da T43.2). */
export const FORMA_PADRAO: TipoForma = 'retangulo'

/** Nome de cada forma na caixa de escolha (dica e leitor de tela). */
export const NOME_FORMA: Record<TipoForma, string> = {
  retangulo: 'Retângulo',
  arredondado: 'Arredondado',
  elipse: 'Elipse',
  losango: 'Losango',
  cilindro: 'Cilindro',
  hexagono: 'Hexágono',
  paralelogramo: 'Paralelogramo',
}

/**
 * A forma com que a ferramenta fica armada: a escolhida agora; sem escolha (ex.: arma de novo), a ultima usada;
 * sem nenhuma das duas, o retangulo.
 */
export const formaArmada = (ultima?: TipoForma | null, escolhida?: TipoForma | null): TipoForma => escolhida ?? ultima ?? FORMA_PADRAO

let ultima: TipoForma | null = null
const ouvintes = new Set<() => void>()

/** A ultima forma escolhida nesta sessao da tela; null enquanto ninguem escolheu. */
export const ultimaForma = (): TipoForma | null => ultima

/** Escolher uma forma arma a ferramenta com ela e a faz virar a ultima (o botao da barra passa a mostra-la). */
export function escolherForma(escolhida: TipoForma): TipoForma {
  const forma = formaArmada(ultima, escolhida)
  ultima = forma
  ouvintes.forEach((f) => f())
  return forma
}

/** So para teste: esquece a ultima forma. */
export function esquecerUltimaForma(): void {
  ultima = null
  ouvintes.forEach((f) => f())
}

const assinar = (f: () => void): (() => void) => {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}

/** A ultima forma, reativa: o botao da barra redesenha quando se escolhe outra. */
export const useUltimaForma = (): TipoForma | null => useSyncExternalStore(assinar, ultimaForma)
