// A ilha do centro do topo (F7, foto inicio.png): "1 trabalhando", "1 esperando", "1 pronto" e a seta que
// abre o painel de 4 colunas (ilha.png): esperando, trabalhando, prontos e uso das contas PRO. O uso das
// contas PRO mora na tag ao lado da ilha (TagUsoPro, F44). As regras sao as de sempre (atencao.ts, prontos.ts).
import { useCallback, useRef, useState } from 'react'
import type { Ligacao, PerfilComConta, Quadro, Repo } from '../../../shared/model'
import { useNaTela } from '../ambiente/ambiente'
import { Icone } from '../componentes/Icone'
import { useFecharFora } from '../componentes/useFecharFora'
import { abaDaConta } from '../lousa/abaDaConta'
import { proximoAChamar } from '../lousa/atencao'
import { pedirFoco } from '../lousa/foco'
import { atencao, useMapaAtencao } from '../lousa/useAtencao'
import { FilaProntos } from './FilaProntos'
import { classeDaBolinha } from './bolinha'
import { resumoDaIlha, type ItemIlha } from './ilhaResumo'
import { TagUsoPro } from './TagUsoPro'
import type { VistaUso } from './uso'
import { useContasPro } from './UsoConta'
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

/** O cartao inteiro leva ao quadro, em qualquer coluna (D111); "Responder" e "Ver" so dizem o que se espera la. */
function Item({
  item,
  perfil,
  chamada,
  aoIr,
}: {
  item: ItemIlha
  perfil: PerfilComConta | undefined
  chamada?: { texto: string; principal?: boolean }
  aoIr(item: ItemIlha): void
}): React.JSX.Element {
  return (
    <li>
      <button
        type="button"
        className={`ilha-item${item.dormindo ? ' ilha-item-dorme' : ''}`}
        data-quadro-ilha={item.quadroId}
        title={`Ir para ${item.nome}`}
        onClick={() => aoIr(item)}
      >
        <Mono perfil={perfil} />
        <span className="ilha-item-texto">
          <b>{item.nome}</b>
          {item.frase && <small>{item.frase}</small>}
        </span>
        {chamada ? (
          <span className={`ilha-bt${chamada.principal ? ' ilha-bt-pri' : ''}`}>{chamada.texto}</span>
        ) : (
          <Icone nome="desce" tamanho={15} className="ilha-item-ir" />
        )}
      </button>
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

/** Uma conta PRO na coluna "Uso das contas": "Pessoal · Claude", e por limite o nome, o numero, a barra e quando zera. */
function LinhaCota({ perfil, vista }: { perfil: PerfilComConta; vista: VistaUso | null }): React.JSX.Element {
  const aba = abaDaConta(perfil)
  return (
    <li className={`ilha-cota${vista?.velho ? ' uso-velho' : ''}`} data-cota={perfil.id}>
      <div className="ilha-cota-nome">
        <span>
          {aba.nome} · {aba.provedor}
        </span>
        <small>{vista ? vista.visto : 'sem uso ainda'}</small>
      </div>
      {!vista && <small className="ilha-cota-vazia">Abra um agente desta conta para ver o uso.</small>}
      {vista?.barras.map((b) => (
        <div key={b.nome} className="ilha-cota-limite">
          <div>
            <span>{b.nome}</span>
            <b className={`uso-numero uso-numero-${b.nivel}`}>{b.usado}%</b>
          </div>
          <span className="ilha-cota-barra">
            <span className={`uso-cheio uso-${b.nivel}`} style={{ width: `${b.usado}%` }} />
          </span>
          {b.zeraTexto && <small>{b.zeraTexto}</small>}
        </div>
      ))}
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
  const pro = useContasPro(perfis)
  const perfil = (id: string): PerfilComConta | undefined => perfis.find((p) => p.id === id)
  return (
    <div className="ilha-painel" role="dialog" aria-label="O que cada quadro está fazendo">
      <Coluna titulo="Esperando você" icone="pergunta" classe="ilha-col-esp" vazio="Ninguém esperando" vazia={itens.esperando.length === 0}>
        {itens.esperando.map((i) => (
          <Item key={i.quadroId} item={i} perfil={perfil(i.perfilId)} chamada={{ texto: 'Responder', principal: true }} aoIr={aoIr} />
        ))}
      </Coluna>
      <Coluna titulo="Trabalhando" icone="gira" classe="ilha-col-trab" vazio="Ninguém trabalhando" vazia={itens.trabalhando.length === 0}>
        {itens.trabalhando.map((i) => (
          <Item key={i.quadroId} item={i} perfil={perfil(i.perfilId)} aoIr={aoIr} />
        ))}
      </Coluna>
      <Coluna titulo="Prontos" icone="ok" classe="ilha-col-ok" vazio="Nada pronto para ver" vazia={itens.prontos.length === 0}>
        {itens.prontos.map((i) => (
          <Item
            key={i.quadroId}
            item={i}
            perfil={perfil(i.perfilId)}
            {...(i.dormindo ? {} : { chamada: { texto: 'Ver' } })}
            aoIr={aoIr}
          />
        ))}
      </Coluna>
      <Coluna titulo="Uso das contas" icone="pessoas" classe="ilha-col-uso" vazio="Nenhuma conta logada" vazia={pro.length === 0}>
        {pro.map(({ perfil: p, vista }) => (
          <LinhaCota key={p.id} perfil={p} vista={vista} />
        ))}
      </Coluna>
    </div>
  )
}

/** O centro do topo: cada metade so existe se estiver na tela (Fatia 54). */
export function Ilha(p: Props): React.JSX.Element | null {
  const naTela = useNaTela()
  const [contadores, uso] = [naTela('contadores'), naTela('uso')]
  if (!contadores && !uso) return null
  return (
    <div className="topo-ilha-caixa" data-sobre-lousa>
      {contadores && <Contadores {...p} />}
      {uso && <TagUsoPro contas={p.contas} />}
    </div>
  )
}

function Contadores({ contas, quadros, repos, ligacoes }: Props): React.JSX.Element {
  const mapa = useMapaAtencao()
  const [painel, setPainel] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  const fecharPainel = useCallback(() => setPainel(false), [])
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

  return (
    <div className="topo-contadores" ref={caixa}>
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
