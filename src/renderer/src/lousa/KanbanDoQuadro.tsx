// O botao do kanban no cabecalho do quadro (A24, D58; Fatia 47, D97): clicar abre e fecha a etiqueta do kanban ao vivo
// (kanban/EtiquetaKanban). Ligar e desligar o kanban do agente mora no interruptor do cabecalho da etiqueta. O selo
// mostra quantos terminais pedem permissao ou fazem uma pergunta, mesmo com a etiqueta fechada.
import { Icone } from '../componentes/Icone'

export interface BotaoKanban {
  /** O kanban do agente esta ligado (cor da marca no botao). */
  ligado: boolean
  /** A etiqueta esta aberta (`aria-pressed`). */
  aberta: boolean
  /** Alertas a mostrar no selo; 0 = sem selo (com a etiqueta aberta ela mesma mostra os alertas). */
  avisos: number
  alternar(): void
}

export function KanbanDoQuadro({ ligado, aberta, avisos, alternar }: BotaoKanban): React.JSX.Element {
  const dica = aberta
    ? 'Fechar o kanban ao vivo deste agente.'
    : ligado
      ? 'Abrir o kanban ao vivo: os cards do agente andando pelas etapas.'
      : 'Abrir o kanban ao vivo. O kanban está desligado neste agente: ligue pelo interruptor da etiqueta.'
  return (
    <button
      className={`quadro-kanban nodrag${ligado ? ' quadro-kanban-ligado' : ''}${avisos > 0 ? ' tem-aviso' : ''}`}
      aria-label="Kanban ao vivo do quadro"
      aria-pressed={aberta}
      title={avisos > 0 ? `${dica}\n${avisos === 1 ? 'Um terminal pede' : `${avisos} terminais pedem`} a sua atenção.` : dica}
      onClick={alternar}
    >
      <Icone nome="kanban" tamanho={16} />
      {avisos > 0 && (
        <span className="kv-selo" aria-hidden="true">
          {avisos}
        </span>
      )}
    </button>
  )
}
