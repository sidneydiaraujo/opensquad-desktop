import type { PerfilComConta, Quadro } from '../../../shared/model'
import { mensagemDe } from '../componentes/erro'
import '../estilos/quadro-rodape.css'
import { porNaCaixa } from './escrever'
import { pedirAviso } from './foco'
import { PilulasProntas } from './MensagensProntas'
import { partesDoRodape } from './partesDoRodape'
import { useAtencao } from './useAtencao'
import { useMensagens } from './useMensagens'

interface Props {
  quadro: Quadro
  perfil: PerfilComConta | undefined
  /** Terminal encerrado ou dormindo: sem rodape (nao ha para quem escrever). */
  semTerminal: boolean
}

/** Leva o teclado para o terminal do quadro: o Enter seguinte ja vai para o agente. */
function focarTerminal(de: HTMLElement): void {
  de.closest('[data-quadro]')?.querySelector<HTMLTextAreaElement>('.xterm-helper-textarea')?.focus()
}

/**
 * Rodape do agente (F5b): so atalhos de um clique, "1. Sim"/"3. Não" no pedido de permissao ou as mensagens prontas.
 * Escrever e na caixa do proprio agente, dentro do terminal: o campo "Escrever para ..." que ficava aqui era uma segunda
 * caixa e saiu (D114). O que aparece e de `partesDoRodape`.
 */
export function RodapeQuadro({ quadro, perfil, semTerminal }: Props): React.JSX.Element | null {
  const aviso = useAtencao(quadro.id)?.aviso
  const { mensagens } = useMensagens()
  const partes = partesDoRodape({ tipo: quadro.tipo, provedor: perfil?.provedor, semTerminal, aviso, mensagens })
  if (!partes) return null
  const fazer = (acao: Promise<void>): void => {
    acao.catch((e: unknown) => pedirAviso(`Não escrevi em ${quadro.titulo}: ${mensagemDe(e)}`))
  }
  return (
    <footer className="rodape-quadro nodrag nowheel" onClick={(e) => focarTerminal(e.currentTarget)}>
      {partes.respostas.map((r) => (
        // a resposta e a tecla do menu do agente, sem Enter: apertar o numero ja escolhe
        <button key={r.teclas} className="rodape-pilula" onClick={() => fazer(window.lousa.terminais.escrever(quadro.id, r.teclas))}>
          {r.rotulo}
        </button>
      ))}
      <PilulasProntas mensagens={partes.prontas} desligadas={partes.desligadas} aoEscolher={(m) => fazer(porNaCaixa(quadro.id, m))} />
    </footer>
  )
}
