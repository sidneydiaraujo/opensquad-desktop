// Colegas pedidos pelo proprio agente (A19, D56): "Claude 1 quer criar 2 colegas". So o clique
// aqui cria; a tela manda so o id do pedido e o sim/nao. Fechar (Esc, fora) = recusar. Paralelo (A21):
// o agente ia usar subagentes; a pergunta e ver em quadros ou seguir no mesmo terminal.
import { useEffect, useState } from 'react'
import type { PedidoColegas as Pedido, PerfilComConta, Quadro, Repo } from '../../../shared/model'
import { Icone } from '../componentes/Icone'
import { mensagemDe } from '../componentes/erro'
import '../estilos/pedidos.css'
import { pedirFoco } from './foco'

interface Props {
  repos: Repo[]
  quadros: Quadro[]
  perfis: PerfilComConta[]
}

/**
 * R2.12: quem pede, alem do nome (dois "Claude 1" em projetos diferentes se confundiam): a pasta e
 * a conta do quadro dono da chave, e um botao que mostra o quadro na lousa.
 */
function QuemPede(p: Props & { quadroId: string }): React.JSX.Element | null {
  const quadro = p.quadros.find((q) => q.id === p.quadroId)
  if (!quadro) return null
  const pasta = p.repos.find((r) => r.id === quadro.repoId)
  const conta = p.perfis.find((c) => c.id === quadro.perfilId)
  return (
    <p className="pedido-quem">
      <span className="pedido-quem-texto">
        Quem pede: <Icone nome="pasta" tamanho={14} className="pedido-quem-pasta" /> {pasta?.nome ?? 'pasta removida'}
        {conta && (
          <>
            {' · conta '}
            <span className="pedido-conta" style={{ '--cor': conta.cor } as React.CSSProperties}>
              {conta.nome}
            </span>
          </>
        )}
      </span>
      <button type="button" className="janela-botao pedido-mostrar" onClick={() => pedirFoco(quadro.id)}>
        Mostrar na lousa
      </button>
    </p>
  )
}

/** Os pedidos abertos, na ordem em que chegaram; o main tira os que acabaram. */
function usePedidos(): Pedido[] {
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  useEffect(
    () =>
      window.lousa.time.aoPedidoColegas((aviso) =>
        setPedidos((lista) =>
          aviso.tipo === 'novo' ? [...lista, aviso.pedido] : lista.filter((p) => p.pedidoId !== aviso.pedidoId),
        ),
      ),
    [],
  )
  return pedidos
}

/** O pedido comum (o usuario pediu colegas) e o paralelo (o agente ia usar subagentes, A21). */
function textosDo(pedido: Pedido): { titulo: string; explica: string; sim: string; nao: string } {
  const n = pedido.colegas.length
  if (pedido.paralelo) {
    return {
      titulo: `${pedido.nome} vai dividir o trabalho em ${n === 1 ? '1 agente' : `${n} agentes`}`,
      explica:
        `Quer ver os agentes trabalhando em quadros? Eles nascem na mesma pasta e na mesma conta, ligados a ${pedido.nome}, ` +
        `que espera todos terminarem. Sem quadros, o trabalho segue escondido no terminal de ${pedido.nome}, como sempre.`,
      sim: 'Ver em quadros',
      nao: 'Seguir no mesmo terminal',
    }
  }
  return {
    titulo: `${pedido.nome} quer criar ${n === 1 ? '1 colega' : `${n} colegas`}`,
    explica: `Cada colega vira um quadro ligado a ${pedido.nome}, na mesma conta e numa cópia própria da pasta. Você vê todos trabalhando.`,
    sim: n === 1 ? 'Criar 1 quadro' : `Criar ${n} quadros`,
    nao: 'Agora não',
  }
}

export function PedidoColegas(props: Props): React.JSX.Element | null {
  const [pedido] = usePedidos()
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const id = pedido?.pedidoId

  useEffect(() => {
    setEnviando(false)
    setErro(null)
  }, [id])

  const responder = (aceitar: boolean): void => {
    if (!id || enviando) return
    setEnviando(true)
    window.lousa.time.responderPedido(id, aceitar).catch((e: unknown) => {
      setEnviando(false)
      setErro(mensagemDe(e))
    })
  }

  useEffect(() => {
    if (!id) return
    const tecla = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') responder(false)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })

  if (!pedido) return null
  const textos = textosDo(pedido)
  return (
    <div className="janela-fundo" onMouseDown={(e) => e.target === e.currentTarget && responder(false)}>
      <div className="janela janela-pedido" role="dialog" aria-label="Pedido de colegas">
        <div className="janela-topo">
          <h2 className="janela-titulo">
            <Icone nome="pessoas" tamanho={18} />
            {textos.titulo}
          </h2>
          <button type="button" className="janela-fechar" aria-label="Recusar e fechar" disabled={enviando} onClick={() => responder(false)}>
            <Icone nome="x" tamanho={16} />
          </button>
        </div>
        <p className="pedido-explica">{textos.explica}</p>
        <QuemPede {...props} quadroId={pedido.quadroId} />
        <ol className="pedido-lista">
          {pedido.colegas.map((c, i) => (
            <li key={i}>
              <strong>{c.papel}</strong>
              <span className="pedido-tarefa">{c.tarefa}</span>
            </li>
          ))}
        </ol>
        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}
        <div className="janela-rodape">
          <span className="janela-rodape-dica">Esc recusa</span>
          <div className="janela-rodape-acoes">
            <button type="button" className="janela-botao" disabled={enviando} autoFocus onClick={() => responder(false)}>
              {textos.nao}
            </button>
            <button type="button" className="botao-principal" disabled={enviando} onClick={() => responder(true)}>
              {textos.sim}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
