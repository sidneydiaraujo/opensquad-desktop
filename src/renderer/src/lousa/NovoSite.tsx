import type { QuadroSite, SiteId } from '../../../shared/model'
import '../estilos/novo-site.css'
import '../estilos/site.css'
import { chipsDoLogin } from './sites/apelido'
import { SITES_EM_ORDEM, SITES_NA_TELA } from './sites/sitesNaTela'
import type { EscolhaSite } from './sites/useEscolhaSite'
import { PassoNovo } from './NovoPasso'
import { estadoDoPasso } from './NovoRegras'

/** Um dos 9 cartoes da grade: o monograma, o nome e a linha cinza de como se entra. Escolha unica. */
function CartaoSite(p: { id: SiteId; marcado: boolean; aoMarcar(): void }): React.JSX.Element {
  const info = SITES_NA_TELA[p.id]
  return (
    <button type="button" role="radio" aria-checked={p.marcado} className="novo-cartao novo-site" data-site-id={p.id} onClick={p.aoMarcar}>
      <span className="novo-cartao-nome">
        <span className="site-mono" aria-hidden="true">
          {info.mono}
        </span>
        <strong className="novo-cartao-titulo">{info.nome}</strong>
      </span>
      <small>{info.dica}</small>
    </button>
  )
}

/** Passo 2: o apelido do login. Chips com os ja usados naquele site e um campo para um novo. */
function LoginDoSite({ escolha, sites, qual }: { escolha: EscolhaSite; sites: readonly QuadroSite[]; qual: SiteId }): React.JSX.Element {
  const chips = chipsDoLogin(sites, qual)
  return (
    <>
      <div className="novo-opcoes novo-chips" role="radiogroup" aria-label="Apelido do login">
        {chips.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={escolha.campo === '' && escolha.chip === c}
            className="pasta-escolha"
            onClick={() => escolha.marcarChip(c)}
          >
            <strong>{c}</strong>
          </button>
        ))}
      </div>
      <input
        className="novo-apelido"
        type="text"
        value={escolha.campo}
        placeholder="Outro apelido"
        aria-label="Outro apelido"
        maxLength={30}
        spellCheck={false}
        autoComplete="off"
        onChange={(e) => escolha.digitar(e.target.value)}
      />
      <p className="novo-dica-login">Mesmo apelido, mesmo login. Para outra conta do mesmo site, use outro apelido.</p>
    </>
  )
}

/** A aba "Chat de IA": 1 · IA (grade 3x3) e 2 · Login (o apelido da sessao). */
export function NovoSite({ escolha, sites }: { escolha: EscolhaSite; sites: readonly QuadroSite[] }): React.JSX.Element {
  return (
    <>
      <PassoNovo n={1} estado={estadoDoPasso(1, escolha.passo)} titulo="IA">
        <div className="novo-sites" role="radiogroup" aria-label="IA">
          {SITES_EM_ORDEM.map((id) => (
            <CartaoSite key={id} id={id} marcado={escolha.qual === id} aoMarcar={() => escolha.escolher(id)} />
          ))}
        </div>
      </PassoNovo>
      <PassoNovo n={2} estado={estadoDoPasso(2, escolha.passo)} titulo="Login">
        {escolha.qual ? <LoginDoSite escolha={escolha} sites={sites} qual={escolha.qual} /> : <p className="novo-dica-login">Escolha a IA primeiro.</p>}
      </PassoNovo>
    </>
  )
}
