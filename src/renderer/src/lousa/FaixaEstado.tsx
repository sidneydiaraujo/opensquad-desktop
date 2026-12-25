import type { PerfilComConta, Quadro } from '../../../shared/model'
import { Icone } from '../componentes/Icone'
import { AnelContexto } from './AnelContexto'
import { partesDaFaixa, type DadosFaixa } from './estadoDaFaixa'
import { ModeloCodex } from './ModeloCodex'
import { ModeloDoQuadro } from './ModeloDoQuadro'
import { useAtencao } from './useAtencao'

interface Props {
  quadro: Quadro
  perfil: PerfilComConta | undefined
  /** Terminal encerrado: sem faixa. */
  encerrado: boolean
  /** Agente hibernado: "Dormindo · a conversa volta ao acordar" no lugar do estado (F5b). */
  dormindo: boolean
}

/** O icone e a palavra do estado; a frase do aviso inteira aparece ao parar o mouse. */
function Estado({ dados, frase }: { dados: DadosFaixa; frase: string | undefined }): React.JSX.Element {
  return (
    <span className={`selo-agente ${dados.classeSelo}`} title={frase}>
      <Icone nome={dados.icone} tamanho={16} className={dados.tom === 'trab' ? 'faixa-gira' : undefined} />
      {dados.palavra}
    </span>
  )
}

/** O chip de modelo e esforco: o do Codex le a lista da conta (T48.7); o do Claude, os aliases. */
function ChipModelo({ quadro, perfil }: Pick<Props, 'quadro' | 'perfil'>): React.JSX.Element {
  return perfil?.provedor === 'codex' ? <ModeloCodex quadro={quadro} /> : <ModeloDoQuadro quadro={quadro} />
}

/**
 * Faixa de estado logo abaixo do cabecalho (F5a): icone + palavra do estado (Trabalhando, Esperando voce,
 * Pronto), a frase do aviso cortada com reticencias (inteira ao parar o mouse) e, so no agente, o chip do
 * modelo e o anel do contexto. Sem estado ainda, a faixa fica neutra: so modelo e anel. O que ela mostra em
 * cada caso e de `partesDaFaixa`.
 */
export function FaixaEstado({ quadro, perfil, encerrado, dormindo }: Props): React.JSX.Element | null {
  const aviso = useAtencao(quadro.id)?.aviso
  const partes = partesDaFaixa({ tipo: quadro.tipo, provedor: perfil?.provedor, encerrado, dormindo, aviso })
  if (!partes) return null
  const { dados } = partes
  const detalhe = dados ? dados.detalhe : ''
  return (
    <div className={`faixa-estado faixa-${dados?.tom ?? 'neutra'}`}>
      {dados && <Estado dados={dados} frase={dormindo ? undefined : aviso?.mensagem} />}
      <span className="faixa-detalhe" title={detalhe}>
        {detalhe}
      </span>
      {partes.modelo && <ChipModelo quadro={quadro} perfil={perfil} />}
      {partes.anel && <AnelContexto quadroId={quadro.id} />}
    </div>
  )
}
