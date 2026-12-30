/*
 * O que a Fatia 53 acrescenta na barra da selecao: trocar o tipo do bloco, organizar (e alinhar), etiquetas, o que so o
 * frame tem (imagem e apresentar) e o "..." com o resto. Cada grupo abre o seu menu embaixo do botao.
 */
import type { JSX, ReactNode } from 'react'
import { ETIQUETAS, FORMAS, NOME_ETIQUETA, type Bloco } from '../../../../shared/blocos'
import type { Direcao } from '../../../../shared/blocos/organizar'
import { Icone } from '../../componentes/Icone'
import type { NomeIcone } from '../../componentes/icones'
import { ARRUMACOES, type Arrumacao } from '../blocos/arrumar'
import { NOME_FORMA } from '../blocos/barra'
import { Acao, Controle, IconeForma, MenuBarra, Separador, type Grupo, type Item } from '../blocos/BarraPecas'
import type { AcoesSelecao } from '../blocos/useSelecaoBlocos'
import { COR_ETIQUETA } from './EnfeitesBloco'
import { janela } from './janelas'
import { useJeito } from './jeito'
import type { AcoesEsquema } from './useEsquema'

export interface PropsGrupo extends Pick<Grupo, 'aberto' | 'abrir' | 'fechar'> {
  blocos: Bloco[]
  esquema: AcoesEsquema
}

/** Uma linha de menu: icone, nome e a tecla (ou o ✓). */
function linha(chave: string, icone: NomeIcone, rotulo: string, escolher: () => void, { tecla, atual = false, antes }: { tecla?: string; atual?: boolean; antes?: ReactNode } = {}): Item {
  const fim = tecla ? <kbd>{tecla}</kbd> : atual ? <span className="marcado"><Icone nome="check" tamanho={14} /></span> : null
  return { chave, rotulo: tecla ? `${rotulo} (${tecla})` : rotulo, atual, classe: 'linha', antes, escolher, conteudo: <><Icone nome={icone} tamanho={16} /><span>{rotulo}</span>{fim}</> }
}

/** Sticky, texto e as formas num menu so: trocar nao perde texto, seta nem lugar. */
export function GrupoTipo({ blocos, esquema, aberto, abrir, fechar }: PropsGrupo): JSX.Element | null {
  const primeiro = blocos.find((b) => b.tipo !== 'frame')
  if (!primeiro || blocos.some((b) => b.tipo === 'frame')) return null
  const todos = (tipo: Bloco['tipo']): boolean => blocos.every((b) => b.tipo === tipo)
  const formas = new Set(blocos.map((b) => (b.tipo === 'forma' ? b.forma : null)))
  const itens: Item[] = [
    { chave: 'sticky', rotulo: 'Sticky', classe: 'meia', atual: todos('sticky'), escolher: () => esquema.virar('sticky'), conteudo: <><Icone nome="nota" tamanho={16} /><span>Sticky</span></> },
    { chave: 'texto', rotulo: 'Texto', classe: 'meia', atual: todos('texto'), escolher: () => esquema.virar('texto'), conteudo: <><Icone nome="texto" tamanho={16} /><span>Texto</span></> },
    ...FORMAS.map((f) => ({ chave: f, rotulo: NOME_FORMA[f], atual: formas.size === 1 && formas.has(f), escolher: () => esquema.virar('forma', f), conteudo: <IconeForma forma={f} tamanho={30} /> })),
  ]
  return (
    <span data-menu="forma">
      <Controle nome="forma" titulo="Trocar o tipo do bloco" aberto={aberto} abrir={abrir} menu={<MenuBarra classe="barra-menu-virar" itens={itens} fechar={fechar} />}>
        {primeiro.tipo === 'forma' ? <IconeForma forma={primeiro.forma} /> : <Icone nome={primeiro.tipo === 'sticky' ? 'nota' : 'texto'} />}
      </Controle>
    </span>
  )
}

const DIRECOES_MENU: ReadonlyArray<{ id: Direcao; nome: string; icone: NomeIcone }> = [
  { id: 'direita', nome: 'Fluxo para a direita', icone: 'organizar' },
  { id: 'baixo', nome: 'Fluxo para baixo', icone: 'org-baixo' },
  { id: 'mapa', nome: 'Mapa mental', icone: 'org-mapa' },
]
const ICONE_ARRUMAR: Record<Arrumacao, NomeIcone> = {
  esquerda: 'arr-esquerda', centro: 'arr-centro', direita: 'arr-direita', cima: 'arr-cima', meio: 'arr-meio', baixo: 'arr-baixo',
  'distribuir-h': 'arr-vao-h', 'distribuir-v': 'arr-vao-v', 'mesma-largura': 'arr-largura', 'mesma-altura': 'arr-altura',
}

export function GrupoOrganizar({ blocos, esquema, arrumar, aberto, abrir, fechar }: PropsGrupo & { arrumar(como: Arrumacao): void }): JSX.Element {
  const { direcao, manter } = useJeito()
  const quantos = blocos.length
  const itens: Item[] = [
    ...DIRECOES_MENU.map((d, i) => linha(d.id, d.icone, d.nome, () => esquema.organizar(d.id), { atual: manter && direcao === d.id, antes: i === 0 ? <p>Organizar o esquema pelas setas</p> : undefined })),
    linha('manter', 'gira', 'Manter organizado', esquema.alternarManter, { atual: manter }),
    ...(quantos < 2 ? [] : ARRUMACOES.map((a, i) => ({
      chave: a.id,
      rotulo: quantos < a.minimo ? `${a.nome} (precisa de ${a.minimo} blocos)` : a.nome,
      atual: false,
      antes: i === 0 ? <p>Alinhar</p> : undefined,
      conteudo: <Icone nome={ICONE_ARRUMAR[a.id]} />,
      escolher: () => arrumar(a.id),
    }))),
  ]
  return (
    <span data-menu="arrumar">
      <Controle nome="arrumar" titulo="Organizar e alinhar" aberto={aberto} abrir={abrir} menu={<MenuBarra classe="barra-menu-organizar" itens={itens} fechar={fechar} />}>
        <Icone nome="organizar" />
      </Controle>
    </span>
  )
}

