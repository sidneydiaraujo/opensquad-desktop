// Mandar prompt pelo celular (A33, D71; janela na F15a): ligado, o agente abre com o Remote Control do Claude e
// aparece no app do Claude (aba Code) ou em claude.ai/code, com o nome "pasta · agente". A escolha
// fica no quadro e vai na linha de comando: o main reabre o agente na mesma conversa quando ele parar.
// O app nao tem QR nem servidor na rede: o botao do cabecalho abre esta janela, e a chave dentro dela liga e desliga.
import { useState } from 'react'
import { createPortal } from 'react-dom'
import type { Quadro, QuandoAjusta } from '../../../shared/model'
import { Chave } from '../config/Controles'
import '../config/config-ajustes.css'
import { mensagemDe } from '../componentes/erro'
import { Icone } from '../componentes/Icone'
import '../estilos/celular.css'
import { CabecaJanela, useEsc } from './PecasJanela'

const AVISO: Record<QuandoAjusta, string> = {
  agora: 'O agente reabriu na mesma conversa, já com a mudança.',
  aoVivo: 'Mudança aplicada.',
  quandoParar: 'Vale quando o agente parar: ele reabre na mesma conversa.',
  naAbertura: 'Vale na próxima abertura do agente.',
}

/** A janela "Abrir <nome> no celular": o cartao com o celular, o texto verdadeiro e a chave Ligado/Desligado. */
function JanelaCelular(p: {
  nome: string
  ligado: boolean
  aviso: string | null
  ocupado: boolean
  aoMudar(): void
  aoFechar(): void
}): React.JSX.Element {
  useEsc(p.aoFechar)
  return createPortal(
    <div className="janela-fundo" onMouseDown={(e) => e.target === e.currentTarget && p.aoFechar()}>
      <div className="janela janela-celular" role="dialog" aria-label="Celular do quadro">
        <CabecaJanela icone="cel" titulo={`Abrir ${p.nome} no celular`} aoFechar={p.aoFechar} />
        <div className="celular-corpo">
          <div className="celular-cartao" data-ligado={p.ligado}>
            <Icone nome="cel" tamanho={56} traco={1.25} />
            <span>Remote Control</span>
          </div>
          <div className="celular-texto">
            <p>
              Ligue o Remote Control do Claude. O agente aparece no app do Claude, aba Code, ou em claude.ai/code, com o
              nome <em>pasta · agente</em>, e você manda prompts de lá. Ele continua rodando aqui.
            </p>
            <div className="celular-chave">
              <span>Celular deste agente</span>
              <Chave rotulo="Ligar o celular" ligada={p.ligado} aoMudar={p.aoMudar} />
            </div>
            <p className="celular-nota" role="status">
              {p.ocupado ? 'Aplicando…' : (p.aviso ?? 'Vale quando o agente parar: ele reabre na mesma conversa.')}
            </p>
          </div>
        </div>
        <div className="rodape-janela">
          <div className="rodape-botoes">
            <button className="botao-principal" autoFocus onClick={p.aoFechar}>
              Pronto
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function CelularDoQuadro(p: {
  quadro: Quadro
  aoLigar(quadroId: string, ligado: boolean): Promise<QuandoAjusta>
}): React.JSX.Element {
  const ligado = p.quadro.celular === true
  const [aberta, setAberta] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)

  const alternar = (): void => {
    if (ocupado) return
    setOcupado(true)
    p.aoLigar(p.quadro.id, !ligado)
      .then((quando) => setAviso(AVISO[quando]))
      .catch((e: unknown) => setAviso(mensagemDe(e)))
      .finally(() => setOcupado(false))
  }

  const dica = ligado
    ? 'Celular ligado: abra o app do Claude (aba Code) ou claude.ai/code e escolha este agente para mandar prompts. Clique para ver ou desligar.'
    : 'Celular: o agente aparece no app do Claude (aba Code) e em claude.ai/code, e dá para mandar prompts de lá. Clique para ligar.'
  return (
    <>
      <button
        className={`quadro-celular nodrag${ligado ? ' quadro-celular-ligado' : ''}`}
        aria-label="Celular do quadro"
        aria-haspopup="dialog"
        aria-expanded={aberta}
        title={dica}
        onClick={() => {
          setAviso(null)
          setAberta(true)
        }}
      >
        <Icone nome="cel" tamanho={16} />
      </button>
      {aberta && (
        <JanelaCelular
          nome={p.quadro.titulo}
          ligado={ligado}
          aviso={aviso}
          ocupado={ocupado}
          aoMudar={alternar}
          aoFechar={() => setAberta(false)}
        />
      )}
    </>
  )
}
