// "Algo mexeu no layout da janela", um observador so para todos os quadros de site (CG-D2b, D91). A pagina do site
// e uma view nativa por cima do HTML: ela precisa saber, a cada quadro, onde o corpo esta e se algo flutuante
// ou aberto passou por cima. Nada aqui depende do ResizeObserver (com a janela escondida da prova ele nao roda):
// vale o MutationObserver, o fim de transicoes e o redimensionar da janela, e cada aviso espera um quadro de
// animacao (com um relogio de reserva para a janela que nao pinta).

type Ouvinte = () => void

const ouvintes = new Set<Ouvinte>()
let observador: MutationObserver | null = null
let cancelarAviso: (() => void) | null = null

/** Roda no proximo quadro de animacao; se a janela nao pinta, o relogio de reserva roda no lugar. Devolve o cancelar. */
export function noProximoQuadro(fn: () => void): () => void {
  let feito = false
  let quadro = 0
  let relogio = 0
  const rodar = (): void => {
    if (feito) return
    feito = true
    cancelAnimationFrame(quadro)
    window.clearTimeout(relogio)
    fn()
  }
  quadro = requestAnimationFrame(rodar)
  relogio = window.setTimeout(rodar, 100)
  return () => {
    feito = true
    cancelAnimationFrame(quadro)
    window.clearTimeout(relogio)
  }
}

/** O terminal escreve o tempo todo no proprio desenho: isso nunca muda o layout. */
function ehDoTerminal(alvo: Node): boolean {
  const el = alvo instanceof Element ? alvo : alvo.parentElement
  return el?.closest('.xterm') != null
}

function agitar(): void {
  if (cancelarAviso) return
  cancelarAviso = noProximoQuadro(() => {
    cancelarAviso = null
    for (const ouvinte of [...ouvintes]) ouvinte()
  })
}

function ligar(): void {
  observador = new MutationObserver((registros) => {
    if (registros.some((r) => !ehDoTerminal(r.target))) agitar()
  })
  observador.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['style', 'class', 'hidden', 'role', 'aria-modal', 'data-sobre-lousa'],
  })
  window.addEventListener('resize', agitar)
  // gaveta, minimapa e menus andam por transicao: o fim dela e quando o lugar final vale
  document.addEventListener('transitionend', agitar, true)
  document.addEventListener('animationend', agitar, true)
}

function desligar(): void {
  observador?.disconnect()
  observador = null
  cancelarAviso?.()
  cancelarAviso = null
  window.removeEventListener('resize', agitar)
  document.removeEventListener('transitionend', agitar, true)
  document.removeEventListener('animationend', agitar, true)
}

/** Avisa a cada mudanca de layout (no maximo uma por quadro de animacao). Devolve a funcao que cancela. */
export function aoMudarLayout(ouvinte: Ouvinte): () => void {
  if (ouvintes.size === 0) ligar()
  ouvintes.add(ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
    if (ouvintes.size === 0) desligar()
  }
}

/** Marca dos elementos que flutuam por cima da lousa (topo, gavetas, minimapa, zoom, barra de envio...). So o atributo. */
export const SELETOR_FLUTUANTE = '[data-sobre-lousa]'

/** Menu, janela ou lista aberta por cima da lousa: a pagina nativa taparia (e comeria o clique dela). */
export const SELETOR_SOBREPOSICAO = '[aria-modal="true"], [role="menu"], [role="dialog"], [role="listbox"]'

const aparece = (el: Element): boolean => el.getClientRects().length > 0

/** Ha alguma sobreposicao aberta e visivel agora? */
export const sobreposicaoAbertaAgora = (): boolean => [...document.querySelectorAll(SELETOR_SOBREPOSICAO)].some(aparece)

/** Os retangulos dos flutuantes que aparecem agora (os recolhidos ou escondidos ficam de fora). */
export function flutuantesAgora(): { x: number; y: number; largura: number; altura: number }[] {
  return [...document.querySelectorAll(SELETOR_FLUTUANTE)].flatMap((el) => {
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0 ? [{ x: r.left, y: r.top, largura: r.width, altura: r.height }] : []
  })
}
