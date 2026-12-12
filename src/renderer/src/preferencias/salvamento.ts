// O texto do rodape da janela de Ajustes (Fatia 46, T46.3): "Salvando…", "Tudo salvo · 09:41" ou o erro. Puro.

export type FaseDoSalvamento = 'salvo' | 'salvando' | 'erro'

export interface EstadoDoSalvamento {
  fase: FaseDoSalvamento
  /** Quando o disco confirmou pela ultima vez nesta abertura; null = ainda nao salvou nada desde que abriu. */
  salvoEm: Date | null
}

const doisDigitos = (n: number): string => String(n).padStart(2, '0')

export const horaCurta = (d: Date): string => `${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`

export function textoDoSalvamento(e: EstadoDoSalvamento): string {
  if (e.fase === 'salvando') return 'Salvando…'
  if (e.fase === 'erro') return 'Não deu para salvar. Tente o Salvar.'
  return e.salvoEm ? `Tudo salvo · ${horaCurta(e.salvoEm)}` : 'Tudo salvo'
}
