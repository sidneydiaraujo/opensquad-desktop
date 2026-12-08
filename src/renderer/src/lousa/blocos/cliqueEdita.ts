import { useEffect, useRef } from 'react'

export interface Ponto {
  x: number
  y: number
}

/** Quanto o mouse pode andar entre apertar e soltar e ainda contar como clique (acima disso foi arrasto). */
export const FOLGA_CLIQUE = 4

/**
 * 0.4.20: clique simples no texto de um bloco que JA estava selecionado entra na edicao (como Miro e FigJam).
 * O primeiro clique so seleciona e o arrasto nunca edita: assim mover o bloco nao abre o campo sem querer.
 */
export function cliqueEntraNaEdicao(selecionadoAoApertar: boolean, apertou: Ponto | null, soltou: Ponto): boolean {
  if (!selecionadoAoApertar || !apertou) return false
  return Math.hypot(soltou.x - apertou.x, soltou.y - apertou.y) <= FOLGA_CLIQUE
}

/** Liga a regra acima a um elemento: guarda se o bloco estava selecionado no instante do apertar. */
export function useCliqueEdita(
  selecionado: boolean,
  entrar: () => void,
): { onPointerDown(e: React.PointerEvent): void; onClick(e: React.MouseEvent): void } {
  const apertou = useRef<{ p: Ponto; selecionado: boolean } | null>(null)
  return {
    onPointerDown: (e) => {
      apertou.current = e.button === 0 ? { p: { x: e.clientX, y: e.clientY }, selecionado } : null
    },
    onClick: (e) => {
      const a = apertou.current
      apertou.current = null
      if (cliqueEntraNaEdicao(!!a?.selecionado, a?.p ?? null, { x: e.clientX, y: e.clientY })) entrar()
    },
  }
}

/** Estado do no que importa para a edicao. */
export interface EstadoNo {
  selecionado: boolean
  arrastando: boolean
}

/**
 * Editando, o que fazer quando o no muda: perdeu a selecao (clique no vazio ou em outro) fecha e guarda;
 * acabou de ser arrastado pela moldura devolve o foco ao campo, para seguir escrevendo.
 */
export function reacaoDaEdicao(antes: EstadoNo, agora: EstadoNo, editando: boolean): 'parar' | 'focar' | null {
  if (!editando) return null
  if (antes.selecionado && !agora.selecionado) return 'parar'
  if (antes.arrastando && !agora.arrastando) return 'focar'
  return null
}

/** Liga reacaoDaEdicao ao campo. So reage a mudanca: bloco que nasce escrevendo sem selecao continua escrevendo. */
export function useEdicaoSegueONo(agora: EstadoNo, editando: boolean, parar: () => void, campo: () => HTMLElement | null): void {
  const antes = useRef(agora)
  useEffect(() => {
    const reacao = reacaoDaEdicao(antes.current, agora, editando)
    antes.current = agora
    if (reacao === 'parar') parar()
    if (reacao === 'focar') campo()?.focus()
    // parar e campo mudam a cada render; so a mudanca do no importa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agora.selecionado, agora.arrastando, editando])
}
