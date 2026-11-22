// Versao nova pronta na pasta deste PC (D69): o Mãozinha instala sozinho quando o PC fica parado; o
// botao instala na hora (o app fecha e volta na versao nova).
import { useEffect, useState } from 'react'
import { mensagemDe } from '../componentes/erro'

export function AvisoAtualizacao(): React.JSX.Element | null {
  const [pronta, setPronta] = useState<{ versao: string } | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [instalando, setInstalando] = useState(false)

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
  return (
    <span
      className="topo-atualizacao"
      role="status"
      title="Instala sozinha quando ninguém mexer no PC por 10 min e nenhum agente estiver trabalhando. A lousa e as conversas voltam depois."
    >
      {erro ?? `${pronta.versao} pronta · instala quando o PC ficar parado`}
      <button className="botao-pequeno" disabled={instalando} onClick={instalar}>
        {instalando ? 'Instalando…' : 'Instalar agora'}
      </button>
    </span>
  )
}
