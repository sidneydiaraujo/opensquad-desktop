import { useEffect, useRef, useState, type JSX } from 'react'
import { tituloDoFrame, type DocumentoBlocos } from '../../../../shared/blocos'
import { contem } from '../../../../shared/blocos/geometria'
import { Caixa, fecharJanela } from './CaixaJanela'
import { pintarFrame } from './pintar'

const png = (tela: HTMLCanvasElement): Promise<Blob | null> => new Promise((r) => tela.toBlob(r, 'image/png'))
/** O nome do arquivo no Windows nao aceita estes. */
const nomeDeArquivo = (titulo: string): string => `${titulo.replace(/[\\/:*?"<>|]/g, ' ').trim() || 'frame'}.png`

/** Um frame como PNG (Fatia 53): copiar ou baixar, com ou sem fundo. */
export function JanelaImagem({ doc, frameId, avisar }: { doc: DocumentoBlocos; frameId?: string; avisar(t: string): void }): JSX.Element | null {
  const frame = doc.blocos.find((b) => b.id === frameId)
  const [fundo, setFundo] = useState(true)
  const [tela, setTela] = useState<HTMLCanvasElement | null>(null)
  const previa = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!frame || frame.tipo !== 'frame') return
    const feita = pintarFrame(frame, doc.blocos.filter((b) => b.id !== frame.id && contem(frame.caixa, b.caixa)), doc.conectores, fundo)
    previa.current?.replaceChildren(feita)
    setTela(feita)
  }, [frame, doc, fundo])
  if (!frame || frame.tipo !== 'frame') return null

  const copiar = async (): Promise<void> => {
    const dados = tela && (await png(tela))
    const foi = !!dados && (await window.lousa.blocos.copiarImagem(new Uint8Array(await dados.arrayBuffer())).catch(() => false))
    avisar(foi ? 'Imagem copiada. É só colar no chat, no documento ou no e-mail.' : 'Não deu para copiar a imagem. Use Baixar.')
    if (foi) fecharJanela()
  }
  const baixar = async (): Promise<void> => {
    const dados = tela && (await png(tela))
    if (!dados) return avisar('Não deu para montar a imagem deste frame.')
    const url = URL.createObjectURL(dados)
    const a = document.createElement('a')
    a.href = url
    a.download = nomeDeArquivo(tituloDoFrame(frame))
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }
  return (
    <Caixa titulo="Frame como imagem" classe="larga">
      <div className="imagem-previa" ref={previa} />
      <footer>
        <span>{tela ? `${tela.width} × ${tela.height} px` : ''}</span>
        <button type="button" aria-pressed={!fundo} onClick={() => setFundo(!fundo)}>Sem fundo</button>
        <button type="button" onClick={fecharJanela}>Fechar</button>
        <button type="button" onClick={() => void baixar()}>Baixar</button>
        <button type="button" className="principal" onClick={() => void copiar()}>Copiar</button>
      </footer>
    </Caixa>
  )
}
