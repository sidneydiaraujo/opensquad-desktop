// A lua do cabecalho (D112): fecha o terminal agora para liberar memoria e processador; o quadro fica na lousa com o
// "Acordar". Pergunta antes so quando algo se perde (antesDeDormir.ts). O main avisa a tela pelo mesmo aviso da
// hibernacao de 2 h (aoDormir). Sem window.confirm, como no BotaoFechar.
import { useEffect, useState } from 'react'
import type { Quadro } from '../../../shared/model'
import { mensagemDe } from '../componentes/erro'
import { Icone } from '../componentes/Icone'
import { perguntaAntesDeDormir } from './antesDeDormir'
import { pedirAviso } from './foco'
import { useAtencao } from './useAtencao'

export function BotaoDormir({ quadro, rotulo }: { quadro: Quadro; rotulo: string }): React.JSX.Element {
  const aviso = useAtencao(quadro.id)?.aviso
  const [pergunta, setPergunta] = useState<string | null>(null)
  useEffect(() => {
    if (!pergunta) return
    const tecla = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setPergunta(null)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [pergunta])

  const dormir = (): void => {
    setPergunta(null)
    window.lousa.agentes.dormir(quadro.id).catch((e: unknown) => pedirAviso(`Não consegui pôr para dormir: ${mensagemDe(e)}`))
  }
  const clicar = (): void => {
    if (pergunta) return setPergunta(null)
    const nova = perguntaAntesDeDormir(quadro.tipo, aviso)
    if (nova) setPergunta(nova)
    else dormir()
  }
  return (
    <span className="fechar-caixa">
      <button
        className="botao-acao botao-dormir nodrag"
        title="Pôr para dormir: para o processamento e libera memória"
        aria-label={`Pôr ${rotulo} para dormir`}
        aria-expanded={pergunta !== null}
        onClick={clicar}
      >
        <Icone nome="lua" tamanho={16} />
      </button>
      {pergunta && (
        <span className="fechar-pergunta nodrag" role="dialog" aria-label="Pôr para dormir">
          <span>Pôr para dormir agora?</span>
          <small className="apagado">{pergunta}</small>
          <span className="fechar-botoes">
            <button className="botao-pequeno botao-principal" onClick={dormir}>
              Dormir
            </button>
            <button className="botao-pequeno" autoFocus onClick={() => setPergunta(null)}>
              Cancelar
            </button>
          </span>
        </span>
      )}
    </span>
  )
}
