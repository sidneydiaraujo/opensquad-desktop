// Secao "Compartilhado · <conta>" da lateral (D68): o estado da copia, Atualizar e Enviar. As linhas
// da arvore vem do Explorador (as mesmas das pastas locais). Enviar so pelo clique do Sidney.
import { useEffect, useState, type CSSProperties } from 'react'
import type { EstadoCompartilhado, PerfilComConta } from '../../../shared/model'
import { mensagemDe } from '../componentes/erro'
import { temEnvio, textoDoEstado } from './compartilhado'

interface Props {
  estado: EstadoCompartilhado | undefined
  perfilId: string
  perfil: PerfilComConta | undefined
  children: React.ReactNode
}

const MOSTRAR_ATE = 15

/** Relogio de 30 s para o "há 3 min" andar sozinho. */
function useAgora(): number {
  const [agora, setAgora] = useState(Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])
  return agora
}

function PainelEnviar(p: { estado: EstadoCompartilhado; aoFechar(): void }): React.JSX.Element {
  const [frase, setFrase] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const { alteracoes } = p.estado
  const enviar = async (): Promise<void> => {
    setErro(null)
    setEnviando(true)
    try {
      await window.lousa.compartilhado.enviar(p.estado.perfilId, frase)
      p.aoFechar()
    } catch (e) {
      setErro(mensagemDe(e))
    } finally {
      setEnviando(false)
    }
  }
  return (
    <div className="compartilhado-enviar" role="dialog" aria-label="Enviar para o repositório compartilhado">
      {alteracoes.length > 0 ? (
        <ul className="compartilhado-arquivos">
          {alteracoes.slice(0, MOSTRAR_ATE).map((a) => (
            <li key={a}>{a}</li>
          ))}
          {alteracoes.length > MOSTRAR_ATE && <li className="apagado">e mais {alteracoes.length - MOSTRAR_ATE}</li>}
        </ul>
      ) : (
        <p className="apagado">Só os envios que ficaram pendentes.</p>
      )}
      <input
        value={frase}
        maxLength={200}
        autoFocus
        placeholder="O que mudou, em poucas palavras"
        aria-label="O que mudou"
        onChange={(e) => setFrase(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !enviando) void enviar()
          if (e.key === 'Escape') p.aoFechar()
        }}
      />
      <div className="cartao-acoes">
        <button className="botao-pequeno" disabled={enviando || (alteracoes.length > 0 && frase.trim() === '')} onClick={() => void enviar()}>
          {enviando ? 'Enviando…' : 'Enviar'}
        </button>
        <button className="botao-pequeno" disabled={enviando} onClick={p.aoFechar}>
          Cancelar
        </button>
      </div>
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </div>
  )
}

function Topo(p: { estado: EstadoCompartilhado | undefined; nome: string; aoAtualizar(): void; aoEnviar(): void }): React.JSX.Element {
  const ocupado = p.estado?.ocupado ?? false
  const n = p.estado ? p.estado.alteracoes.length + p.estado.aFrente : 0
  return (
    <header className="compartilhado-topo">
      <span className="compartilhado-titulo">
        <span className="bolinha" /> Compartilhado · {p.nome}
      </span>
      <button className="botao-pequeno" disabled={ocupado} title="Baixar as novidades do servidor" onClick={p.aoAtualizar}>
        Atualizar
      </button>
      <button
        className="botao-pequeno"
        disabled={ocupado || !p.estado || !temEnvio(p.estado)}
        title="Enviar suas alterações para o servidor"
        onClick={p.aoEnviar}
      >
        {n > 0 ? `Enviar (${n})` : 'Enviar'}
      </button>
    </header>
  )
}

export function SecaoCompartilhada({ estado, perfilId, perfil, children }: Props): React.JSX.Element {
  const agora = useAgora()
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const atualizar = (): void => {
    setErro(null)
    window.lousa.compartilhado.atualizar(perfilId).catch((e: unknown) => setErro(mensagemDe(e)))
  }
  const erroSolto = erro !== null && erro !== estado?.mensagem
  return (
    <section className="compartilhado" data-compartilhado-secao={perfilId} style={{ '--cor': perfil?.cor ?? '#666' } as CSSProperties}>
      <Topo estado={estado} nome={perfil?.nome ?? perfilId} aoAtualizar={atualizar} aoEnviar={() => setEnviando(true)} />
      {estado && (
        <p className={`compartilhado-estado compartilhado-${estado.situacao}`} role="status">
          {textoDoEstado(estado, agora)}
        </p>
      )}
      {erroSolto && (
        <p className="erro compartilhado-estado" role="alert">
          {erro}
        </p>
      )}
      {enviando && estado && <PainelEnviar estado={estado} aoFechar={() => setEnviando(false)} />}
      {children}
    </section>
  )
}
