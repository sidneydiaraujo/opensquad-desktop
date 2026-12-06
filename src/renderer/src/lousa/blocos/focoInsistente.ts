/** Algo que aceita foco (um campo de texto). */
export interface AlvoDeFoco {
  focus(): void
}

/**
 * Campo que nasce junto com o no pode nascer escondido (o React Flow ainda nao mediu o no, ou a paleta esta
 * fechando) e entao o `autoFocus` nao pega. Tenta de novo a cada `intervaloMs` ate o campo ter o foco ou
 * acabarem as `tentativas`. Devolve a funcao que cancela (use na limpeza do efeito).
 */
export function insistirNoFoco(
  alvo: () => AlvoDeFoco | null | undefined,
  focado: () => unknown,
  { intervaloMs = 60, tentativas = 25 }: { intervaloMs?: number; tentativas?: number } = {},
): () => void {
  let vezes = 0
  const t = globalThis.setInterval(() => {
    const el = alvo()
    el?.focus()
    if (++vezes > tentativas || (el && focado() === el)) globalThis.clearInterval(t)
  }, intervaloMs)
  return () => globalThis.clearInterval(t)
}
