// Estado `provedor-novo` (CG-B, D92): um OpenCode falso no PATH e um ambiente "sujo" para o app herdar.
// - O `opencode.cmd` da pasta falso-opencode (dentro da saida da rodada) chama o falso-opencode.mjs com o node de quem
//   roda a prova. A pasta entra na FRENTE do PATH do rodar.mjs, que o app herda: o OpenCode de verdade, se houver,
//   nunca roda, e o app acha o "programa instalado" como acharia o de verdade.
// - O ambiente sujo (HOME, CODEX_HOME, CLAUDE_CONFIG_DIR, as quatro XDG, chaves) e herdado pelo app: o terminal de
//   qualquer conta so pode ver o que o `montarAmbiente()` entrega, nunca isto.
// - A conta de prova ("Prova OC") nasce pelo botao Nova conta, que cria a pasta vazia `~\.opencode-prova-oc` no HOME
//   (e o que o app faz de verdade). Ao sair, o rodar.mjs apaga essa pasta se continuar vazia (nunca o que tiver dentro).
import { mkdirSync, rmdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const AQUI = dirname(fileURLToPath(import.meta.url))

export const NOME_DA_CONTA = 'Prova OC'
const PASTA_DA_CONTA = join(homedir(), '.opencode-prova-oc')

/** O que o app herda e nao pode repassar a conta nenhuma. */
export const AMBIENTE_SUJO = {
  HOME: 'C:\\prova-casa-falsa',
  CODEX_HOME: 'C:\\prova-codex-errado',
  CLAUDE_CONFIG_DIR: 'C:\\prova-claude-errado',
  XDG_CONFIG_HOME: 'C:\\prova-xdg-errado\\config',
  XDG_DATA_HOME: 'C:\\prova-xdg-errado\\data',
  XDG_CACHE_HOME: 'C:\\prova-xdg-errado\\cache',
  XDG_STATE_HOME: 'C:\\prova-xdg-errado\\state',
  OPENAI_API_KEY: 'vazou',
  OPENCODE_API_KEY: 'vazou',
}

export function prepararProvedorNovo(saida) {
  const pasta = join(saida, 'falso-opencode')
  mkdirSync(pasta, { recursive: true })
  writeFileSync(join(pasta, 'opencode.cmd'), `@echo off\r\n"${process.execPath}" "${join(AQUI, 'falso-opencode.mjs')}" %*\r\n`)
  process.env.PATH = `${pasta};${process.env.PATH ?? ''}`
  Object.assign(process.env, AMBIENTE_SUJO)
  process.on('exit', () => {
    try {
      rmdirSync(PASTA_DA_CONTA) // so apaga se estiver vazia
    } catch {
      /* nao existe ou tem coisa dentro: fica como esta */
    }
  })
  return { falsoOpenCode: pasta, nomeDaConta: NOME_DA_CONTA, pastaDaConta: PASTA_DA_CONTA, ambienteSujo: AMBIENTE_SUJO }
}
