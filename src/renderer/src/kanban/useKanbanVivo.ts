// O kanban ao vivo de um quadro (Fatia 47, D97): le o painel no main, le de novo quando o KANBAN.md muda (o evento so
// traz a chave do kanban, nunca um caminho), lembra se a etiqueta esta aberta e em que modo (preferencia, nunca
// localStorage) e diz quais terminais pedem permissao ou fazem uma pergunta (o selo do botao, mesmo com ela fechada).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PainelKanban } from '../../../shared/ipcKanban'
import type { Quadro } from '../../../shared/model'
import { useMapaAtencao } from '../lousa/useAtencao'
import type { BotaoKanban } from '../lousa/KanbanDoQuadro'
import { gravarPreferencia, lerPreferencia } from '../preferencias/loja'
import { CHAVE_KANBAN_VIVO, estadoDoQuadro, textoComEstado, type EstadoKanban } from './estadoKanban'
import { alertasDoPainel, type AlertaKanban } from './modelo'

export interface KanbanVivo {
  /** null ate a primeira resposta do main. */
  painel: PainelKanban | null
  estado: EstadoKanban
  mudar(parcial: Partial<EstadoKanban>): void
  alertas: AlertaKanban[]
  /** O kanban do agente esta ligado (a escolha do quadro, ou o que o main viu no projeto dos quadros antigos). */
  ligado: boolean
  recarregar(): void
}

export function useKanbanVivo(quadro: Quadro, ativo: boolean): KanbanVivo {
  const [painel, setPainel] = useState<PainelKanban | null>(null)
  const chave = useRef<string | null>(null)
  const sequencia = useRef(0)
  const quadroId = quadro.id

  const recarregar = useCallback(() => {
    if (!ativo || !window.lousa.kanban) return
    const minha = ++sequencia.current
    window.lousa.kanban
      .ler(quadroId)
      .then((novo) => {
        if (minha !== sequencia.current) return // chegou depois de uma resposta mais nova (ou o quadro saiu)
        chave.current = novo.chave
        setPainel(novo)
      })
      .catch(() => undefined) // sem painel a etiqueta mostra o mapa vazio; a proxima mudanca tenta de novo
  }, [ativo, quadroId])

  useEffect(() => {
    if (!ativo || !window.lousa.kanban) return // sem a ponte do main (versao antiga do preload) a etiqueta fica vazia
    recarregar()
    // sem kanban ainda (chave nula) qualquer aviso vale: o arquivo pode ter acabado de nascer
    const parar = window.lousa.kanban.aoMudar((avisada) => {
      if (chave.current === null || avisada === chave.current) recarregar()
    })
    const token = sequencia
    return () => {
      parar()
      token.current++
    }
  }, [ativo, recarregar, quadro.kanban])

  const [estado, setEstado] = useState<EstadoKanban>(() => estadoDoQuadro(lerPreferencia(CHAVE_KANBAN_VIVO), quadroId))
  const ultimo = useRef(estado)
  const mudar = useCallback(
    (parcial: Partial<EstadoKanban>) => {
      const novo = { ...ultimo.current, ...parcial }
      ultimo.current = novo
      setEstado(novo)
      gravarPreferencia(CHAVE_KANBAN_VIVO, textoComEstado(lerPreferencia(CHAVE_KANBAN_VIVO), quadroId, novo))
    },
    [quadroId],
  )

  const mapa = useMapaAtencao()
  const alertas = useMemo(
    () => (painel ? alertasDoPainel(painel, (id) => mapa.get(id)?.aviso) : []),
    [painel, mapa],
  )
  return { painel, estado, mudar, alertas, ligado: quadro.kanban ?? painel?.ligado ?? false, recarregar }
}

/** O que o no do quadro precisa do kanban: se o quadro usa, o estado todo e o botao do cabecalho (abre e fecha a etiqueta). */
export function useKanbanDoQuadro(
  quadro: Quadro,
  perfil: { provedor: string } | undefined,
  semTerminal: boolean,
  ampliado: boolean,
): {
  /** Desenha a etiqueta (no ampliado ela some: o cartao cresce sobre a lousa). */
  etiqueta: boolean
  kanban: KanbanVivo
  botao: BotaoKanban
} {
  // agente Claude ou Codex (T48.7) com o terminal aberto (a etiqueta e filha do no do quadro)
  const usa = quadro.tipo === 'agente' && perfil !== undefined && !semTerminal
  const kanban = useKanbanVivo(quadro, usa)
  const { aberta, modo } = kanban.estado
  const botao: BotaoKanban = {
    ligado: kanban.ligado,
    aberta,
    avisos: !aberta || modo === 'min' ? kanban.alertas.length : 0,
    alternar: () => kanban.mudar({ aberta: !aberta }),
  }
  return { etiqueta: usa && !ampliado, kanban, botao }
}
