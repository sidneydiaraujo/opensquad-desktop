import { Icone } from '../componentes/Icone'

/** O rodape da janela "Novo quadro": a dica a esquerda, "Cancelar" e a acao principal a direita. */
export function RodapeNovo(p: { desligado: boolean; doBloco?: boolean; rotuloAbrir?: string; aoCancelar(): void; aoAbrir(): void }): React.JSX.Element {
  return (
    <footer className="novo-rodape">
      <span className="novo-dica">Enter abre · Esc cancela</span>
      <div className="novo-botoes">
        <button type="button" className="botao-pequeno" onClick={p.aoCancelar}>
          Cancelar
        </button>
        {/* do bloco (T40.4): a janela so abre agente, e diz isso */}
        <button type="button" className="botao-principal" disabled={p.desligado} onClick={p.aoAbrir}>
          {p.rotuloAbrir ?? (p.doBloco ? 'Abrir agente' : 'Abrir quadro')}
        </button>
      </div>
    </footer>
  )
}

/** O cabecalho: o titulo (do bloco, T40.4, diz o que a janela vai fazer; a conta fica a vista para conferir) e o "×". */
export function CabecaNovo(p: { doBloco?: boolean; aoFechar(): void }): React.JSX.Element {
  return (
    <header className="novo-cabeca">
      <h2 className="novo-titulo">{p.doBloco ? 'Abrir agente com este bloco' : 'Novo quadro'}</h2>
      <button type="button" className="botao-fechar" aria-label="Fechar" onClick={p.aoFechar}>
        <Icone nome="x" tamanho={16} />
      </button>
    </header>
  )
}
