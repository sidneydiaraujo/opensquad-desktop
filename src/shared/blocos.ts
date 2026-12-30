// Blocos do espaco de planejamento (F1, fatia 37): tipos e limites. So tipos e constantes puras,
// sem Node nem Electron: o main valida, a tela desenha. Desenho em docs/discovery/espaco-planejamento/03-arquitetura.md.
import type { Caixa } from './model'

export type { Caixa }

export type Cor = 'amarelo' | 'laranja' | 'vermelho' | 'rosa' | 'roxo' | 'azul' | 'verde' | 'cinza' | 'branco' | 'giz'
export type TipoForma =
  | 'retangulo' | 'arredondado' | 'elipse' | 'losango' | 'cilindro' | 'hexagono' | 'paralelogramo'
  // Fatia 52
  | 'triangulo' | 'pentagono' | 'trapezio' | 'estrela' | 'cruz' | 'seta' | 'nuvem' | 'documento' | 'balao'
export type Lado = 'cima' | 'baixo' | 'esquerda' | 'direita'
export type TamanhoTexto = 'p' | 'm' | 'g' | 'titulo'
/** Onde o texto fica na caixa do bloco: a grade 3x3 da barra da selecao (T43.1). */
export interface Alinhamento {
  h: 'esquerda' | 'centro' | 'direita'
  v: 'cima' | 'meio' | 'baixo'
}
export const ALINHAR_H: readonly Alinhamento['h'][] = ['esquerda', 'centro', 'direita']
export const ALINHAR_V: readonly Alinhamento['v'][] = ['cima', 'meio', 'baixo']
/** Papel da fonte, nao o nome: trocar a fonte escolhida nao exige migrar dados. */
export type Fonte = 'arial' | 'leitura' | 'serifa' | 'titulo' | 'mono' | 'manuscrita' | 'condensada' | 'arredondada'

export const FONTES: readonly Fonte[] = ['arial', 'leitura', 'serifa', 'titulo', 'mono', 'manuscrita', 'condensada', 'arredondada']
/** A ordem da fileira de cores da barra. */
export const CORES: readonly Cor[] = ['amarelo', 'laranja', 'vermelho', 'rosa', 'roxo', 'azul', 'verde', 'cinza', 'branco', 'giz']
export const FORMAS: readonly TipoForma[] = [
  'retangulo', 'arredondado', 'elipse', 'losango', 'cilindro', 'hexagono', 'paralelogramo', 'trapezio',
  'triangulo', 'pentagono', 'estrela', 'cruz', 'seta', 'documento', 'balao', 'nuvem',
]

export type OrigemBloco =
  | { de: 'usuario' }
  | { de: 'agente'; quadroId: string; lote: string }
  | { de: 'template'; templateId: string }

/** Situacao marcada pelo usuario (Fatia 53): aparece como ficha no bloco e vai como texto para o agente. */
export type Etiqueta = 'feito' | 'fazendo' | 'duvida' | 'urgente'
export const ETIQUETAS: readonly Etiqueta[] = ['feito', 'fazendo', 'duvida', 'urgente']
export const NOME_ETIQUETA: Record<Etiqueta, string> = { feito: 'Feito', fazendo: 'Fazendo', duvida: 'Dúvida', urgente: 'Urgente' }

interface BlocoBase {
  id: string // 'b_' + aleatorio
  caixa: Caixa
  z: number // camada entre blocos (os quadros ficam sempre acima)
  rev: number // sobe a cada mudanca de conteudo (texto, cor, forma); nao sobe ao mover
  origem: OrigemBloco
  // Fatia 53, todos ausentes por padrao. `grupo`, `travado` e `recolhido` sao arrumacao: nao sobem o `rev`
  /** Blocos com o mesmo grupo se escolhem e se movem juntos. */
  grupo?: string
  /** Nao move, nao apaga e fica fora do laco. */
  travado?: boolean
}

