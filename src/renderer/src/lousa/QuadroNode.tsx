import { NodeResizer, useStore, type NodeProps } from '@xyflow/react'
import { useEffect, useState } from 'react'
import type { Perfil, Quadro, Repo } from '../../../shared/model'
import { caminhoNoRepo } from '../componentes/links'
import { resolverArquivo } from '../componentes/resolverLink'
import { Terminal } from '../componentes/Terminal'
import '../estilos/quadro.css'
import '../estilos/cabecalho.css'
import '../estilos/alca.css'
import { AnelContexto } from './AnelContexto'
import { brilhoDoQuadro, chamaAtencao, seloDoAviso } from './atencao'
import { BolinhasTime } from './BolinhasTime'
import { PontaCentro } from './blocos/PontaCentro'
import { CelularDoQuadro } from './CelularDoQuadro'
import { KanbanDoQuadro } from './KanbanDoQuadro'
import { BotaoAoLado } from './BotaoAoLado'
import { BotaoFechar } from './BotaoFechar'
import { BotaoPrint } from './BotaoPrint'
import { ContaDoQuadro } from './ContaDoQuadro'
import { CapaDormindo, useDormindo } from './Dormindo'
import { JanelaJuntar } from './JanelaJuntar'
import { ModeloDoQuadro } from './ModeloDoQuadro'
import { PapelDoQuadro } from './PapelDoQuadro'
import type { AcoesLousa, QuadroNo } from './nos'
import { atencao, useAtencao, useMapaAtencao } from './useAtencao'
import { SinalPastaAmpla } from './PastaAmpla'

/** "esperando você", "terminou"... no cabecalho (T8.2); a frase do Claude aparece ao parar o mouse. */
function SeloAgente({ quadroId }: { quadroId: string }): React.JSX.Element | null {
  const aviso = useAtencao(quadroId)?.aviso
  const selo = aviso ? seloDoAviso(aviso) : null
  if (!selo) return null
  return (
    <span className={`selo-agente ${selo.classe}`} title={aviso?.mensagem}>
      {selo.texto}
    </span>
  )
}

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
 * So no agente com o terminal aberto: modelo e esforco (T19.2, so Claude), anel de contexto
 * (T18.1) e 📎 colar print (T16.1).
 */
function ExtrasAgente(p: { quadro: Quadro; perfil: Perfil | undefined; acoes: AcoesLousa }): React.JSX.Element {
  const { quadro, perfil } = p
  return (
    <>
      {perfil?.provedor === 'claude' && <ModeloDoQuadro quadro={quadro} />}
      {perfil?.provedor === 'claude' && <KanbanDoQuadro quadro={quadro} aoLigar={p.acoes.ligarKanban} />}
      {perfil?.provedor === 'claude' && <CelularDoQuadro quadro={quadro} aoLigar={p.acoes.ligarCelular} />}
      <AnelContexto quadroId={quadro.id} />
      <BotaoPrint quadroId={quadro.id} />
    </>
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

/** "terminal" no terminal comum; no agente, o papel: nome no time (T29.1) e nos cards do kanban (D52). */
function EtiquetaDoQuadro(p: { quadro: Quadro; acoes: AcoesLousa }): React.JSX.Element {
  const { quadro, acoes } = p
  if (quadro.tipo === 'terminal') return <span className="etiqueta">terminal</span>
  return <PapelDoQuadro papel={quadro.papel} aoSalvar={(papel) => acoes.definirPapel(quadro.id, papel)} />
}

/** O nome da pasta no cabecalho; no agente aberto na pasta do usuario, o ⚠ (R2.10). */
function PastaDoQuadro(p: { repo: Repo; projeto: Repo | null; rotulo: string; agente: boolean }): React.JSX.Element {
  const { repo, projeto } = p
  const pasta = repo.copia ? `${repo.caminho}\nCópia separada · branch ${repo.copia.branch}` : repo.caminho
  // D65: o projeto achado sozinho; o terminal segue na pasta onde abriu
  const titulo = projeto ? `Projeto: ${projeto.caminho}\nAberto em ${pasta}` : pasta
  return (
    <span className="quadro-pasta" title={titulo}>
      <span aria-hidden="true">{projeto ? '✦' : '📁'}</span> {p.rotulo}
      <SinalPastaAmpla repoId={p.agente ? repo.id : null} />
    </span>
  )
}

/** Classe do quadro: ambar parado pedindo atencao; brilho na borda trabalhando (T21.2, D36). */
function useClasseQuadro(quadroId: string): { classe: string; chamando: boolean } {
  const mapa = useMapaAtencao()
  const chamando = chamaAtencao(mapa.get(quadroId))
  const brilho = brilhoDoQuadro(mapa, quadroId)
  const classes = ['quadro']
  if (chamando) classes.push('quadro-chamando')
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
 * Quadro solto na lousa (D13, D14): a pasta da o nome (onde o trabalho fica) e o selo
 * diz a conta (quem paga). Trocar a conta remonta o terminal, que retoma a conversa.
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
        {/* sem duplo clique para ampliar (A2, 20/10): clicar duas vezes no cabecalho para escolher
            ou arrastar o quadro ampliava sem querer; ampliar e so no ⤢ */}
        <header className="cabecalho-quadro" title="Ctrl+clique seleciona vários (para mandar a mesma mensagem)">
          <PastaDoQuadro repo={repo} projeto={data.projeto} rotulo={rotulo} agente={quadro.tipo === 'agente'} />
          <EtiquetaDoQuadro quadro={quadro} acoes={acoes} />
          <SeloAgente quadroId={quadro.id} />
          {quadro.tipo === 'agente' && !encerrado && <ExtrasAgente quadro={quadro} perfil={perfil} acoes={acoes} />}
          <ContaDoQuadro
            perfil={perfil}
            contas={contas}
            tipo={quadro.tipo}
            aoTrocar={(perfilId) => acoes.trocarConta(quadro.id, perfilId)}
          />
          {repo.copia && (
            <button
              className="botao-pequeno botao-juntar nodrag"
              title={`Juntar o trabalho da branch ${repo.copia.branch} na pasta original`}
              onClick={() => setJuntando(true)}
            >
              Juntar
            </button>
          )}
          <BotaoAoLado rotulo={rotulo} aoAbrir={(tipo) => acoes.abrirAoLado(quadro, tipo)} />
          <button
            className="botao-ampliar botao-acao botao-acao-ampliar nodrag"
            title="Ampliar na tela (de novo para voltar)"
            aria-label={`Ampliar ${rotulo}`}
            onClick={() => acoes.ampliar(quadro.id)}
          >
            ⤢
          </button>
          <BotaoFechar rotulo={rotulo} aoFechar={() => acoes.removerQuadro(quadro.id)} />
        </header>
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
      {data.noTime && <BolinhasTime quadroId={quadro.id} />}
      <PontaCentro conector />
    </>
  )
}
