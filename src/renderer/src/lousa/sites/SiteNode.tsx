import type { NodeProps } from '@xyflow/react'
import { useRef } from 'react'
import { Luvinha } from '../../componentes/Luvinha'
import '../../estilos/alca.css'
import '../../estilos/cabecalho.css'
import '../../estilos/quadro-cabecalho.css'
import '../../estilos/quadro-estados.css'
import '../../estilos/quadro-moldura.css'
import '../../estilos/site.css'
import { AlcaDoQuadro } from '../QuadroNode'
import { CabecalhoSite } from './CabecalhoSite'
import { usePaginaDoSite } from './estadosDosSites'
import type { SiteNo } from './nosDeSites'
import { avisoDoCorpo } from './regrasSite'
import { SITES_NA_TELA } from './sitesNaTela'
import { useViewDoSite } from './useViewDoSite'

const LINHAS = [62, 78, 54, 70]

/** "Dormindo · clique para abrir": a pagina esta fechada; o clique a abre de novo (o `mostrar` do main acorda). */
function CorpoDormindo({ aoAcordar }: { aoAcordar(): void }): React.JSX.Element {
  return (
    <div className="quadro-dormindo nodrag" role="status" aria-label="Dormindo: a página está fechada para liberar memória.">
      <div className="quadro-dormindo-borrado" aria-hidden="true">
        {LINHAS.map((largura, i) => (
          <span key={i} style={{ width: `${largura}%` }} />
        ))}
      </div>
      <div className="quadro-dormindo-meio">
        <Luvinha tamanho={34} forma="fechada" respira={false} className="quadro-dormindo-mao" />
        <button className="quadro-dormindo-acordar site-acordar" onClick={aoAcordar}>
          Dormindo · clique para abrir
        </button>
      </div>
    </div>
  )
}

/**
 * Quadro de site na lousa (CG-D2b, D91): o cartao do quadro comum com um corpo vazio, e a pagina de verdade (uma
 * view do main) posta por cima dele por `useViewDoSite`. O Mãozinha nao le a pagina nem escreve nela. Arrastar e
 * pelo cabecalho: a pagina come o mouse no corpo.
 */
export function SiteNode({ data }: NodeProps<SiteNo>): React.JSX.Element {
  const { site, acoes } = data
  const info = SITES_NA_TELA[site.qual]
  const corpo = useRef<HTMLDivElement>(null)
  const pagina = usePaginaDoSite(site.id)
  const dormindo = !!site.dormindo
  const vista = useViewDoSite({ id: site.id, corpo, dormindo, aoAcordar: () => acoes.acordar(site.id) })
  const aviso = vista.motivo ? avisoDoCorpo(vista.motivo) : null
  return (
    <>
      <AlcaDoQuadro cor="var(--marca)" />
      <div className="quadro-cartao site-cartao" data-site={site.id} data-motivo={dormindo ? 'dormindo' : (vista.motivo ?? 'mostrando')}>
        <span className="quadro-conta site-aba" title={`Login "${site.conta}": o mesmo apelido no mesmo site é o mesmo login.`}>
          <span className="aba-mono aba-mono-vazia" aria-hidden="true">
            {site.conta.slice(0, 1).toUpperCase()}
          </span>
          <span className="aba-nome">{site.conta}</span>
          <span className="aba-provedor">login</span>
        </span>
        <div className="quadro-obj">
          <CabecalhoSite
            info={info}
            pagina={pagina}
            dormindo={dormindo}
            aoRecarregar={() => acoes.recarregar(site.id)}
            aoDormir={() => acoes.dormir(site.id)}
            aoFechar={() => acoes.remover(site.id)}
          />
          <div className="site-moldura">
            <div className="site-corpo" ref={corpo}>
              {dormindo ? (
                <CorpoDormindo aoAcordar={vista.acordar} />
              ) : vista.motivo === 'movendo' ? (
                // CG-D2c: a pagina some enquanto o quadro se move; no lugar dela, o monograma e o nome, apagados
                <div className="site-movendo" aria-hidden="true">
                  <span className="site-mono">{info.mono}</span>
                  <span className="site-movendo-nome">{info.nome}</span>
                </div>
              ) : (
                aviso && (
                  <p className="site-aviso" role="status">
                    {aviso}
                  </p>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