/** So o que tem texto proprio (frame nao): ramo guardado e etiquetas. */
interface DoEsquema {
  /** O que vem depois deste bloco pelas setas esta guardado (blocos/ramos.ts). O agente le tudo do mesmo jeito. */
  recolhido?: boolean
  // Fatia 55, so valem com `recolhido`:
  /** Guarda so o que esta a frente; ausente = tudo que as setas alcancam, ate o que volta para tras. */
  soFrente?: boolean
  /** Quantos passos do ramo ja foram soltos de novo, um por clique. */
  soltos?: number
  etiquetas?: Etiqueta[]
}

// `fonte` ausente = padrao do tipo (FONTE_PADRAO): o blocos.json da F1 continua valido sem migracao
// `alinhar` ausente = o jeito de cada tipo (ALINHAR_PADRAO): idem, sem migracao
// `escala` ausente = 1: multiplica a letra padrao do tipo (blocos/letra.ts); na caixa de texto o canto tambem a muda
// `negrito` ausente = so o texto "titulo"; `vazada` = forma sem fundo, so o contorno; `caber` = a letra encolhe ate o texto caber
type Letra = DoEsquema & { fonte?: Fonte; escala?: number; negrito?: boolean; alinhar?: Alinhamento }
/** Fatia 55: a linha em volta da forma e do frame; ausente = CONTORNO_PADRAO (blocos/contorno.ts). */
interface Contorno {
  bordaTraco?: Traco
  bordaEspessura?: Espessura
}
export type BlocoSticky = BlocoBase & Letra & { tipo: 'sticky'; texto: string; cor: Cor; caber?: boolean }
export type BlocoForma = BlocoBase & Letra & Contorno & { tipo: 'forma'; forma: TipoForma; texto: string; cor: Cor; borda: Cor; vazada?: boolean; caber?: boolean }
export type BlocoTexto = BlocoBase & Letra & { tipo: 'texto'; texto: string; tamanho: TamanhoTexto }
/** No frame, `alinhar` posiciona o titulo: h ao longo da borda de cima; v: cima = fora, acima da borda; meio = em cima da borda; baixo = fora, abaixo da caixa. */
export type BlocoFrame = BlocoBase & Contorno & { tipo: 'frame'; titulo: string; cor: Cor; escala?: number; alinhar?: Alinhamento }
export type Bloco = BlocoSticky | BlocoForma | BlocoTexto | BlocoFrame
export type TipoBloco = Bloco['tipo']

/** Tamanho de um bloco novo de cada tipo: o da tela (barra, tecla) e o do agente (criar_blocos) sao o mesmo. */
export const TAMANHO_NOVO: Record<TipoBloco, { largura: number; altura: number }> = {
  sticky: { largura: 200, altura: 200 },
  forma: { largura: 220, altura: 140 },
  texto: { largura: 280, altura: 60 },
  frame: { largura: 800, altura: 500 },
}

/** Fonte de quem nao tem `fonte` gravada. Frame nao tem fonte. */
export const FONTE_PADRAO: Record<'sticky' | 'forma' | 'texto', Fonte> = { sticky: 'manuscrita', forma: 'leitura', texto: 'leitura' }

/** O titulo que o usuario escreveu. "Frame" era o nome que todo frame ganhava sozinho ate a Fatia 55: vale como sem titulo. */
export const tituloDoFrame = (b: Pick<BlocoFrame, 'titulo'>): string => (b.titulo.trim() === 'Frame' ? '' : b.titulo.trim() && b.titulo)

/** Onde o texto fica em quem nao tem `alinhar` gravado: o que cada tipo fazia antes do campo existir. */
export const ALINHAR_PADRAO: Record<TipoBloco, Alinhamento> = {
  sticky: { h: 'esquerda', v: 'cima' },
  texto: { h: 'esquerda', v: 'cima' },
  forma: { h: 'centro', v: 'meio' },
  frame: { h: 'esquerda', v: 'cima' },
}