export function GrupoEtiquetas({ blocos, esquema, aberto, abrir, fechar }: PropsGrupo): JSX.Element | null {
  const comEtiqueta = blocos.flatMap((b) => (b.tipo === 'frame' ? [] : [b.etiquetas ?? []]))
  if (comEtiqueta.length === 0) return null
  const itens = ETIQUETAS.map((e): Item => ({
    chave: e,
    rotulo: NOME_ETIQUETA[e],
    classe: 'linha',
    atual: comEtiqueta.every((l) => l.includes(e)),
    conteudo: <><i style={{ background: `var(--bloco-contorno-${COR_ETIQUETA[e]})` }} /><span>{NOME_ETIQUETA[e]}</span></>,
    escolher: () => esquema.etiquetar(e),
  }))
  return (
    <span data-menu="etiqueta">
      <Controle nome="etiqueta" titulo="Etiquetas" aberto={aberto} abrir={abrir} menu={<MenuBarra classe="barra-menu-etiquetas" itens={itens} fechar={fechar} />}>
        <Icone nome="etiqueta" />
      </Controle>
    </span>
  )
}

/** So com um frame escolhido, sozinho. */
export function AcoesDoFrame({ blocos }: { blocos: Bloco[] }): JSX.Element | null {
  const frame = blocos.length === 1 && blocos[0]?.tipo === 'frame' ? blocos[0] : null
  if (!frame) return null
  return (
    <>
      <Separador />
      <Acao titulo="Copiar ou baixar como imagem" classe="barra-larga" fazer={() => janela.por({ qual: 'imagem', frameId: frame.id })}><Icone nome="imagem" /><span>Imagem</span></Acao>
      <Acao titulo="Apresentar os frames, um por vez" classe="barra-larga" fazer={() => janela.por({ qual: 'apresentar', frameId: frame.id })}><Icone nome="palco" /><span>Apresentar</span></Acao>
    </>
  )
}

/** "...": o que nao cabe na barra. */
export function GrupoMais({ blocos, esquema, acoes, aberto, abrir, fechar }: PropsGrupo & { acoes: Pick<AcoesSelecao, 'frente' | 'tras'> }): JSX.Element {
  const [primeiro] = blocos
  const junto = !!primeiro?.grupo && blocos.every((b) => b.grupo === primeiro.grupo)
  const recolhido = primeiro && primeiro.tipo !== 'frame' && primeiro.recolhido
  const doRamo: Item[] = recolhido
    ? [linha('mostrar-ramo', 'recolher', 'Mostrar o ramo inteiro', () => esquema.recolher(primeiro.id, 'abrir'))]
    : [
        linha('recolher', 'recolher', 'Esconder o que vem à frente', () => esquema.recolher()),
        linha('recolher-tudo', 'recolher', 'Esconder tudo depois dele', () => esquema.recolher(undefined, 'tudo')),
      ]
  const itens: Item[] = [
    linha('frente', 'frente', 'Trazer para a frente', acoes.frente),
    linha('tras', 'tras', 'Mandar para trás', acoes.tras),
    ...(junto ? [linha('soltar', 'grupo', 'Desagrupar', esquema.desagrupar, { tecla: 'Ctrl+Shift+G' })] : []),
    ...(!junto && blocos.length > 1 ? [linha('agrupar', 'grupo', 'Agrupar', esquema.agrupar, { tecla: 'Ctrl+G' })] : []),
    linha('travar', 'cadeado', 'Travar', esquema.travar, { tecla: 'Ctrl+Shift+L' }),
    ...(blocos.length === 1 ? [linha('pincel', 'pincel', 'Pincel de visual', esquema.pegarPincel), linha('copiar-visual', 'copia', 'Copiar o visual', esquema.copiarVisual, { tecla: 'Ctrl+Alt+C' })] : []),
    linha('colar-visual', 'pincel', 'Colar o visual', esquema.colarVisual, { tecla: 'Ctrl+Alt+V' }),
    ...(blocos.length === 1 && primeiro?.tipo !== 'frame' ? doRamo : []),
  ]
  return (
    <span data-menu="mais">
      <Controle nome="mais" titulo="Mais ações" aberto={aberto} abrir={abrir} menu={<MenuBarra classe="barra-menu-mais" itens={itens} fechar={fechar} />}>
        <Icone nome="mais-h" />
      </Controle>
    </span>
  )
}

/** Tudo travado: a unica acao e destravar. */
export function BarraTravada({ destravar }: { destravar(): void }): JSX.Element {
  return (
    <>
      <span className="barra-travado"><Icone nome="cadeado" tamanho={16} /> Travado</span>
      <Separador />
      <Acao titulo="Destravar (Ctrl+Shift+L)" classe="barra-larga" fazer={destravar}>Destravar</Acao>
    </>
  )
}
