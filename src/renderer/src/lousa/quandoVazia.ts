/**
 * Quando a lousa mostra o convite "Por onde começamos?" (F13): só com a lousa limpa, sem nenhum quadro e sem
 * nenhum bloco (texto, forma, frame, nota). O primeiro quadro ou bloco que nascer (inclusive de um template)
 * tira o convite, para os botões dele não ficarem por cima do que o usuário está desenhando.
 */
export function mostrarLousaVazia(quadros: number, blocos: number): boolean {
  return quadros === 0 && blocos === 0
}
