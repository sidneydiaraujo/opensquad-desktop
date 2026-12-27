// O que o leitor sabe MOSTRAR, alem do texto (D116), e o endereco por onde a tela pede a pagina ou a imagem ao main.
// Puro: a tela monta o endereco, o main (arquivos/previa.ts) confere e entrega.

/** Esquema proprio: cada pasta salva e uma origem (`previa://<repoId>/...`), nunca a do app. */
export const ESQUEMA_PREVIA = 'previa'

export type Visao = 'pagina' | 'imagem' | 'json' | 'tabela' | 'markdown' | 'codigo'

const VISAO_DA_EXTENSAO: Record<string, Visao> = {
  html: 'pagina', htm: 'pagina',
  png: 'imagem', jpg: 'imagem', jpeg: 'imagem', gif: 'imagem', webp: 'imagem', avif: 'imagem', bmp: 'imagem', ico: 'imagem', svg: 'imagem',
  json: 'json', jsonc: 'json', webmanifest: 'json',
  csv: 'tabela', tsv: 'tabela',
  md: 'markdown', markdown: 'markdown', mdx: 'markdown',
}

export function visaoDe(relativo: string): Visao {
  const nome = relativo.slice(relativo.lastIndexOf('/') + 1).toLowerCase()
  return VISAO_DA_EXTENSAO[nome.slice(nome.lastIndexOf('.') + 1)] ?? 'codigo'
}

/** `versao` muda quando o arquivo muda no disco: e o que faz a imagem ou a pagina recarregar. */
export function enderecoDaPrevia(repoId: string, relativo: string, versao = 0): string {
  const caminho = relativo.split('/').map(encodeURIComponent).join('/')
  return `${ESQUEMA_PREVIA}://${repoId}/${caminho}${versao > 0 ? `?v=${versao}` : ''}`
}
