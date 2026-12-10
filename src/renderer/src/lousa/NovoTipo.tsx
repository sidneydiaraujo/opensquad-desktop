import type { TipoQuadro } from '../../../shared/model'

/** Um cartao de escolha unica (Agente ou Terminal): titulo e a linha cinza embaixo. */
function CartaoTipo(p: { titulo: string; dica: string; marcado: boolean; aoMarcar(): void }): React.JSX.Element {
  return (
    <button type="button" role="radio" aria-checked={p.marcado} className="novo-cartao novo-tipo" onClick={p.aoMarcar}>
      <strong>{p.titulo}</strong>
      <small>{p.dica}</small>
    </button>
  )
}

/** "Em um ramo" (T10.4, D18): branch e pasta proprias para o quadro novo. A caixa de marcar fica dentro do cartao. */
function CartaoRamo(p: { marcada: boolean; sugerida: boolean; aceita: boolean; aoMudar(v: boolean): void }): React.JSX.Element {
  // R1.5: antes a caixa vinha marcada em pasta sem git e o Criar era recusado
  const dica = !p.aceita
    ? 'Só na pasta principal de um repositório git; esta não é.'
    : p.sugerida
      ? 'Já tem um quadro nesta pasta: assim um não mexe no trabalho do outro.'
      : 'cópia isolada do repositório'
  return (
    <label className="novo-cartao novo-copia" title="Uma cópia do repositório (git worktree) com uma branch só deste quadro">
      <input type="checkbox" checked={p.marcada} disabled={!p.aceita} onChange={(e) => p.aoMudar(e.target.checked)} />
      <strong>Em um ramo</strong>
      <small>{dica}</small>
    </label>
  )
}

/**
 * "Kanban do projeto" (A22): o agente segue o KANBAN.md do projeto. Ja vem marcada quando o projeto
 * tem um (o mesmo para todos os agentes dele); desmarcada, o agente abre sem kanban.
 */
function CartaoKanban(p: { marcada: boolean; existe: boolean; aoMudar(v: boolean): void }): React.JSX.Element {
  return (
    <label
      className="novo-cartao novo-copia novo-kanban"
      title="Um KANBAN.md por projeto, fora do git, que os agentes atualizam a cada etapa"
    >
      <input type="checkbox" checked={p.marcada} onChange={(e) => p.aoMudar(e.target.checked)} />
      <strong>Kanban do projeto (só agente)</strong>
      <small>
        {p.existe
          ? 'Este projeto já tem um KANBAN.md: o agente usa o mesmo.'
          : 'O agente cria um KANBAN.md e anota nele o andamento das tarefas.'}
      </small>
    </label>
  )
}

interface Props {
  /** Do bloco (T40.4): so agente; o Terminal nem aparece. */
  doBloco?: boolean
  /** "Claude Code", "Codex" ou "OpenCode": a IA da conta marcada. */
  ia: string
  tipo: TipoQuadro
  aoTipo(tipo: TipoQuadro): void
  /** null = sem cartao (pasta livre ou sem pasta: nao ha o que copiar). */
  ramo: { marcado: boolean; sugerido: boolean; aceita: boolean; aoMudar(v: boolean): void } | null
  /** null = sem cartao (sem destino para abrir). */
  kanban: { marcado: boolean; existe: boolean; aoMudar(v: boolean): void } | null
}

/** Passo 3: Agente e Terminal (um dos dois), "Em um ramo" e o Kanban (cada um liga ou desliga). */
export function TipoNovo(p: Props): React.JSX.Element {
  const { ramo, kanban } = p
  return (
    <>
      <div className="novo-opcoes">
        {/* Agente e Terminal sao escolha unica; o ramo e o kanban ligam e desligam, por isso ficam fora do grupo */}
        <div className="novo-grupo" role="radiogroup" aria-label="Tipo">
          <CartaoTipo titulo="Agente" dica={`${p.ia} nesta conta`} marcado={p.tipo === 'agente'} aoMarcar={() => p.aoTipo('agente')} />
          {!p.doBloco && (
            <CartaoTipo titulo="Terminal" dica="PowerShell, sem IA" marcado={p.tipo === 'terminal'} aoMarcar={() => p.aoTipo('terminal')} />
          )}
        </div>
        {ramo && <CartaoRamo marcada={ramo.marcado} sugerida={ramo.sugerido} aceita={ramo.aceita} aoMudar={ramo.aoMudar} />}
      </div>
      {kanban && <CartaoKanban marcada={kanban.marcado} existe={kanban.existe} aoMudar={kanban.aoMudar} />}
    </>
  )
}
