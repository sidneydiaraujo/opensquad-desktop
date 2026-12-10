// Chave "Juntar o time" da secao Agentes e times (F9b): ligada por padrao; desligada, o item "Juntar o time" some
// do menu da linha do time. A escolha fica neste PC (ver preferencia.ts). `lerLigada` devolve falso quando nao ha
// valor gravado, entao o que se grava e o contrario: "desligado". Assim, sem nada gravado, o item aparece.
import { armazemPadrao, gravarLigada, lerLigada, type Guardar } from '../preferencia'

export const CHAVE_JUNTAR_TIME_DESLIGADO = 'config.juntarTimeDesligado'

/** O menu da linha oferece "Juntar o time"? Sim, salvo se o Sidney desligou. */
export function juntarTimeLigado(armazem: Guardar | null = armazemPadrao()): boolean {
  return !lerLigada(CHAVE_JUNTAR_TIME_DESLIGADO, armazem)
}

export function gravarJuntarTime(ligado: boolean, armazem: Guardar | null = armazemPadrao()): void {
  gravarLigada(CHAVE_JUNTAR_TIME_DESLIGADO, !ligado, armazem)
}
