// A ilha do centro do topo (F7, foto inicio.png): "1 trabalhando", "1 esperando", "1 pronto", um divisor
// e, por conta, a bolinha com a letra e o uso. O clique na ilha abre o painel de 4 colunas (ilha.png):
// esperando, trabalhando, prontos e uso das contas. As regras sao as de sempre (atencao.ts, prontos.ts).
import { useCallback, useRef, useState } from 'react'
import type { Ligacao, PerfilComConta, Quadro, Repo } from '../../../shared/model'
import { Icone } from '../componentes/Icone'
import { useFecharFora } from '../componentes/useFecharFora'
import { abaDaConta } from '../lousa/abaDaConta'
import { proximoAChamar } from '../lousa/atencao'
import { pedirFoco } from '../lousa/foco'
import { atencao, useMapaAtencao } from '../lousa/useAtencao'
import { FilaProntos } from './FilaProntos'
import { classeDaBolinha, IconeConta } from './IconeConta'
import { resumoDaIlha, type ItemIlha } from './ilhaResumo'
import { useUsoConta } from './UsoConta'
import type { Contas } from './useContas'

interface Props {
  contas: Contas
  /** Na ordem da lousa: o "esperando" enquadra um por vez (T8.2). */
  quadros: Quadro[]
  repos: Repo[]
  ligacoes: Ligacao[]
}

/** "? 1 esperando": enquadra o proximo quadro que pede o Sidney, dando a volta (o mesmo do Ctrl J). */
function ChamadasAtencao({ quadros, n }: { quadros: Quadro[]; n: number }): React.JSX.Element {
  const mapa = useMapaAtencao()
  const ultimo = useRef<string | null>(null)
  const focarProximo = (): void => {
    const id = proximoAChamar(
      mapa,
      quadros.map((q) => q.id),
      ultimo.current,
    )
    ultimo.current = id
    if (id) pedirFoco(id)
  }
  return (
    <button className="topo-chamadas ilha-contador ilha-esp" title="Mostrar o próximo quadro que pede atenção" onClick={focarProximo}>
      <Icone nome="pergunta" tamanho={15} />
      {n} esperando
    </button>
  )
}

function Mono({ perfil }: { perfil: PerfilComConta | undefined }): React.JSX.Element {
  const aba = abaDaConta(perfil)
  return (
    <span className={classeDaBolinha(aba.cheia)} title={`${aba.nome} · ${aba.provedor}`}>
      {aba.letra}
    </span>
  )
}

function Item({
  item,
  perfil,
  botao,
}: {
  item: ItemIlha
  perfil: PerfilComConta | undefined
  botao?: { texto: string; principal?: boolean; aoClicar(): void }
}): React.JSX.Element {
  return (
    <li className={`ilha-item${item.dormindo ? ' ilha-item-dorme' : ''}`} data-quadro-ilha={item.quadroId}>
      <Mono perfil={perfil} />
      <span className="ilha-item-texto">
        <b>{item.nome}</b>
        {item.frase && <small>{item.frase}</small>}
      </span>
      {botao && (
        <button className={`ilha-bt${botao.principal ? ' ilha-bt-pri' : ''}`} onClick={botao.aoClicar}>
          {botao.texto}
        </button>
      )}
    </li>
  )
}

function Coluna(props: {
  titulo: string
  icone: 'pergunta' | 'gira' | 'ok' | 'pessoas'
  classe: string
  vazio: string
  children: React.ReactNode
  vazia: boolean
}): React.JSX.Element {
  return (
    <section className={`ilha-col ${props.classe}`}>
      <h3>
        <Icone nome={props.icone} tamanho={15} />
        {props.titulo}
      </h3>
      {props.vazia ? <p className="ilha-vazio">{props.vazio}</p> : <ul>{props.children}</ul>}
    </section>
  )
}

/** Uma conta na coluna "Uso das contas": "Pessoal · Claude 62%", a barra e quando zera. */
function LinhaCota({ perfil }: { perfil: PerfilComConta }): React.JSX.Element {
  const usoBruto = useUsoConta(perfil.id)
  // Codex: a linha de status e do Claude; o uso dele ainda nao chega ao app
  const vista = perfil.provedor === 'claude' ? usoBruto : null
  const aba = abaDaConta(perfil)
  const primeira = vista?.barras[0]
  return (
    <li className={`ilha-cota${vista?.velho ? ' uso-velho' : ''}`}>
      <div>
        <span>
          {aba.nome} · {aba.provedor}
        </span>
        {primeira && <b className={`uso-numero uso-numero-${primeira.nivel}`}>{primeira.usado}%</b>}
      </div>
      {primeira && (
        <span className="ilha-cota-barra">
          <span className={`uso-cheio uso-${primeira.nivel}`} style={{ width: `${primeira.usado}%` }} />
        </span>
      )}
      <small>{vista ? [...vista.linhas, vista.visto].join(' · ') : 'sem dado de uso ainda'}</small>
    </li>
  )
}

