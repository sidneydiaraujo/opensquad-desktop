// Secao Atualizacao (F9a, foto ajustes-atualizacao.png): a versao e a atualizacao pronta, com os mesmos dados e a
// mesma acao do topo/AvisoAtualizacao.tsx (app:atualizacao, app:atualizacaoMudou, app:instalarAtualizacao).
// Nao ha canal para "procurar agora" nem para "ver o que muda": so o que o main ja avisa.
import { useEffect, useState } from 'react'
import { mensagemDe } from '../componentes/erro'

interface Props {
  /** Numero da versao instalada (ex. 0.4.20); vazio enquanto o main nao respondeu. */
  versao: string
}

export function SecaoAtualizacao({ versao }: Props): React.JSX.Element {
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

  const instalar = (): void => {
    setErro(null)
    setInstalando(true)
    window.lousa.app.instalarAtualizacao().catch((e: unknown) => {
      setErro(mensagemDe(e))
      setInstalando(false)
    })
  }
  const atual = versao ? `Você está na versão ${versao}.` : 'Versão em leitura…'
  return (
    <div className="config-atualizacao" role="status">
      <p>
        {atual} {pronta ? `A ${pronta.versao} já está pronta para instalar.` : 'Nenhuma versão nova pronta.'}
      </p>
      {pronta && (
        <>
          <div className="config-acoes">
            <button type="button" className="config-botao config-botao-pri" disabled={instalando} onClick={instalar}>
              {instalando ? 'Instalando…' : 'Instalar agora'}
            </button>
          </div>
          <p className="config-dica">
            Instala sozinha quando ninguém mexer no PC por 10 min e nenhum agente estiver trabalhando. A lousa e as
            conversas voltam depois.
          </p>
        </>
      )}
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </div>
  )
}
