import { NodeResizer, type NodeProps } from '@xyflow/react'
import { useContext, useEffect, useState } from 'react'
import type { Quadro, Repo } from '../../../shared/model'
import { Icone } from '../componentes/Icone'
import { memoriaDeLinks } from '../componentes/resolverLink'
import { Terminal } from '../componentes/Terminal'
import '../estilos/quadro-moldura.css'
import '../estilos/quadro-cabecalho.css'
import '../estilos/quadro-estados.css'
import '../estilos/quadro-janelas.css'
import '../estilos/cabecalho.css'
import '../estilos/alca.css'
import { brilhoDoQuadro, chamaAtencao, seloDoAviso } from './atencao'
import { BolinhasTime } from './BolinhasTime'
import { CabecalhoQuadro } from './CabecalhoQuadro'
import { ContaDoQuadro } from './ContaDoQuadro'
import { FaixaEstado } from './FaixaEstado'
import { PontaCentro } from './blocos/PontaCentro'
import { CapaDormindo, useDormindo, type Sono } from './Dormindo'
import { Preparando, usePreparo } from './Preparando'
import { JanelaJuntar } from './JanelaJuntar'
import type { AcoesLousa, QuadroNo } from './nos'
import { EtiquetaKanban } from '../kanban/EtiquetaKanban'
import { useKanbanDoQuadro } from '../kanban/useKanbanVivo'
import { RodapeQuadro } from './RodapeQuadro'
import { QuadroAmpliado } from './useAmpliar'
import { useEstiloAmpliado } from './useEstiloAmpliado'
import { useZoomParado } from './useZoomParado'
import { atencao, useAtencao, useMapaAtencao } from './useAtencao'

/**
 * Lousa vista de cima (D46): o terminal para de desenhar e o quadro diz, em letra grande, quem e,
 * onde trabalha e o estado do agente. Le-se mesmo com a lousa bem afastada.
 */
function CapaQuadro({ quadro, repo }: { quadro: Quadro; repo: Repo }): React.JSX.Element {
  const aviso = useAtencao(quadro.id)?.aviso
  const selo = aviso ? seloDoAviso(aviso) : null
  return (
    <div className="quadro-capa" aria-hidden="true">
      <strong>{quadro.papel || quadro.titulo}</strong>
      <span>{repo.nome}</span>
      {selo && <span className={`quadro-capa-estado ${selo.classe}`}>{selo.texto}</span>}
    </div>
  )
}

/**
 * O terminal do quadro. Se o processo sair (T8.5), aparece "Terminal encerrado · Reabrir":
 * reabrir remonta o terminal e o main abre um novo (o agente retoma a conversa, T6.1). Trocar o
 * modelo tambem remonta, quando o main avisa que fechou o agente (D49).
 */
interface PropsCorpo {
  quadro: Quadro
  codex: boolean
  repo: Repo
  projeto: Repo | null
  acoes: AcoesLousa
  /** Hibernado (R3.13): sem terminal ate acordar; acordar remonta e o main abre de novo. */
  sono: Sono
  /** Ampliado (F8c): o cartao ja desfaz o zoom da lousa, entao o terminal desenha como a 100%. */
  ampliado: boolean
  /** O cabecalho so mostra o 📎 e o rodape so aparece com o terminal aberto (T16.1, F5b). */
  aoEncerrado(encerrado: boolean): void
}

