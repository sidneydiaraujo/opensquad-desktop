// Canais dos agentes (T17.2, D24): o painel que a linha de status de cada agente conta, o
// compactar da conversa (T18.1), o modelo e o esforco do quadro (T19.1) e o uso de cada conta,
// que vem dos mesmos paineis (T20.1).
import { readFileSync, statSync } from 'node:fs'
import { z } from 'zod'
import { IPC } from '../../shared/ipc'
import { IPC_CODEX } from '../../shared/ipcCodex'
import { ESFORCOS, ESFORCOS_CODEX, FORMATO_MODELO_CODEX, MODELOS, type ModeloCodex } from '../../shared/model'
import { ModelosCodex } from '../agentes/codex/modelos'
import type { Contexto } from '../contexto'
import { handle } from '../ipc'

const DoQuadro = z.object({ quadroId: z.string().min(1).max(80) })
// so valores da lista: o texto que vai para o terminal e montado no main a partir deles
const Ajustar = DoQuadro.extend({
  mudanca: z
    .object({
      modelo: z.enum(MODELOS).optional(),
      esforco: z.enum(ESFORCOS).optional(),
      kanban: z.boolean().optional(),
      celular: z.boolean().optional(),
      modeloCodex: z.string().regex(FORMATO_MODELO_CODEX).optional(),
      esforcoCodex: z.enum(ESFORCOS_CODEX).optional(),
    })
    .refine((m) => Object.values(m).some((v) => v !== undefined), 'Nada para mudar'),
})

// a escolha de compactar sozinho (A17): limite de 10 a 90% em passos da engrenagem
const PrefCompactar = z.object({ ligado: z.boolean(), limite: z.number().int().min(10).max(90) })

type Servicos = Pick<
  Contexto,
  'agentes' | 'quadros' | 'perfis' | 'ajustes' | 'usos' | 'repasse' | 'compactarSozinho' | 'compactarAgora'
>

// so le o models_cache.json da conta (T48.7); nunca escreve na pasta dela
const modelosCodex = new ModelosCodex({
  estado: (caminho) => {
    try {
      const st = statSync(caminho)
      return { mudou: st.mtimeMs, tamanho: st.size }
    } catch {
      return null
    }
  },
  ler: (caminho) => readFileSync(caminho, 'utf8'),
})

export function registrarHandlersAgentes(s: Servicos): void {
  const { agentes, quadros, perfis, ajustes, usos, repasse, compactarSozinho, compactarAgora } = s
  // a conta vem do quadro salvo, nunca da tela
  const modelosDoQuadro = (quadroId: string): ModeloCodex[] => {
    const perfil = perfis.obter(quadros.obter(quadroId).perfilId)
    return perfil.provedor === 'codex' ? modelosCodex.daConta(perfil.configDir) : []
  }
  handle(IPC_CODEX.modelos, DoQuadro, ({ quadroId }) => modelosDoQuadro(quadroId))
  handle(IPC.perfisUso, z.undefined(), () => usos.todos(Date.now()))
  // guarda no quadro (vale na proxima abertura) e, com o agente aberto e parado, reabre ele com o
  // modelo novo na mesma conversa (D49: o /model gravaria o padrao da conta toda). O kanban (A24)
  // e o celular (A33) tambem: vao na linha de comando, entao so valem reabrindo. O esforco sozinho troca ao
  // vivo, ate trabalhando (D70)
  handle(IPC.agentesAjustar, Ajustar, ({ quadroId, mudanca }) => {
    // o modelo do Codex tem de estar na lista da conta (se ela ja tem a lista)
    const lista = mudanca.modeloCodex ? modelosDoQuadro(quadroId) : []
    if (lista.length > 0 && !lista.some((m) => m.id === mudanca.modeloCodex)) throw new Error('Modelo desconhecido')
    quadros.ajustar(quadroId, mudanca)
    return ajustes.pedir(quadroId, mudanca)
  })
  handle(IPC.agentesUltimoPainel, DoQuadro, ({ quadroId }) => agentes.ultimo(quadroId))
  // a tela manda so o id; o texto e fixo e o main confere se o agente esta parado
  handle(IPC.agentesCompactar, DoQuadro, async ({ quadroId }) => {
    await compactarAgora(quadroId)
    // o resumo do /compact nao e trabalho para passar ao colega (A17)
    repasse.aoDigitar(quadroId, 'compactar')
  })
  handle(IPC.agentesPrefCompactar, PrefCompactar, (pref) => compactarSozinho.definir(pref))
}
