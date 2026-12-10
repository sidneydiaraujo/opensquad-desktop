// Pecas das linhas de ajuste da janela de Configuracoes (F9b, fotos ajustes-terminal/agentes.png): a linha
// (rotulo e dica a esquerda, controle a direita), a escolha em segmentos, a chave liga/desliga e o valor
// com - e +. Estilo em config-ajustes.css.
import type { CSSProperties, ReactNode } from 'react'

/** Uma linha de ajuste: titulo e dica a esquerda, o controle a direita. */
export function Linha({ titulo, dica, children }: { titulo: string; dica?: string; children: ReactNode }): React.JSX.Element {
  return (
    <div className="config-linha">
      <div className="config-rotulo">
        <strong>{titulo}</strong>
        {dica && <small>{dica}</small>}
      </div>
      <div className="config-controle">{children}</div>
    </div>
  )
}

export interface OpcaoSegmento<T extends string> {
  valor: T
  rotulo: string
  /** So para a fonte: cada botao se mostra na propria letra. */
  estilo?: CSSProperties
}

/** Escolha de uma entre poucas opcoes, num grupo de botoes (radiogroup). */
export function Segmentos<T extends string>({
  rotulo,
  valor,
  opcoes,
  aoEscolher,
}: {
  rotulo: string
  valor: T
  opcoes: ReadonlyArray<OpcaoSegmento<T>>
  aoEscolher(valor: T): void
}): React.JSX.Element {
  return (
    <div className="config-segmentos" role="radiogroup" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button
          key={o.valor}
          type="button"
          role="radio"
          aria-checked={valor === o.valor}
          className="config-segmento"
          style={o.estilo}
          onClick={() => aoEscolher(o.valor)}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  )
}

/** Chave liga/desliga com o estado escrito ao lado ("Ligado"), como na foto. */
export function Chave({
  rotulo,
  ligada,
  aoMudar,
  textos = ['Ligado', 'Desligado'],
}: {
  rotulo: string
  ligada: boolean
  aoMudar(ligada: boolean): void
  textos?: readonly [string, string]
}): React.JSX.Element {
  return (
    <button type="button" role="switch" aria-checked={ligada} aria-label={rotulo} className="config-chave" onClick={() => aoMudar(!ligada)}>
      <span className="config-chave-trilho" aria-hidden="true">
        <span className="config-chave-bolinha" />
      </span>
      <span>{ligada ? textos[0] : textos[1]}</span>
    </button>
  )
}

export interface PropsPasso {
  rotulo: string
  texto: string
  /** null = no limite: o botao fica desligado */
  menos: (() => void) | null
  mais: (() => void) | null
}

/** Valor com - e +: o chip numerico da foto, mas com os botoes que mudam o numero. */
export function Passo({ rotulo, texto, menos, mais }: PropsPasso): React.JSX.Element {
  return (
    <span className="config-passo" role="group" aria-label={rotulo}>
      <button type="button" aria-label={`${rotulo} menor`} disabled={!menos} onClick={menos ?? undefined}>
        −
      </button>
      <output>{texto}</output>
      <button type="button" aria-label={`${rotulo} maior`} disabled={!mais} onClick={mais ?? undefined}>
        +
      </button>
    </span>
  )
}

/** O passo com o nome em cima (os limiares da foto: "Âmbar com" sobre "70%"). */
export function PassoComNome(props: PropsPasso): React.JSX.Element {
  return (
    <div className="config-campo">
      <span>{props.rotulo}</span>
      <Passo {...props} />
    </div>
  )
}
