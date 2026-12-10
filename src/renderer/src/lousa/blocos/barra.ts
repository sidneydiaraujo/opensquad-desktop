// Barra da selecao (T38.5): o que ela mostra para os blocos selecionados. Puro; a tela e o BarraSelecao.
import {
  CORES,
  fonteDoBloco,
  type Alinhamento,
  type Bloco,
  type Cor,
  type Fonte,
  type TamanhoTexto,
  type TipoForma,
} from '../../../../shared/blocos'
import { alinhamentosDe } from './alinhar'

/** Cada controle traz os valores diferentes da selecao, na ordem em que aparecem; null = o controle nao aparece. */
export interface ResumoBarra {
  cores: Cor[] | null
  bordas: Cor[] | null
  formas: TipoForma[] | null
  fontes: Fonte[] | null
  tamanhos: TamanhoTexto[] | null
  /** Onde o texto fica (todo bloco tem): um so = a selecao toda igual; o botao marca a celula so nesse caso. */
  alinhamentos: Alinhamento[] | null
}

function distintos<T>(valores: T[]): T[] | null {
  return valores.length > 0 ? [...new Set(valores)] : null
}

/** Cor: quem tem cor (texto nao tem). Borda: as formas. Forma e tamanho: so se todos sao do tipo. Fonte: quem tem. */
export function resumoBarra(blocos: Bloco[]): ResumoBarra {
  const cores: Cor[] = []
  const bordas: Cor[] = []
  const formas: TipoForma[] = []
  const fontes: Fonte[] = []
  const tamanhos: TamanhoTexto[] = []
  for (const b of blocos) {
    if (b.tipo !== 'texto') cores.push(b.cor)
    if (b.tipo === 'forma') {
      bordas.push(b.borda)
      formas.push(b.forma)
    }
    if (b.tipo === 'texto') tamanhos.push(b.tamanho)
    const f = fonteDoBloco(b)
    if (f) fontes.push(f)
  }
  const todos = (tipo: Bloco['tipo']): boolean => blocos.length > 0 && blocos.every((b) => b.tipo === tipo)
  return {
    cores: distintos(cores),
    bordas: distintos(bordas),
    formas: todos('forma') ? distintos(formas) : null,
    fontes: distintos(fontes),
    tamanhos: todos('texto') ? distintos(tamanhos) : null,
    alinhamentos: blocos.length > 0 ? alinhamentosDe(blocos) : null,
  }
}

/** O nome que a barra mostra para cada papel de fonte (escrito na propria fonte). */
export const NOME_FONTE: Record<Fonte, string> = {
  leitura: 'Leitura',
  serifa: 'Serifa',
  titulo: 'Título',
  mono: 'Mono',
  manuscrita: 'Manuscrita',
  condensada: 'Condensada',
  arredondada: 'Arredondada',
  arial: 'Arial',
}

/** Ordem do menu de fontes (a do desenho da barra). */
export const ORDEM_FONTES: readonly Fonte[] = ['leitura', 'serifa', 'titulo', 'mono', 'manuscrita', 'condensada', 'arredondada', 'arial']

export const NOME_COR: Record<Cor, string> = {
  amarelo: 'Amarelo',
  laranja: 'Laranja',
  vermelho: 'Vermelho',
  rosa: 'Rosa',
  roxo: 'Roxo',
  azul: 'Azul',
  verde: 'Verde',
  cinza: 'Cinza',
  branco: 'Branco',
  giz: 'Giz',
}

export const NOME_FORMA: Record<TipoForma, string> = {
  retangulo: 'Retângulo',
  arredondado: 'Arredondado',
  elipse: 'Elipse',
  losango: 'Losango',
  cilindro: 'Cilindro',
  hexagono: 'Hexágono',
  paralelogramo: 'Paralelogramo',
}

export const NOME_TAMANHO: Record<TamanhoTexto, string> = { p: 'P', m: 'M', g: 'G', titulo: 'Título' }
export const TAMANHOS: readonly TamanhoTexto[] = ['p', 'm', 'g', 'titulo']

/** Tecla 1..9 e 0 com a fileira de cores aberta -> a cor (1 = primeira, 0 = decima). */
export function corDaTecla(tecla: string): Cor | null {
  if (!/^[0-9]$/.test(tecla)) return null
  return CORES[tecla === '0' ? 9 : Number(tecla) - 1] ?? null
}

/** Numero que aparece no canto da bolinha de cada cor (1..9, 0). */
export const numeroDaCor = (i: number): string => String((i + 1) % 10)

/** Proximo indice do menu com as setas (da volta). */
export function andarMenu(atual: number, total: number, tecla: string): number | null {
  if (total === 0) return null
  if (tecla === 'ArrowRight' || tecla === 'ArrowDown') return (atual + 1) % total
  if (tecla === 'ArrowLeft' || tecla === 'ArrowUp') return (atual - 1 + total) % total
  if (tecla === 'Home') return 0
  if (tecla === 'End') return total - 1
  return null
}

/** O que a barra precisa da lousa: os blocos selecionados (na ordem do documento) e se algum no selecionado esta sendo arrastado. */
export function propsDaBarra(
  nos: ReadonlyArray<{ id: string; type?: string; selected?: boolean; dragging?: boolean }>,
  blocos: Bloco[],
): { blocos: Bloco[]; arrastando: boolean } {
  const ids = new Set(nos.filter((n) => n.type === 'bloco' && n.selected).map((n) => n.id))
  return {
    blocos: ids.size > 0 ? blocos.filter((b) => ids.has(b.id)) : [],
    arrastando: nos.some((n) => n.selected && n.dragging),
  }
}