function CorpoQuadro({ quadro, codex, repo, projeto, acoes, sono, ampliado, aoEncerrado }: PropsCorpo): React.JSX.Element {
  const [geracao, setGeracao] = useState(0)
  const [saida, setSaida] = useState<{ chave: string; codigo: number } | null>(null)
  // trocar a conta ou acordar tambem remonta: a saida de um terminal antigo nao vale para o novo
  const chave = `${quadro.perfilId}:${geracao}:${sono.despertares}`
  const encerrado = saida?.chave === chave
  // so o zoom parado: nem arrastar nem dar zoom na lousa refaz o quadro
  const zoom = useZoomParado()
  useEffect(() => aoEncerrado(encerrado), [encerrado, aoEncerrado])
  // o main fechou o agente para ele voltar com o modelo novo, na mesma conversa (D49)
  useEffect(
    () =>
      window.lousa.agentes.aoReabrir((id) => {
        if (id === quadro.id) setGeracao((g) => g + 1)
      }),
    [quadro.id],
  )
  const preparo = usePreparo(quadro.id, chave)
  // arquivo citado no terminal: so vira link se existe numa pasta salva (T8.3, R1.6, Fatia 50); procura primeiro na
  // pasta do quadro e no projeto em que o agente mexe
  const arquivos = {
    repoIds: projeto && projeto.id !== repo.id ? [repo.id, projeto.id] : [repo.id],
    memoria: memoriaDeLinks,
    abrir: ({ repoId, relativo }: { repoId: string; relativo: string }) => acoes.abrirArquivo(repoId, relativo),
  }
  if (sono.dormindo) {
    return (
      <div className="quadro-corpo">
        <CapaDormindo aoAcordar={sono.acordar} />
      </div>
    )
  }
  return (
    <div className="quadro-corpo">
      <Terminal
        key={chave}
        alvo={{ tipo: 'quadro', quadroId: quadro.id }}
        aoSair={(codigo) => setSaida({ chave, codigo })}
        aoAviso={(aviso) => atencao.aplicar(quadro.id, aviso)}
        aoPreparo={preparo.mudar}
        arquivos={arquivos}
        zoom={ampliado ? 1 : zoom}
        capa={<CapaQuadro quadro={quadro} repo={repo} />}
      />
      {preparo.fase && !encerrado && (
        <Preparando key={`p${chave}`} fase={preparo.fase} agente={codex ? 'Codex' : 'Claude'} pasta={repo.nome} aoVer={preparo.ver} />
      )}
      {encerrado && (
        <div className="quadro-encerrado nodrag" role="status">
          <span>Terminal encerrado (código {saida.codigo})</span>
          <button className="botao-pequeno botao-principal" onClick={() => setGeracao((g) => g + 1)}>
            Reabrir
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * Classe do quadro: contorno parado pedindo atencao (ambar esperando; verde quando terminou); brilho na
 * borda trabalhando (T21.2, D36).
 */
function useClasseQuadro(quadroId: string): { classe: string; chamando: boolean } {
  const mapa = useMapaAtencao()
  const chamando = chamaAtencao(mapa.get(quadroId))
  const brilho = brilhoDoQuadro(mapa, quadroId)
  const classes = ['quadro-cartao']
  if (chamando) classes.push('quadro-chamando')
  if (chamando && mapa.get(quadroId)?.aviso.estado === 'terminou') classes.push('quadro-pronto')
  if (brilho) classes.push('quadro-trabalhando')
  if (brilho === 'anima') classes.push('quadro-brilho')
  return { classe: classes.join(' '), chamando }
}

/**
 * Redimensionar (A23): fora do `.quadro` (que corta o que passa da borda), sempre ligado: a borda
 * inteira responde ao mouse e os cantos aparecem ao passar por cima, nao so com o quadro escolhido.
 */
export function AlcaDoQuadro({ cor }: { cor?: string }): React.JSX.Element {
  const estilo = { '--cor-alca': cor ?? '#8ab4ff' } as React.CSSProperties
  return (
    <NodeResizer
      minWidth={360}
      minHeight={220}
      isVisible
      handleClassName="alca-quadro"
      lineClassName="borda-quadro"
      handleStyle={estilo}
      lineStyle={estilo}
    />
  )
}

/**
 * Quadro solto na lousa (D13, D14, F5a, F5b): o cartao (moldura, cabecalho, faixa de estado, terminal e, no
 * agente, o rodape de respostas e escrever) com a aba
 * da conta saindo por cima, que diz quem paga. Trocar a conta remonta o terminal, que retoma a conversa.
 */
export function QuadroNode({ data, selected, positionAbsoluteX, positionAbsoluteY }: NodeProps<QuadroNo>): React.JSX.Element {
  const { quadro, perfil, repo, rotulo, contas, acoes } = data
  const { classe, chamando } = useClasseQuadro(quadro.id)
  // ampliado (F6a): o no sobe acima do veu da lousa (quadro-moldura.css)
  const ampliado = useContext(QuadroAmpliado) === quadro.id
  // o cartao cresce sobre o veu sem mexer na camera nem no tamanho salvo; arrastar fica travado (nodrag)
  const estiloAmpliado = useEstiloAmpliado(ampliado, { x: positionAbsoluteX, y: positionAbsoluteY })
  const [juntando, setJuntando] = useState(false)
  const [encerrado, setEncerrado] = useState(false)
  const sono = useDormindo(quadro)
  // o cabecalho esconde os extras do agente com o terminal fechado, encerrado ou hibernado
  const semTerminal = encerrado || sono.dormindo
  // kanban ao vivo (Fatia 47): o botao no cabecalho abre a etiqueta, que e filha deste no
  const { etiqueta, kanban, botao: botaoKanban } = useKanbanDoQuadro(quadro, perfil, semTerminal, ampliado)
  return (
    <>
      <AlcaDoQuadro cor={perfil?.cor} />
      <div
        className={ampliado ? `${classe} nodrag` : classe}
        data-quadro={quadro.id}
        data-ampliado={ampliado || undefined}
        style={{ '--cor': perfil?.cor ?? '#555', ...estiloAmpliado } as React.CSSProperties}
        onMouseDownCapture={() => chamando && atencao.marcarVisto(quadro.id)}
      >
        <ContaDoQuadro
          perfil={perfil}
          contas={contas}
          tipo={quadro.tipo}
          aoTrocar={(perfilId) => acoes.trocarConta(quadro.id, perfilId)}
        />
        {/* selo ✓ dos selecionados (foto varios.png): so aparece com 2 ou mais (.lousa-varios, quadro-moldura.css) */}
        {selected && (
          <span className="quadro-selo-sel" aria-hidden="true">
            <Icone nome="check" tamanho={12} traco={3} />
          </span>
        )}
        <EtiquetaKanban mostrar={etiqueta} quadro={quadro} kanban={kanban} aoLigar={acoes.ligarKanban} />
        <div className="quadro-obj">
          <CabecalhoQuadro
            quadro={quadro}
            perfil={perfil}
            repo={repo}
            projeto={data.projeto}
            rotulo={rotulo}
            acoes={acoes}
            encerrado={semTerminal}
            aoJuntar={() => setJuntando(true)}
            kanban={botaoKanban}
          />
          <FaixaEstado quadro={quadro} perfil={perfil} encerrado={encerrado} dormindo={sono.dormindo} />
          <CorpoQuadro
            codex={perfil?.provedor === 'codex'} quadro={quadro}
            repo={repo}
            projeto={data.projeto}
            acoes={acoes}
            sono={sono}
            ampliado={ampliado}
            aoEncerrado={setEncerrado}
          />
          <RodapeQuadro quadro={quadro} perfil={perfil} encerrado={encerrado} dormindo={sono.dormindo} aoAcordar={sono.acordar} />
          {juntando && (
            <JanelaJuntar
              repo={repo}
              cor={perfil?.cor ?? '#555'}
              quadro={quadro}
              aoFechar={() => setJuntando(false)}
              aoFecharQuadro={() => {
                setJuntando(false)
                acoes.removerQuadro(quadro.id)
              }}
            />
          )}
        </div>
      </div>
      {data.noTime && <BolinhasTime quadroId={quadro.id} />}
      <PontaCentro conector />
    </>
  )
}
