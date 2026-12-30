/*
 * Barra da selecao (T38.5, F15b; desenho "cena-plano.png"). So o lado "contexto" e o do agente.
 *
 *   sticky   ┌ ● │ T │ ✈ Mandar para…  ⌂ Abrir agente │ ⧉ 🗑 … ┐   36 px de altura, vidro num ::before
 *   forma    ┌ ● ◌ ▭ T │ ✈ Mandar para…  ⌂ Abrir agente │ ⧉ 🗑 … ┐   botao 28×28, icone 18 px traco 1,75
 *   textos   ┌ T M │ ✈ Mandar para…  ⌂ Abrir agente │ ⧉ 🗑 … ┐   12 px acima da caixa da selecao, tamanho de tela
 *
 * "T" abre as fontes; "..." guarda trazer para a frente e mandar para tras. Estados: some arrastando; sem bloco na
 * selecao nao aparece; com terminal junto vale so para os blocos. Menus 10 px abaixo do botao; Esc ou clique fora
 * fecha; setas andam; 1..9 e 0 escolhem a cor.
 */
import { NodeToolbar, Position } from '@xyflow/react'
import { useRef, type JSX } from 'react'
import type { Bloco, Conector } from '../../../../shared/blocos'
import { Icone } from '../../componentes/Icone'
import '../../estilos/barra-selecao.css'
import { resumoBarra } from './barra'
import { Acao, Separador, useMenuAberto, type Grupo } from './BarraPecas'
import { AcoesDoFrame, BarraTravada, GrupoEtiquetas, GrupoMais, GrupoOrganizar, GrupoTipo } from '../esquema/BarraEsquema'
import type { AcoesEsquema } from '../esquema/useEsquema'
import { GrupoCores, GrupoTexto } from './BarraGrupos'
import { GrupoLetra } from './BarraLetra'
import { GrupoContorno, GrupoSetas } from './BarraLinhas'
import type { CamposConector } from '../../../../shared/blocos/ops'
import { useVaoDoTitulo } from './vaoDoTitulo'
import { MandarNaBarra } from './MandarNaBarra'
import { useBarraNaTela } from './useBarraNaTela'
import type { AcoesSelecao } from './useSelecaoBlocos'

/** Acima dos quadros, mesmo do selecionado (+1000 do React Flow). */
const Z_BARRA = 3000

interface Props {
  /** Os blocos selecionados (do documento). */
  blocos: Bloco[]
  /** Algum no selecionado esta sendo arrastado. */
  arrastando: boolean
  /** As setas que a barra muda junto (setasDaSelecao.ts). */
  setas: Conector[]
  mudarSetas(setas: readonly Conector[], campos: (c: Conector) => CamposConector): void
  acoes: AcoesSelecao
  esquema: AcoesEsquema
}

/** Barra sobre a caixa dos blocos selecionados: tamanho de tela (NodeToolbar nao escala com o zoom). */
export function BarraSelecao({ blocos, setas, mudarSetas, arrastando, acoes, esquema }: Props): JSX.Element | null {
  const barra = useRef<HTMLDivElement>(null)
  const ids = blocos.map((b) => b.id)
  const [aberto, setAberto] = useMenuAberto(barra, ids.join(','))
  useBarraNaTela(barra, `${ids.join(',')}|${arrastando}|${blocos.map((b) => `${b.tipo}${b.travado ?? ''}`).join()}`)
  const vao = useVaoDoTitulo(blocos)
  if (blocos.length === 0) return null
  const fechar = (): void => {
    const nome = aberto
    setAberto(null)
    // o foco volta ao botao que abriu o menu
    requestAnimationFrame(() => barra.current?.querySelector<HTMLElement>(`[data-menu="${nome}"] .barra-controle`)?.focus())
  }
  const grupo: Grupo = { r: resumoBarra(blocos), aberto, abrir: setAberto, fechar, mudar: acoes.mudar }
  const doEsquema = { blocos, esquema, aberto, abrir: setAberto, fechar }
  const travados = blocos.every((b) => b.travado)
  return (
    // os blocos moram em z negativo (abaixo dos quadros); a barra herdaria isso e ficaria atras de um terminal
    <NodeToolbar nodeId={ids} isVisible={!arrastando} position={Position.Top} offset={12 + vao} align="center" style={{ zIndex: Z_BARRA }}>
      <div className="barra-selecao nodrag nopan" data-sobre-lousa role="toolbar" aria-label="Blocos selecionados" ref={barra}>
        {travados ? <BarraTravada destravar={esquema.travar} /> : <>
        <GrupoCores {...grupo} />
        <GrupoContorno {...grupo} />
        <GrupoTipo {...doEsquema} />
        <GrupoTexto {...grupo} />
        <GrupoLetra {...grupo} letra={acoes.letra} andarLetra={acoes.andarLetra} caber={esquema.caber} />
        <GrupoSetas setas={setas} mudar={(campos) => mudarSetas(setas, campos)} aberto={aberto} abrir={setAberto} fechar={fechar} />
        <GrupoOrganizar {...doEsquema} arrumar={acoes.arrumar} />
        <GrupoEtiquetas {...doEsquema} />
        <AcoesDoFrame blocos={blocos} />
        <Separador />
        <MandarNaBarra ids={ids} abrirAgente={acoes.abrirAgente} />
        <Separador />
        <Acao titulo="Duplicar (Ctrl+D)" fazer={acoes.duplicar}><Icone nome="copia" /></Acao>
        <Acao titulo="Apagar (Delete)" classe="barra-apagar" fazer={acoes.apagar}><Icone nome="lixo" /></Acao>
        <GrupoMais {...doEsquema} acoes={acoes} />
        </>}
      </div>
    </NodeToolbar>
  )
}
