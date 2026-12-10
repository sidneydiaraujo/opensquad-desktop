// Gaveta "Quadros e pastas" (F8b, foto gaveta-quadros.png): os quadros por conta, as pastas, o repositorio
// compartilhado (so leitura) e as pastas recentes. O campo de busca filtra as listas todas de uma vez.
// Clicar num quadro enquadra ele na lousa (foco.ts); numa pasta, enquadra o primeiro quadro dela; numa pasta
// recente, abre o "Novo quadro" ja com ela marcada.
import { useEffect, useMemo, useState, type JSX } from 'react'
import type { PerfilComConta, Quadro, Repo } from '../../../shared/model'
import { Icone } from '../componentes/Icone'
import { SeloPlano } from '../componentes/SeloPlano'
import '../estilos/gaveta-quadros.css'
import { aoPedirFoco, aoPedirMostrar, pedirFoco, pedirNovoQuadro } from '../lousa/foco'
import { useMapaAtencao } from '../lousa/useAtencao'
import { CascaGaveta } from './CascaGaveta'
import { abrirGaveta } from './gaveta'
import { listasDaGaveta, listasVazias, type ItemCompartilhado, type ItemQuadro, type ItemRepo } from './quadrosDaGaveta'

interface Props {
  repos: Repo[]
  quadros: Quadro[]
  perfis: PerfilComConta[]
  oculto: boolean
  aoRecolher(): void
}

/** O quadro em foco: o ultimo que a lousa enquadrou ou mostrou (clique aqui, no alto, na notificacao). */
function useQuadroEmFoco(): string | null {
  const [id, setId] = useState<string | null>(null)
  useEffect(() => {
    const parar = [aoPedirFoco(setId), aoPedirMostrar(setId)]
    return () => parar.forEach((p) => p())
  }, [])
  return id
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }): JSX.Element {
  return (
    <section className="gq-secao">
      <h3 className="gq-titulo">{titulo}</h3>
      {children}
    </section>
  )
}

function LinhaQuadro({ item, emFoco, perfil }: { item: ItemQuadro; emFoco: boolean; perfil?: PerfilComConta }): JSX.Element {
  return (
    <li>
      <button
        type="button"
        className={`gq-item${emFoco ? ' gq-item-foco' : ''}`}
        aria-current={emFoco ? 'true' : undefined}
        data-quadro-gaveta={item.quadroId}
        title={item.dormindo ? `${item.nome} (dormindo): enquadrar na lousa` : 'Enquadrar na lousa'}
        onClick={() => pedirFoco(item.quadroId)}
      >
        <span className={`gq-bola gq-bola-${item.tom}`} aria-hidden />
        <span className="gq-nome">{item.nome}</span>
        {perfil && <SeloPlano perfil={perfil} />}
        <small className="gq-lado" title={item.conta}>
          {item.sigla}
        </small>
      </button>
    </li>
  )
}

function LinhaRepo({ item }: { item: ItemRepo }): JSX.Element {
  const { repoId, primeiroQuadroId } = item
  return (
    <li>
      <button
        type="button"
        className="gq-item"
        data-repo-gaveta={repoId}
        title={primeiroQuadroId ? 'Enquadrar o primeiro quadro desta pasta' : 'Novo quadro nesta pasta'}
        onClick={() => (primeiroQuadroId ? pedirFoco(primeiroQuadroId) : pedirNovoQuadro(repoId))}
      >
        <Icone nome={item.ramo ? 'ramo' : 'pasta'} tamanho={15} className="gq-icone" />
        <span className="gq-nome">{item.nome}</span>
        {primeiroQuadroId && <small className="gq-lado">{item.detalhe}</small>}
      </button>
    </li>
  )
}

/** Resumo de leitura: as contas com repositorio da rede ligado e a pasta da copia. Ligar e desligar fica nos Ajustes. */
function Compartilhado({ itens }: { itens: ItemCompartilhado[] }): JSX.Element {
  const comArvore = itens.some((i) => i.repoId !== null)
  return (
    <div className="gq-compart">
      <p className="gq-compart-titulo">Trazer um repositório da rede para uma conta</p>
      {itens.length === 0 ? (
        <p className="gq-dica">Nenhuma conta com repositório da rede. Ligue em Ajustes, no cartão da conta.</p>
      ) : (
        <ul className="gq-compart-lista">
          {itens.map((i) => (
            <li key={i.perfilId} data-compart-gaveta={i.perfilId}>
              <span className="gq-campo" title={i.url}>
                <Icone nome="link" tamanho={15} />
                <span>{i.url}</span>
              </span>
              <span className="gq-dica">
                {i.conta} · cópia em {i.pasta}
              </span>
            </li>
          ))}
        </ul>
      )}
      {comArvore && (
        <button type="button" className="gq-compart-ver" onClick={() => abrirGaveta('arquivos')}>
          Ver os arquivos da cópia
        </button>
      )}
    </div>
  )
}

export function GavetaQuadros({ repos, quadros, perfis, oculto, aoRecolher }: Props): JSX.Element {
  const [termo, setTermo] = useState('')
  const mapa = useMapaAtencao()
  const emFoco = useQuadroEmFoco()
  const listas = useMemo(() => listasDaGaveta({ quadros, repos, perfis, mapa, termo }), [quadros, repos, perfis, mapa, termo])
  const buscando = termo.trim() !== ''
  const perfilDoQuadro = (quadroId: string): PerfilComConta | undefined =>
    perfis.find((p) => p.id === quadros.find((q) => q.id === quadroId)?.perfilId)
  return (
    <CascaGaveta
      nome="quadros"
      titulo="Quadros e pastas"
      rotulo="Quadros e pastas"
      oculto={oculto}
      aoRecolher={aoRecolher}
      busca={{ valor: termo, dica: 'Buscar quadro, pasta ou conta', aoMudar: setTermo }}
    >
      <div className="gq-corpo">
        {buscando && listasVazias(listas) && <p className="gq-vazio">Nada com “{termo.trim()}”.</p>}
        {listas.porConta.length > 0 && (
          <Secao titulo="Por conta">
            <ul>
              {listas.porConta.map((i) => (
                <LinhaQuadro key={i.quadroId} item={i} emFoco={i.quadroId === emFoco} perfil={perfilDoQuadro(i.quadroId)} />
              ))}
            </ul>
          </Secao>
        )}
        {listas.porRepositorio.length > 0 && (
          <Secao titulo="Por repositório">
            <ul>
              {listas.porRepositorio.map((i) => (
                <LinhaRepo key={i.repoId} item={i} />
              ))}
            </ul>
          </Secao>
        )}
        {listas.mostrarCompartilhado && (
          <Secao titulo="Repositório compartilhado">
            <Compartilhado itens={listas.compartilhados} />
          </Secao>
        )}
        {listas.recentes.length > 0 && (
          <Secao titulo="Pastas recentes">
            <ul>
              {listas.recentes.map((i) => (
                <LinhaRepo key={i.repoId} item={i} />
              ))}
            </ul>
          </Secao>
        )}
        {!buscando && quadros.length === 0 && repos.length === 0 && <p className="gq-vazio">Nenhum quadro nem pasta ainda.</p>}
      </div>
    </CascaGaveta>
  )
}
