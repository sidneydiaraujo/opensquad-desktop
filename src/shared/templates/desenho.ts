// Atalhos para escrever os templates (F5, T41.2): cada um devolve um BlocoModelo com a caixa relativa ao canto do
// template. `em` e a chave do frame onde o bloco mora (o teste confere que ele cabe la dentro).
import type { Conector, Cor, TamanhoTexto, TipoForma } from '../blocos'
import type { BlocoModelo, LigacaoModelo } from './tipo'

export interface Onde {
  x: number
  y: number
  l: number
  a: number
  em?: string
}

const base = (chave: string, o: Onde) => ({
  chave,
  caixa: { x: o.x, y: o.y, largura: o.l, altura: o.a },
  ...(o.em ? { frame: o.em } : {}),
})

export const sticky = (chave: string, texto: string, cor: Cor, o: Onde): BlocoModelo => ({
  ...base(chave, o),
  tipo: 'sticky',
  texto,
  cor,
})

export const forma = (chave: string, tipo: TipoForma, texto: string, cor: Cor, o: Onde): BlocoModelo => ({
  ...base(chave, o),
  tipo: 'forma',
  forma: tipo,
  texto,
  cor,
  borda: cor,
})

export const cartao = (chave: string, texto: string, cor: Cor, o: Onde): BlocoModelo =>
  forma(chave, 'arredondado', texto, cor, o)
export const elipse = (chave: string, texto: string, cor: Cor, o: Onde): BlocoModelo => forma(chave, 'elipse', texto, cor, o)
export const losango = (chave: string, texto: string, cor: Cor, o: Onde): BlocoModelo =>
  forma(chave, 'losango', texto, cor, o)

export const texto = (chave: string, conteudo: string, tamanho: TamanhoTexto, o: Onde): BlocoModelo => ({
  ...base(chave, o),
  tipo: 'texto',
  texto: conteudo,
  tamanho,
})

export const frame = (chave: string, titulo: string, cor: Cor, o: Onde): BlocoModelo => ({
  ...base(chave, o),
  tipo: 'frame',
  titulo,
  cor,
})

export const seta = (de: string, para: string, rotulo?: string, estilo?: Conector['estilo']): LigacaoModelo => ({
  de,
  para,
  ...(rotulo ? { rotulo } : {}),
  ...(estilo ? { estilo } : {}),
})
