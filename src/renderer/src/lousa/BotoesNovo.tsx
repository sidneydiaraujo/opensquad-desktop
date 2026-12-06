import type { TipoQuadro } from '../../../shared/model'

/** Os botoes da janela "Novo quadro". Do bloco (T40.4): so agente, porque a linha e a tarefa sao de agente. */
export function BotoesAbrir(p: { desligado: boolean; doBloco?: boolean; aoAbrir(tipo: TipoQuadro): void }): React.JSX.Element {
  return (
    <div className="novo-botoes">
      <button className="botao-principal" disabled={p.desligado} onClick={() => p.aoAbrir('agente')}>
        {p.doBloco ? 'Abrir agente ↵' : 'Abrir agente'}
      </button>
      {!p.doBloco && (
        <button className="botao-pequeno" disabled={p.desligado} onClick={() => p.aoAbrir('terminal')}>
          Abrir terminal
        </button>
      )}
    </div>
  )
}

/** Do bloco (T40.4): diz o que a janela vai fazer; a conta continua a vista para o usuario conferir. */
export function TituloDoBloco({ doBloco }: { doBloco?: boolean }): React.JSX.Element | null {
  return doBloco ? <p className="novo-titulo">Abrir agente com este bloco</p> : null
}
