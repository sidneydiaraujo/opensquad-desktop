import { ehClaude, temLogin, type PerfilComConta } from '../../../shared/model'
import { SeloPlano } from '../componentes/SeloPlano'
import { useUsoConta } from '../topo/UsoConta'
import { classeDaBolinha } from '../topo/IconeConta'
import { abaDaConta } from './abaDaConta'
import { detalheDaConta } from './NovoRegras'

function CartaoConta(p: { perfil: PerfilComConta; marcada: boolean; aoMarcar(): void }): React.JSX.Element {
  const { perfil } = p
  const aba = abaDaConta(perfil)
  const vista = useUsoConta(perfil.id)
  const uso = ehClaude(perfil.provedor) ? vista : null
  const detalhe = detalheDaConta(aba.provedor, perfil.ehPadrao, uso?.barras[0]?.usado ?? null, !temLogin(perfil.provedor))
  return (
    <button
      type="button"
      role="radio"
      aria-checked={p.marcada}
      className="chip-escolha novo-cartao"
      data-conta={perfil.id}
      title={[perfil.nome, ...(uso?.linhas ?? [])].join('\n')}
      onClick={p.aoMarcar}
    >
      <span className="novo-cartao-nome">
        <span className={classeDaBolinha(aba.cheia)} data-letra={aba.letra} aria-hidden="true" />
        <strong className="novo-cartao-titulo">{aba.nome}</strong>
        <SeloPlano perfil={perfil} />
      </span>
      <small>{detalhe}</small>
    </button>
  )
}

/** Passo 1: as contas lado a lado, cada uma com o selo, o nome e o tipo (e o uso, quando ha). */
export function CartoesConta(p: { perfis: PerfilComConta[]; marcada: string; aoMarcar(id: string): void }): React.JSX.Element {
  return (
    <div className="novo-opcoes" role="radiogroup" aria-label="Conta">
      {p.perfis.map((perfil) => (
        <CartaoConta key={perfil.id} perfil={perfil} marcada={perfil.id === p.marcada} aoMarcar={() => p.aoMarcar(perfil.id)} />
      ))}
    </div>
  )
}
