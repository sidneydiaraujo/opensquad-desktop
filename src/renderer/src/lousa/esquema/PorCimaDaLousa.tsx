// O que a Fatia 53 abre por cima da lousa: busca, lista, atalhos, imagem, apresentacao e o aviso com botoes. Mora dentro
// do <ReactFlow> (usa a vista dele) e desenha no <body>, para nao ficar presa embaixo das barras.
import { useEffect, type JSX } from 'react'
import { createPortal } from 'react-dom'
import type { DocumentoBlocos } from '../../../../shared/blocos'
import { ATALHOS_PLANEJAR } from '../../config/atalhos'
import { Teclas } from '../../config/SecaoAtalhos'
import '../../estilos/esquema.css'
import { Apresentar } from './Apresentar'
import type { Base } from './base'
import { Busca } from './Busca'
import { Caixa, fecharJanela } from './CaixaJanela'
import { JanelaImagem } from './JanelaImagem'
import { JanelaLista } from './JanelaLista'
import { escolha, janela } from './janelas'
import { MenuPontaSolta } from './MenuPontaSolta'

function Atalhos(): JSX.Element {
  return (
    <Caixa titulo="Atalhos da lousa" classe="atalhos">
      <div className="atalhos-colunas">
        {ATALHOS_PLANEJAR.map((g) => (
          <dl key={g.titulo}>
            <dt>{g.titulo}</dt>
            {g.atalhos.map((a) => (
              <dd key={a.nome}><Teclas teclas={a.teclas} /> {a.nome}</dd>
            ))}
          </dl>
        ))}
      </div>
      <footer><button type="button" className="principal" onClick={fecharJanela}>Fechar</button></footer>
    </Caixa>
  )
}

const SOME_MS = 12_000

/** O aviso que pergunta (seta repetida): some sozinho ou no Esc. */
function Escolha(): JSX.Element | null {
  const e = escolha.useValor()
  useEffect(() => {
    if (!e) return
    const sair = (): void => escolha.por(null)
    const relogio = window.setTimeout(sair, SOME_MS)
    const esc = (t: KeyboardEvent): void => void (t.key === 'Escape' && sair())
    window.addEventListener('keydown', esc)
    return () => {
      window.clearTimeout(relogio)
      window.removeEventListener('keydown', esc)
    }
  }, [e])
  if (!e) return null
  return createPortal(
    <div className="escolha-aviso" role="status">
      <span>{e.texto}</span>
      {e.botoes.map((b) => (
        <button key={b.nome} type="button" onClick={() => (escolha.por(null), b.fazer())}>{b.nome}</button>
      ))}
    </div>,
    document.body,
  )
}

export function PorCimaDaLousa({ base, doc }: { base: Base; doc: DocumentoBlocos }): JSX.Element {
  const j = janela.useValor()
  return (
    <>
      <Escolha />
      <MenuPontaSolta base={base} doc={doc} />
      {j?.qual === 'atalhos' && <Atalhos />}
      {j?.qual === 'buscar' && <Busca base={base} doc={doc} />}
      {j?.qual === 'lista' && <JanelaLista base={base} texto={j.texto ?? ''} />}
      {j?.qual === 'imagem' && <JanelaImagem doc={doc} frameId={j.frameId} avisar={base.avisar} />}
      {j?.qual === 'apresentar' && <Apresentar base={base} doc={doc} frameId={j.frameId} />}
    </>
  )
}