/** A fonte que o bloco usa de fato (a gravada ou a padrao do tipo); null para frame. */
export function fonteDoBloco(b: Bloco): Fonte | null {
  return b.tipo === 'frame' ? null : (b.fonte ?? FONTE_PADRAO[b.tipo])
}

/**
 * Ponta presa a um bloco ou terminal. Sem `lado`, o app escolhe o lado sozinho e ele acompanha os blocos; com `lado`,
 * fica onde o usuario prendeu, em `em` (0 a 1 ao longo do lado, do canto de cima ou da esquerda; ausente = meio).
 */
export type PontaPresa = { tipo: 'bloco' | 'quadro'; id: string; lado?: Lado; em?: number }
/** Ponta solta no vazio da lousa (Fatia 49): so desenho, nao liga nada para o agente. */
export type PontaLivre = { tipo: 'livre'; x: number; y: number }
export type Ponta = PontaPresa | PontaLivre

/**
 * Por onde a linha passa quando o usuario a puxou (Fatia 49), em relacao as duas pontas: `ao` = quanto do caminho
 * (0 a 1), `fora` = px para o lado. Relativa, a dobra acompanha quando um bloco muda de lugar.
 */
export interface Dobra {
  ao: number
  fora: number
}

export type Espessura = 'fina' | 'media' | 'grossa'
export type Traco = 'cheio' | 'tracejado' | 'pontilhado'
export type LetraRotulo = 'p' | 'm' | 'g'
export const ESPESSURAS: readonly Espessura[] = ['fina', 'media', 'grossa']

/** O desenho de uma ponta da seta (Fatia 53). Se ela existe ou nao, quem diz e `setas`. */
export type DesenhoPonta = 'seta' | 'aberta' | 'bola' | 'losango' | 'traco'
export const DESENHOS_PONTA: readonly DesenhoPonta[] = ['seta', 'aberta', 'bola', 'losango', 'traco']

export interface Conector {
  id: string
  de: Ponta
  para: Ponta
  rotulo?: string // ate 200
  cor: Cor
  estilo: 'reto' | 'curvo' | 'cotovelo'
  traco: Traco
  setas: 'fim' | 'inicio' | 'ambas' | 'nenhuma'
  dobra?: Dobra
  /** Ausente = media (a linha de antes da Fatia 49). */
  espessura?: Espessura
  /** Tamanho da letra do rotulo; ausente = p. */
  letra?: LetraRotulo
  /** Desenho da ponta do comeco e do fim; ausente = seta. */
  pontaDe?: DesenhoPonta
  pontaPara?: DesenhoPonta
  /** Os lados vieram do "Organizar": mexer num dos blocos com o mouse solta a seta de novo. */
  auto?: boolean
  origem: OrigemBloco
}

export interface DocumentoBlocos {
  versao: 1
  blocos: Bloco[]
  conectores: Conector[]
  notasMigradas?: true
}

export const LIMITES_BLOCOS = {
  blocos: 2000,
  conectores: 3000,
  opsPorChamada: 200,
  bytesDocumento: 8 * 1024 * 1024,
  coordenada: 1_000_000,
  ladoMinimo: 8,
  letras: { sticky: 1000, forma: 2000, texto: 20000, frame: 120, rotulo: 200 },
  /** Quanto a letra encolhe ou cresce sobre a padrao do tipo. */
  escala: { min: 0.5, max: 12 },
} as const

const LETRAS_ID = 'abcdefghijklmnopqrstuvwxyz'

/** 'b_' + 10 letras sorteadas por crypto.getRandomValues (global no Node 20+ e na tela). */
export function novoIdBloco(): string {
  const bytes = new Uint8Array(10)
  globalThis.crypto.getRandomValues(bytes)
  let id = 'b_'
  for (const byte of bytes) id += LETRAS_ID[byte % LETRAS_ID.length]
  return id
}

export function documentoVazio(): DocumentoBlocos {
  return { versao: 1, blocos: [], conectores: [] }
}
