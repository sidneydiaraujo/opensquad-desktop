// As duas abas do Novo quadro (CG-D2b): "Terminal de IA" (agente ou terminal numa pasta, o de sempre) e "Chat de IA"
// (um site de IA numa janela do app, D91). Setas trocam de aba, como em qualquer lista de abas.
export type AbaNovo = 'terminal' | 'chat'

const ABAS: readonly { id: AbaNovo; nome: string }[] = [
  { id: 'terminal', nome: 'Terminal de IA' },
  { id: 'chat', nome: 'Chat de IA' },
]

export function AbasNovo({ aba, aoMudar }: { aba: AbaNovo; aoMudar(aba: AbaNovo): void }): React.JSX.Element {
  return (
    <div
      className="novo-abas"
      role="tablist"
      aria-label="O que abrir"
      onKeyDown={(e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
        e.preventDefault()
        aoMudar(aba === 'terminal' ? 'chat' : 'terminal')
      }}
    >
      {ABAS.map((a) => (
        <button
          key={a.id}
          type="button"
          role="tab"
          aria-selected={aba === a.id}
          tabIndex={aba === a.id ? 0 : -1}
          className="novo-aba"
          data-aba={a.id}
          onClick={() => aoMudar(a.id)}
        >
          {a.nome}
        </button>
      ))}
    </div>
  )
}