function Painel({
  itens,
  perfis,
  aoIr,
}: {
  itens: ReturnType<typeof resumoDaIlha>['colunas']
  perfis: PerfilComConta[]
  aoIr(item: ItemIlha): void
}): React.JSX.Element {
  const perfil = (id: string): PerfilComConta | undefined => perfis.find((p) => p.id === id)
  return (
    <div className="ilha-painel" role="dialog" aria-label="O que cada quadro está fazendo">
      <Coluna titulo="Esperando você" icone="pergunta" classe="ilha-col-esp" vazio="Ninguém esperando" vazia={itens.esperando.length === 0}>
        {itens.esperando.map((i) => (
          <Item key={i.quadroId} item={i} perfil={perfil(i.perfilId)} botao={{ texto: 'Responder', principal: true, aoClicar: () => aoIr(i) }} />
        ))}
      </Coluna>
      <Coluna titulo="Trabalhando" icone="gira" classe="ilha-col-trab" vazio="Ninguém trabalhando" vazia={itens.trabalhando.length === 0}>
        {itens.trabalhando.map((i) => (
          <Item key={i.quadroId} item={i} perfil={perfil(i.perfilId)} />
        ))}
      </Coluna>
      <Coluna titulo="Prontos" icone="ok" classe="ilha-col-ok" vazio="Nada pronto para ver" vazia={itens.prontos.length === 0}>
        {itens.prontos.map((i) => (
          <Item
            key={i.quadroId}
            item={i}
            perfil={perfil(i.perfilId)}
            botao={i.dormindo ? undefined : { texto: 'Ver', aoClicar: () => aoIr(i) }}
          />
        ))}
      </Coluna>
      <Coluna titulo="Uso das contas" icone="pessoas" classe="ilha-col-uso" vazio="Nenhuma conta" vazia={perfis.length === 0}>
        {perfis.map((p) => (
          <LinhaCota key={p.id} perfil={p} />
        ))}
      </Coluna>
    </div>
  )
}

export function Ilha({ contas, quadros, repos, ligacoes }: Props): React.JSX.Element {
  const mapa = useMapaAtencao()
  const [painel, setPainel] = useState(false)
  const [contaAberta, setContaAberta] = useState<string | null>(null)
  const caixa = useRef<HTMLDivElement>(null)
  const fecharPainel = useCallback(() => setPainel(false), [])
  const fecharBalao = useCallback(() => setContaAberta(null), [])
  useFecharFora(painel, caixa, fecharPainel)

  const resumo = resumoDaIlha(mapa, { quadros, repos, ligacoes })
  const { contagens } = resumo
  const perfis = contas.perfis ?? []
  const alternar = (): void => setPainel((p) => !p)
  const ir = (item: ItemIlha): void => {
    setPainel(false)
    atencao.marcarVisto(item.quadroId)
    pedirFoco(item.quadroId)
  }
  const temContador = contagens.trabalhando + contagens.esperando + contagens.prontos > 0

  return (
    <div className="topo-ilha-caixa" ref={caixa} data-sobre-lousa>
      <div
        className="ilha topo-ilha"
        data-destaque={resumo.destaque ?? undefined}
        // o fundo da ilha tambem abre o painel; os botoes de dentro fazem o seu
        onClick={(e) => e.target === e.currentTarget && alternar()}
      >
        {contagens.trabalhando > 0 && (
          <button className="ilha-contador ilha-trab" title="Ver o que cada quadro está fazendo" onClick={alternar}>
            <Icone nome="gira" tamanho={15} className="ilha-gira" />
            {contagens.trabalhando} trabalhando
          </button>
        )}
        {contagens.esperando > 0 && <ChamadasAtencao quadros={quadros} n={contagens.esperando} />}
        <FilaProntos quadros={quadros} repos={repos} ligacoes={ligacoes} perfis={perfis} />
        {temContador && perfis.length > 0 && <span className="ilha-divisor" aria-hidden="true" />}
        <div className="topo-contas" aria-label="Contas">
          {perfis.map((p) => (
            <IconeConta
              key={p.id}
              perfil={p}
              contas={contas}
              aberto={contaAberta === p.id}
              aoAlternar={() => setContaAberta((id) => (id === p.id ? null : p.id))}
              aoFechar={fecharBalao}
            />
          ))}
          {contas.perfis === null && !contas.erro && <span className="apagado">Lendo contas…</span>}
          {contas.erro && <span className="erro">{contas.erro}</span>}
        </div>
        <button
          className="ilha-abrir"
          aria-label="Ver o que cada quadro está fazendo"
          title="Ver o que cada quadro está fazendo"
          aria-expanded={painel}
          onClick={alternar}
        >
          <Icone nome="desce" tamanho={15} />
        </button>
      </div>
      {painel && <Painel itens={resumo.colunas} perfis={perfis} aoIr={ir} />}
    </div>
  )
}
