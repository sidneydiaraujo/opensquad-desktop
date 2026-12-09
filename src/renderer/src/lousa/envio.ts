// Mesma mensagem para varios quadros (T13.1, D21). Como o texto vira teclas: shared/digitar.ts (R4.22).

/** "Enviar para 3 quadros" / "Enviado para 1 quadro". */
export function quadrosPorExtenso(n: number): string {
  return n === 1 ? '1 quadro' : `${n} quadros`
}

/** Rotulo da barra de varios selecionados (F6a, foto varios.png): "2 quadros selecionados". */
export function rotuloDaSelecao(n: number): string {
  return n === 1 ? '1 quadro selecionado' : `${n} quadros selecionados`
}

/** Dica do campo da barra: "Escrever para os 2". */
export function escreverParaOs(n: number): string {
  return n === 1 ? 'Escrever para o quadro' : `Escrever para os ${n}`
}
