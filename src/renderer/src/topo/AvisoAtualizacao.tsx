// Versao nova pronta na pasta deste PC (D69): o Mãozinha instala sozinho quando o PC fica parado; o
// botao instala na hora (o app fecha e volta na versao nova). Na ilha da direita (F7): um icone com um
// ponto; o clique abre o recado com o botao.
import { useEffect, useRef, useState } from 'react'
import { Icone } from '../componentes/Icone'
import { mensagemDe } from '../componentes/erro'
import { useFecharFora } from '../componentes/useFecharFora'

export function AvisoAtualizacao(): React.JSX.Element | null {
  const [pronta, setPronta] = useState<{ versao: string } | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [instalando, setInstalando] = useState(false)
  const [aberto, setAberto] = useState(false)
  const caixa = useRef<HTMLSpanElement>(null)
  useFecharFora(aberto, caixa, () => setAberto(false))

  useEffect(() => {
    let ativo = true
    window.lousa.app
      .atualizacao()
      .then((p) => ativo && setPronta(p))
      .catch(() => undefined)
    const parar = window.lousa.app.aoAtualizacao(setPronta)
    return () => {
      ativo = false
      parar()
    }
  }, [])

  if (!pronta) return null
  const instalar = (): void => {
    setErro(null)
    setInstalando(true)
    window.lousa.app.instalarAtualizacao().catch((e: unknown) => {
      setErro(mensagemDe(e))
      setInstalando(false)
    })
  }
  const dica =
    'Instala sozinha quando ninguém mexer no PC por 10 min e nenhum agente estiver trabalhando. A lousa e as conversas voltam depois.'
  return (
    <span className="topo-atualizacao" role="status" ref={caixa}>
      <button
        className="ilha-bt-ic ilha-rel"
        title={`Versão ${pronta.versao} pronta`}
        aria-expanded={aberto}
        onClick={() => setAberto((a) => !a)}
      >
        <Icone nome="baixa" />
        <span className="ilha-ponto-novo" aria-hidden="true" />
        <span className="topo-leitor">{pronta.versao} pronta</span>
      </button>
      {aberto && (
        <div className="ilha-pop ilha-pop-atualizacao" role="dialog" aria-label="Versão nova">
          <h3>Versão {pronta.versao} pronta</h3>
          <p>{erro ?? 'Instala quando o PC ficar parado.'}</p>
          <p className="ilha-dica">{dica}</p>
          <div className="ilha-pop-acoes">
            <button className="ilha-bt ilha-bt-pri" disabled={instalando} onClick={instalar}>
              <Icone nome="reinicia" tamanho={15} />
              {instalando ? 'Instalando…' : 'Instalar agora'}
            </button>
          </div>
        </div>
      )}
    </span>
  )
}
