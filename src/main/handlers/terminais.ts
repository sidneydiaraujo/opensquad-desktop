import { app } from 'electron'
import { z } from 'zod'
import { IPC } from '../../shared/ipc'
import { IPC_PREPARO } from '../../shared/preparo'
import { semClaudeNaRodada } from '../cenario'
import type { Contexto } from '../contexto'
import { handle } from '../ipc'
import { prepararKanban } from '../kanban/disco'
import { ARQUIVO_KANBAN } from '../kanban/kanban'
import { montarAmbiente } from '../perfis/ambiente'
import { conversaPrincipal } from '../agentes/codex/arquivos'
import { discoDoCodex } from '../montar/codex'
import { acharSessao } from '../quadros/sessoes'
import { resolverAlvo } from '../terminais/alvo'
import { shellDoAgente } from '../terminais/comandos'
import { ehDigitacao } from '../time/repasse'

const Tamanho = { cols: z.number().int().min(2).max(500), rows: z.number().int().min(2).max(500) }
const Alvo = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('login'), perfilId: z.string().min(1) }),
  z.object({ tipo: z.literal('quadro'), quadroId: z.string().min(1) }),
])
const Abrir = z.object({ alvo: Alvo, ...Tamanho })
const Escrever = z.object({ terminalId: z.string().min(1), dados: z.string().max(1_000_000) })
const Redimensionar = z.object({ terminalId: z.string().min(1), ...Tamanho })

type Servicos = Pick<Contexto, 'terminais' | 'perfis' | 'quadros' | 'repos' | 'agentes' | 'repasse' | 'vigia' | 'mcp' | 'codex' | 'saida' | 'preparo'>

/** `mexeu`: o Sidney digitou num quadro (a hibernacao recomeca a contar, R3.13). */
export function registrarHandlersTerminais(
  servicos: Servicos,
  mexeu: (quadroId: string) => void = () => undefined,
  seguirKanban: (arquivo: string) => void = () => undefined, // o rastreador do kanban ao vivo (Fatia 47)
): void {
  const { terminais, perfis, quadros, repos, agentes, repasse, vigia, mcp, codex, saida, preparo } = servicos
  const home = app.getPath('home')
  const dados = app.getPath('userData') // login do gh de quem tem GitHub proprio (D42)
  // so numa prova com a opcao sem-claude: o agente abre sem o claude.exe de verdade
  const semClaude = semClaudeNaRodada(process.argv, app.isPackaged)
  handle(IPC.terminaisAbrir, Abrir, ({ alvo, cols, rows }) => {
    // abrir o terminal de um agente hibernado e acorda-lo (R3.13): a tela so monta o terminal no clique
    if (alvo.tipo === 'quadro') quadros.dormir(alvo.quadroId, false)
    const r = resolverAlvo(alvo, {
      home,
      obterPerfil: (id) => perfis.obter(id),
      obterQuadro: (id) => quadros.comSessao(id),
      obterRepo: (id) => repos.obter(id),
      existeSessao: (configDir, sessaoId) => acharSessao(configDir, sessaoId) !== null,
      sessaoCodex: (home, sessaoId) => conversaPrincipal(home, sessaoId, discoDoCodex),
      // linha de status do agente (T17.2): grava o settings em <userData>\agentes
      settingsDoAgente: (quadroId, somenteLeitura, lembrete) => agentes.preparar(quadroId, somenteLeitura, lembrete),
      // a ferramenta de criar colegas (A19): url e chave do servidor do Mãozinha, so neste PC
      mcpDoQuadro: (quadroId) => {
        const config = mcp.configDo(quadroId)
        return config ? agentes.prepararMcp(quadroId, config) : null
      },
      // KANBAN.md do projeto (D52): criado quando um agente abre, a regra vai para o Claude
      // T48.2: o Codex recebe url e chave (a chave vai no ambiente do terminal, nunca na linha de comando)
      mcpCodexDoQuadro: (quadroId) => mcp.enderecoDo(quadroId),
      kanbanDoQuadro: (quadro) =>
        prepararKanban(quadro, (id) => repos.obter(id), {
          aoCriar: (repoId) => vigia.avisarAgora(repoId, [ARQUIVO_KANBAN]),
          aoSeguir: seguirKanban,
        }),
    })
    saida.despejar(r.terminalId) // o que esta no historico nao chega de novo
    const doAgente = alvo.tipo === 'quadro' && !semClaude && r.comandoInicial ? shellDoAgente(r.comandoInicial) : null
    const { bufferInicial, jaEstavaAberto } = terminais.abrir({
      terminalId: r.terminalId,
      cwd: r.cwd,
      env: { ...montarAmbiente(r.perfil, process.env, dados), ...r.ambienteExtra, ...doAgente?.env },
      cols,
      rows,
      shell: doAgente?.shell ?? r.shell,
      status: alvo.tipo === 'quadro',
    })
    if (doAgente && !jaEstavaAberto) preparo.comecar(r.terminalId, r.perfil.provedor, r.cwd, { cols, rows })
    // T48.4: o Codex nao tem ganchos; a vigia le o arquivo da conversa dele (abrir de novo o mesmo terminal: nada muda)
    if (r.codex && !codex.acompanhando(r.terminalId)) codex.acompanhar(r.terminalId, { home: r.codex.home, cwd: r.cwd, sessaoId: r.codex.sessaoId })
    return { terminalId: r.terminalId, bufferInicial, aviso: terminais.aviso(r.terminalId), preparo: preparo.fase(r.terminalId) }
  })
  handle(IPC.terminaisFecharLogin, z.object({ perfilId: z.string().min(1) }), ({ perfilId }) =>
    terminais.fechar(`login:${perfilId}`),
  )
  handle(IPC.terminaisEscrever, Escrever, ({ terminalId, dados }) => {
    // so a tela chega aqui: digitacao do Sidney zera o freio do time (T30.1)
    const digitou = ehDigitacao(dados)
    if (digitou) {
      repasse.digitou(terminalId)
      mexeu(terminalId)
    }
    if (preparo.segurar(terminalId, dados, digitou)) return
    terminais.escrever(terminalId, dados)
  })
  handle(IPC_PREPARO.mostrar, z.object({ terminalId: z.string().min(1) }), ({ terminalId }) => preparo.mostrar(terminalId))
  handle(IPC.terminaisRedimensionar, Redimensionar, ({ terminalId, cols, rows }) => {
    preparo.redimensionar(terminalId, cols, rows)
    terminais.redimensionar(terminalId, cols, rows)
  })
}
