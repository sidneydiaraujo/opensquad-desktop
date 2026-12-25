// Liga o atualizar sozinho (D69) ao Electron: a pasta %APPDATA%\lousa-ia\atualizacao, o tempo sem mexer
// no PC (powerMonitor), o estado dos agentes e os programas nos terminais comuns. So no app instalado,
// ou na prova `atualizar` (instalador de mentira, nada fecha).
import { app, powerMonitor } from 'electron'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { IPC } from '../../shared/ipc'
import { atualizarNaRodada } from '../cenario'
import type { Contexto } from '../contexto'
import { handle } from '../ipc'
import { log } from '../log'
import { enviarParaJanelas } from '../montar/janelas'
import { programasDentro, rodarReal } from '../terminais/filhos'
import { ARGUMENTOS_DO_INSTALADOR } from './regras'
import { Atualizador } from './servico'

const VARREDURA_MS = 2 * 60_000
const PRIMEIRA_MS = 30_000

function hashDe(arquivo: string): Promise<string | null> {
  if (!existsSync(arquivo)) return Promise.resolve(null)
  return new Promise((resolve) => {
    const h = createHash('sha256')
    createReadStream(arquivo)
      .on('data', (d) => h.update(d))
      .on('end', () => resolve(h.digest('hex')))
      .on('error', () => resolve(null))
  })
}

/** O instalador roda depois de o app fechar: PowerShell escondido espera 3 s e chama o exe em silencio. */
function chamarInstalador(instalador: string): void {
  const literal = `'${instalador.replace(/'/g, "''")}'`
  const comando = `Start-Sleep -Seconds 3; & ${literal} ${ARGUMENTOS_DO_INSTALADOR.join(' ')}`
  spawn('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', comando], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  }).unref()
  app.quit()
}

const PRAZO_ANTES_DE_SAIR_MS = 3000

/**
 * Liga o atualizador e os canais da tela; devolve o parar. Fora do instalador e da prova, so os canais.
 * `antesDeSair` (Fatia 46): grava as escolhas da tela e descarrega o armazenamento do navegador ANTES de chamar o
 * instalador, que derruba o app 3 s depois; com prazo, para um disco travado nao segurar a atualizacao.
 */
export function montarAtualizador(
  c: Pick<Contexto, 'quadros' | 'terminais'>,
  antesDeSair: () => Promise<void> = () => Promise.resolve(),
): () => void {
  const prova = atualizarNaRodada(process.argv, app.isPackaged)
  const ligado = app.isPackaged || prova !== null
  const pasta = join(app.getPath('userData'), 'atualizacao')
  const abertos = (tipo: 'agente' | 'terminal') => c.quadros.listar().filter((q) => q.tipo === tipo && c.terminais.estaAberto(q.id))
  const atualizador = new Atualizador({
    pasta,
    versaoAtual: app.getVersion(),
    ler: (arquivo) => (existsSync(arquivo) ? readFileSync(arquivo, 'utf8') : null),
    escrever: (arquivo, texto) => {
      mkdirSync(pasta, { recursive: true })
      writeFileSync(arquivo, texto)
    },
    apagar: (arquivo) => rmSync(arquivo, { force: true }),
    hash: hashDe,
    carimbo: (arquivo) => {
      const s = statSync(arquivo, { throwIfNoEntry: false })
      return s ? `${s.size}-${s.mtimeMs}` : null
    },
    semMexerMs: () => (prova ? Number.POSITIVE_INFINITY : powerMonitor.getSystemIdleTime() * 1000),
    estadosDosAgentes: () => abertos('agente').map((q) => c.terminais.aviso(q.id)?.estado ?? null),
    terminaisComPrograma: async () => {
      const pids = abertos('terminal').flatMap((q) => c.terminais.pid(q.id) ?? [])
      const contagens = await Promise.all(pids.map((pid) => programasDentro(pid, rodarReal)))
      return contagens.reduce((a, b) => a + b, 0)
    },
    agora: Date.now,
    instalar: (instalador) => {
      if (!prova) {
        const prazo = new Promise<void>((ok) => setTimeout(ok, PRAZO_ANTES_DE_SAIR_MS))
        void Promise.race([antesDeSair().catch(() => undefined), prazo]).then(() => chamarInstalador(instalador))
        return
      }
      writeFileSync(join(prova.saida, 'instalou.json'), JSON.stringify({ instalador, args: ARGUMENTOS_DO_INSTALADOR }))
    },
    avisar: (pronta) => enviarParaJanelas(IPC.appAtualizacaoMudou, pronta),
    log: (m) => log('info', m),
  })
  handle(IPC.appAtualizacao, z.undefined(), () => atualizador.pronta())
  handle(IPC.appInstalarAtualizacao, z.undefined(), () => atualizador.instalarAgora())
  if (!ligado) return () => undefined
  // na prova, so depois que o roteiro cria <saida>\pode-conferir (com o ping ja rodando no t1)
  const provaEsperando = (): boolean => prova !== null && !existsSync(join(prova.saida, 'pode-conferir'))
  const varrer = (): void => {
    if (provaEsperando()) return
    atualizador.varrer().catch((e: unknown) => log('warn', 'a conferência da atualização falhou', e))
  }
  const primeira = setTimeout(varrer, prova ? 3000 : PRIMEIRA_MS)
  const relogio = setInterval(varrer, prova ? 3000 : VARREDURA_MS)
  relogio.unref()
  return () => {
    clearTimeout(primeira)
    clearInterval(relogio)
  }
}
