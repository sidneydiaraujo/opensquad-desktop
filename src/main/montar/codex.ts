// A vigia dos agentes Codex (T48.4, D101) no app: le os arquivos de conversa da conta Codex uma vez por segundo e
// entrega o estado pelo mesmo caminho dos ganchos do Claude (selo, repasse, atualizar sozinho), o painel para a
// tela e os limites para o uso da conta. So leitura da pasta da conta; nunca o auth.json.
import { closeSync, openSync, readdirSync, readSync, statSync } from 'node:fs'
import { IPC } from '../../shared/ipc'
import type { UsoDasContas } from '../agentes/uso'
import { conversaMaisNova, FIM_LIDO, ultimoUso } from '../agentes/codex/uso'
import { VigiaCodex, type DiscoCodex } from '../agentes/codex/vigia'
import { log } from '../log'
import type { Base } from './base'
import { enviarParaJanelas } from './janelas'
import type { Tomada } from './tomada'

const PASSO_MS = 1000
/** O uso de cada conta Codex, lido da conversa mais nova dela (T48.6): ao abrir e de minuto em minuto. */
const USO_MS = 60_000
const USO_PRIMEIRO_MS = 3000

export const discoDoCodex: DiscoCodex = {
  listar: (pasta) => {
    try {
      return readdirSync(pasta)
    } catch {
      return []
    }
  },
  tamanho: (arquivo) => {
    try {
      return statSync(arquivo).size
    } catch {
      return null
    }
  },
  ler: (arquivo, inicio, fim) => {
    const buf = Buffer.alloc(Math.max(0, fim - inicio))
    const fd = openSync(arquivo, 'r')
    try {
      const lidos = readSync(fd, buf, 0, buf.length, inicio)
      return buf.subarray(0, lidos)
    } finally {
      closeSync(fd)
    }
  },
}

function contaDe(b: Base, quadroId: string): string | null {
  try {
    return b.quadros.obter(quadroId).perfilId
  } catch {
    return null
  }
}

export function montarVigiaCodex(b: Base, d: { usos: UsoDasContas; doTime: Tomada<{ aoPronto(quadroId: string): void }> }): VigiaCodex {
  const vigia = new VigiaCodex({
    disco: discoDoCodex,
    agora: Date.now,
    // o estado entra pelo mesmo caminho do gancho do Claude (D63)
    aoEstado: (id, lido) => b.terminais.anotarAviso(id, lido.aviso, lido.seEstiver),
    aoPainel: (quadroId, painel) => {
      enviarParaJanelas(IPC.agentesPainel, { quadroId, painel })
      b.preparo.pronto(quadroId)
      // o arquivo da conversa apareceu: o Codex esta pronto para a fila do time
      if (b.terminais.marcarPronto(quadroId)) d.doTime.usar().aoPronto(quadroId)
      const perfilId = contaDe(b, quadroId)
      const uso = perfilId ? d.usos.aoPainel(perfilId, painel) : null
      if (uso) enviarParaJanelas(IPC.perfisUsoMudou, uso)
    },
    aoSessao: (quadroId, sessaoId) => {
      try {
        b.quadros.anotarSessao(quadroId, sessaoId)
      } catch (e) {
        log('warn', `não guardou a conversa do Codex no quadro ${quadroId}`, e)
      }
    },
  })
  setInterval(() => vigia.passo(), PASSO_MS).unref()
  const lerUsos = (): void => lerUsosDoCodex(b, d.usos)
  setTimeout(lerUsos, USO_PRIMEIRO_MS).unref()
  setInterval(lerUsos, USO_MS).unref()
  return vigia
}

/** Para cada conta Codex do PC: o ultimo uso gravado na conversa mais nova dela vai para o topo (T48.6). */
function lerUsosDoCodex(b: Base, usos: UsoDasContas): void {
  for (const perfil of b.perfis.detectados()) {
    if (perfil.provedor !== 'codex') continue
    try {
      const arquivo = conversaMaisNova(perfil.configDir, discoDoCodex)
      const tamanho = arquivo ? discoDoCodex.tamanho(arquivo) : null
      if (!arquivo || tamanho === null) continue
      const texto = discoDoCodex.ler(arquivo, Math.max(0, tamanho - FIM_LIDO), tamanho).toString('utf8')
      const painel = ultimoUso(texto)
      const uso = painel ? usos.aoPainel(perfil.id, painel) : null
      if (uso) enviarParaJanelas(IPC.perfisUsoMudou, uso)
    } catch (e) {
      log('warn', `não leu o uso da conta Codex ${perfil.id}`, e)
    }
  }
}
