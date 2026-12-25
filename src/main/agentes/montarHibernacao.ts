// R3.13 (D62): liga a hibernacao ao app. Adormecer = salvar o quadro como dormindo, o momento
// `dormiu` do ciclo (fecha o terminal, o claude.exe sai junto, e esquece o painel e a notificacao;
// quadros/inscricoes.ts) e avisar a tela, que troca o terminal pela capa "Dormindo". Acordar e abrir o terminal de novo (handlers/terminais).
import { SILENCIO_DE_QUEM_PAROU_MS } from '../../shared/contratoClaude'
import { IPC } from '../../shared/ipc'
import type { Contexto } from '../contexto'
import { log } from '../log'
import { enviarParaJanelas } from '../montar/janelas'
import { Hibernacao, QUIETO_PARA_DORMIR_MS, VARREDURA_MS } from './hibernar'

type Servicos = Pick<
  Contexto,
  'quadros' | 'armazem' | 'terminais' | 'ajustes' | 'compactarSozinho' | 'temClaude' | 'ciclo'
>

/** Prova com a opcao `sono-rapido`: 3 s parado e uma passada por segundo; `semClaude` dispensa o claude.exe. */
export interface Ritmo {
  quietoMs: number
  varreduraMs: number
  exigirClaude: boolean
}

const CONFERIR_SILENCIO_MS = 10_000

export const RITMO_NORMAL: Ritmo = { quietoMs: QUIETO_PARA_DORMIR_MS, varreduraMs: VARREDURA_MS, exigirClaude: true }

export interface HibernacaoMontada {
  hibernacao: Hibernacao
  /** Poe um quadro para dormir ja: o relogio das 2 h e o botao do quadro (D112) passam por aqui. */
  adormecer(quadroId: string, porque: string): void
  parar(): void
}

export function montarHibernacao(s: Servicos, ritmo: Ritmo = RITMO_NORMAL): HibernacaoMontada {
  const adormecer = (id: string, porque: string): void => {
    s.quadros.dormir(id, true)
    s.ciclo.aconteceu('dormiu', id)
    enviarParaJanelas(IPC.agentesDormiu, { quadroId: id })
    log('info', `quadro dormiu (${porque}): ${id}`)
  }
  const hibernacao = new Hibernacao(
    {
      agentesAbertos: () => {
        const ligacoes = s.armazem.carregar().ligacoes ?? []
        return s.quadros
          .listar()
          .filter((q) => q.tipo === 'agente' && q.sessaoId && s.terminais.estaAberto(q.id))
          .map((q) => ({ id: q.id, ligado: ligacoes.some((l) => l.de === q.id || l.para === q.id) }))
      },
      aviso: (id) => s.terminais.aviso(id),
      // as mensagens da fila sao do time (ja fora pela linha) ou o /compact (segurando)
      ocupado: (id) => s.ajustes.pendente(id) || s.compactarSozinho.segurando(id),
      temClaude: (id) => (ritmo.exigirClaude ? s.temClaude(id) : Promise.resolve(true)),
      agora: Date.now,
      adormecer: (id) => adormecer(id, `parado havia ${Math.round(ritmo.quietoMs / 60000)} min`),
    },
    ritmo.quietoMs,
  )
  const relogio = setInterval(() => {
    hibernacao.varrer().catch((e: unknown) => log('warn', 'a hibernação dos agentes falhou numa passada', e))
  }, ritmo.varreduraMs)
  relogio.unref()
  // D63: o agente interrompido com Esc ou Ctrl+C nao avisa; quieto com "trabalhando" e porque parou
  const silencio = setInterval(() => {
    for (const id of s.terminais.conferirSilencio(SILENCIO_DE_QUEM_PAROU_MS)) log('info', `agente quieto marcado como parado: ${id}`)
  }, CONFERIR_SILENCIO_MS)
  silencio.unref()
  return {
    hibernacao,
    adormecer,
    parar: () => {
      clearInterval(relogio)
      clearInterval(silencio)
    },
  }
}
