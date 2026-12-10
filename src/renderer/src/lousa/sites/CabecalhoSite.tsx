import { useEffect, useState } from 'react'
import { Icone } from '../../componentes/Icone'
import { BotaoFechar } from '../BotaoFechar'
import { fraseDaPagina, type PaginaSite } from './estadoSite'
import type { SiteNaTela } from './sitesNaTela'

/** Re-desenha quando o aviso do link vence (a frase volta ao titulo da pagina). */
function useAteVencer(instante: number | null): number {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    if (instante === null) return
    const falta = instante - Date.now()
    if (falta <= 0) return
    const t = window.setTimeout(() => setAgora(Date.now()), falta + 30)
    return () => window.clearTimeout(t)
  }, [instante])
  return Math.max(agora, Date.now())
}

interface Props {
  info: SiteNaTela
  pagina: PaginaSite
  dormindo: boolean
  aoRecarregar(): void
  aoDormir(): void
  aoFechar(): void
}

/**
 * O cabecalho do quadro de site, no estilo do quadro comum (arrastar por ele, titulo grande, a linha de baixo diz a
 * situacao da pagina, botoes em icone a direita). O apelido do login fica na aba que sai por cima do cartao (SiteNode).
 */
export function CabecalhoSite({ info, pagina, dormindo, aoRecarregar, aoDormir, aoFechar }: Props): React.JSX.Element {
  const agora = useAteVencer(pagina.foraAte)
  const frase = fraseDaPagina(pagina, agora, dormindo)
  return (
    <header className="cabecalho-quadro site-cabecalho" title="Arraste o quadro por aqui">
      <span className="site-mono" aria-hidden="true">
        {info.mono}
      </span>
      <div className="qh-nome">
        <b className="qh-titulo" title={info.nome}>
          {info.nome}
        </b>
        <span className="qh-sub">
          <span className={`site-situacao site-situacao-${frase.tom}`} title={frase.texto} role="status">
            {frase.texto}
          </span>
        </span>
      </div>
      <div className="qh-acoes">
        <button className="botao-acao nodrag" title="Recarregar a página" aria-label={`Recarregar ${info.nome}`} disabled={dormindo} onClick={aoRecarregar}>
          <Icone nome="reinicia" tamanho={16} />
        </button>
        <button className="botao-acao nodrag" title="Dormir: fecha a página e libera a memória" aria-label={`Dormir ${info.nome}`} disabled={dormindo} onClick={aoDormir}>
          <Icone nome="lua" tamanho={16} />
        </button>
        <BotaoFechar rotulo={info.nome} aoFechar={aoFechar} detalhe="A página fecha. O login deste apelido continua guardado." />
      </div>
    </header>
  )
}
