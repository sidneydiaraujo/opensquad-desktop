// Posicao do texto dentro do bloco (T43.1). Puro: o que cada tipo faz sem o campo, o estilo de cada uma das 9
// posicoes e as setas da mini grade da barra.
import type { CSSProperties } from 'react'
import { ALINHAR_H, ALINHAR_PADRAO, ALINHAR_V, type Alinhamento, type Bloco } from '../../../../shared/blocos'

/** O alinhamento gravado no bloco ou, sem ele, o jeito do tipo (texto e sticky em cima a esquerda, forma no centro). */
export function alinhamentoDe(b: Bloco): Alinhamento {
  return b.alinhar ?? ALINHAR_PADRAO[b.tipo]
}

const TEXTO = { esquerda: 'left', centro: 'center', direita: 'right' } as const
const EIXO = { cima: 'flex-start', meio: 'center', baixo: 'flex-end' } as const

/**
 * Estilo do elemento que segura o texto: coluna em flex (a vertical vira `justify-content`) e `text-align` (a horizontal).
 * `safe`: texto maior que a caixa comeca no topo e rola, em vez de ser cortado em cima.
 */
export function estiloDoAlinhamento(a: Alinhamento): CSSProperties {
  return { display: 'flex', flexDirection: 'column', justifyContent: `safe ${EIXO[a.v]}`, textAlign: TEXTO[a.h] }
}

/** Estilo do texto do bloco: so quando o bloco tem o campo; sem ele, ficam a classe e o jeito de hoje. */
export function estiloDoTexto(b: Bloco): CSSProperties | undefined {
  return b.alinhar ? estiloDoAlinhamento(b.alinhar) : undefined
}

/** Textarea nao alinha na vertical: na edicao vale so a horizontal. */
export function estiloDoCampo(estilo: CSSProperties | undefined): CSSProperties | undefined {
  return estilo?.textAlign ? { textAlign: estilo.textAlign } : undefined
}

/**
 * O titulo do frame fica fora da caixa. h: a esquerda, no centro ou a direita da borda de cima. v: cima = acima da
 * borda (como sempre foi), meio = em cima da borda (com fundo, para a linha nao riscar a letra), baixo = abaixo da caixa.
 */
export function estiloDoTituloFrame(a: Alinhamento): CSSProperties {
  const meio = a.v === 'meio'
  const dx = a.h === 'centro' ? '-50%' : '0'
  return {
    left: a.h === 'esquerda' ? 6 : a.h === 'centro' ? '50%' : 'auto',
    right: a.h === 'direita' ? 6 : 'auto',
    top: a.v === 'cima' ? 'auto' : a.v === 'meio' ? 0 : '100%',
    bottom: a.v === 'cima' ? '100%' : 'auto',
    marginTop: a.v === 'baixo' ? 4 : 0,
    marginBottom: a.v === 'cima' ? 4 : 0,
    transform: `translate(${dx}, ${meio ? '-50%' : '0'})`,
    background: meio ? 'var(--papel)' : undefined,
  }
}

const NOME_H = { esquerda: 'à esquerda', centro: 'no centro', direita: 'à direita' } as const
const NOME_V = { cima: 'Em cima', meio: 'No meio', baixo: 'Embaixo' } as const

/** O nome da posicao (dica do botao e leitor de tela). */
export const rotuloAlinhamento = (a: Alinhamento): string => `${NOME_V[a.v]}, ${NOME_H[a.h]}`

/** As 9 posicoes da grade, linha por linha (de cima para baixo, da esquerda para a direita). */
export const CELULAS: readonly Alinhamento[] = ALINHAR_V.flatMap((v) => ALINHAR_H.map((h) => ({ h, v })))

export const mesmoAlinhamento = (a: Alinhamento, b: Alinhamento): boolean => a.h === b.h && a.v === b.v

/** Alinhamentos diferentes de uma selecao, na ordem (um so = a selecao toda esta igual). */
export function alinhamentosDe(blocos: readonly Bloco[]): Alinhamento[] {
  const vistos: Alinhamento[] = []
  for (const b of blocos) {
    const a = alinhamentoDe(b)
    if (!vistos.some((v) => mesmoAlinhamento(v, a))) vistos.push(a)
  }
  return vistos
}

/** Proxima celula da grade 3x3 com as setas (nao da volta; Home e End vao as pontas); null = tecla que nao anda. */
export function andarGrade(atual: number, tecla: string): number | null {
  const linha = Math.floor(atual / 3)
  const coluna = atual % 3
  if (tecla === 'ArrowLeft') return coluna > 0 ? atual - 1 : atual
  if (tecla === 'ArrowRight') return coluna < 2 ? atual + 1 : atual
  if (tecla === 'ArrowUp') return linha > 0 ? atual - 3 : atual
  if (tecla === 'ArrowDown') return linha < 2 ? atual + 3 : atual
  if (tecla === 'Home') return 0
  if (tecla === 'End') return 8
  return null
}
