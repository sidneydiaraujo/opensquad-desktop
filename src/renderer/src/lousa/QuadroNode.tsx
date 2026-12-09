import { NodeResizer, useStore, type NodeProps } from '@xyflow/react'
import { useEffect, useState } from 'react'
import type { Quadro, Repo } from '../../../shared/model'
import { caminhoNoRepo } from '../componentes/links'
import { resolverArquivo } from '../componentes/resolverLink'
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
import { CapaDormindo, useDormindo } from './Dormindo'
import { JanelaJuntar } from './JanelaJuntar'
import type { AcoesLousa, QuadroNo } from './nos'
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
  repo: Repo
  acoes: AcoesLousa
  /** O cabecalho so mostra o 📎 com o terminal aberto (T16.1). */
  aoEncerrado(encerrado: boolean): void
}

function CorpoQuadro({ quadro, repo, acoes, aoEncerrado }: PropsCorpo): React.JSX.Element {
  const [geracao, setGeracao] = useState(0)
  const [saida, setSaida] = useState<{ chave: string; codigo: number } | null>(null)
  // trocar a conta tambem remonta: a saida de um terminal antigo nao vale para o novo
  const chave = `${quadro.perfilId}:${geracao}`
  const encerrado = saida?.chave === chave
  // so o zoom (nao a posicao): arrastar a lousa nao redesenha o quadro
  const zoom = useStore((s) => s.transform[2])
  // hibernado (R3.13): sem terminal ate acordar; acordar remonta e o main abre de novo
  const sono = useDormindo(quadro)
  useEffect(() => aoEncerrado(encerrado || sono.dormindo), [encerrado, sono.dormindo, aoEncerrado])
  // o main fechou o agente para ele voltar com o modelo novo, na mesma conversa (D49)
  useEffect(
    () =>
      window.lousa.agentes.aoReabrir((id) => {
        if (id === quadro.id) setGeracao((g) => g + 1)
      }),
    [quadro.id],
  )
  // caminho citado no terminal: so os de dentro da pasta do quadro viram link (T8.3), e so se o
  // arquivo existe (R1.6: 35 cliques em "Arquivo não encontrado" em duas semanas)
  const arquivos = {
    resolver: async (texto: string) => {
      const relativo = caminhoNoRepo(repo.caminho, texto)
      return relativo ? resolverArquivo(repo.id, relativo) : null
    },
    abrir: (relativo: string) => acoes.abrirArquivo(repo.id, relativo),
  }
  if (sono.dormindo) {
    const acordar = (): void => {
      sono.acordar()
      setGeracao((g) => g + 1)
    }
    return (
      <div className="quadro-corpo">
        <CapaDormindo aoAcordar={acordar} />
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
        arquivos={arquivos}
        zoom={zoom}
        capa={<CapaQuadro quadro={quadro} repo={repo} />}
      />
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
function AlcaDoQuadro({ cor }: { cor?: string }): React.JSX.Element {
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
 * Quadro solto na lousa (D13, D14, F5a): o cartao (moldura, cabecalho, faixa de estado e terminal) com a aba
 * da conta saindo por cima, que diz quem paga. Trocar a conta remonta o terminal, que retoma a conversa.
 */
export function QuadroNode({ data }: NodeProps<QuadroNo>): React.JSX.Element {
  const { quadro, perfil, repo, rotulo, contas, acoes } = data
  const { classe, chamando } = useClasseQuadro(quadro.id)
  const [juntando, setJuntando] = useState(false)
  const [encerrado, setEncerrado] = useState(false)
  return (
    <>
      <AlcaDoQuadro cor={perfil?.cor} />
      <div
        className={classe}
        data-quadro={quadro.id}
        style={{ '--cor': perfil?.cor ?? '#555' } as React.CSSProperties}
        onMouseDownCapture={() => chamando && atencao.marcarVisto(quadro.id)}
      >
        <ContaDoQuadro
          perfil={perfil}
          contas={contas}
          tipo={quadro.tipo}
          aoTrocar={(perfilId) => acoes.trocarConta(quadro.id, perfilId)}
        />
        <div className="quadro-obj">
          <CabecalhoQuadro
            quadro={quadro}
            perfil={perfil}
            repo={repo}
            projeto={data.projeto}
            rotulo={rotulo}
            acoes={acoes}
            encerrado={encerrado}
            aoJuntar={() => setJuntando(true)}
          />
          <FaixaEstado quadro={quadro} perfil={perfil} encerrado={encerrado} />
          <CorpoQuadro quadro={quadro} repo={repo} acoes={acoes} aoEncerrado={setEncerrado} />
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
