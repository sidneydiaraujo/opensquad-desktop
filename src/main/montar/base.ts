// Base do contexto (R4.20): estado salvo, contas, pastas, copias, quadros, terminais e arquivos.
// Nada aqui conhece agentes nem time: o estado do agente que o terminal le sai pela tomada
// `estadoDoAgente`, ligada no fim da montagem (contexto.ts).
import { app } from 'electron'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { IPC } from '../../shared/ipc'
import type { AvisoAgente, Perfil, StatusConta } from '../../shared/model'
import { discoReal, listarSemTravar, mudouEm, observarReal } from '../arquivos/disco'
import { ProcuradorDeCitados } from '../arquivos/citados'
import { IndiceArquivos } from '../arquivos/indice'
import { ServicoArquivos } from '../arquivos/servico'
import { VigiaArquivos } from '../arquivos/vigia'
import { rodarGitReal } from '../copias/git'
import { lerStatusCodex, localizarCodex } from '../perfis/contaCodex'
import { ServicoCopias } from '../copias/servico'
import { criarArmazem, type Armazem } from '../estado/armazem'
import { log } from '../log'
import { montarAmbiente } from '../perfis/ambiente'
import { executarReal, lerStatusConta, localizarClaude } from '../perfis/conta'
import { depsReais, detectarPerfis, pathDoProcesso } from '../perfis/detectar'
import { ServicoPerfis } from '../perfis/servico'
import { CicloDosQuadros } from '../quadros/ciclo'
import { ServicoQuadros } from '../quadros/servico'
import { copiarSessao } from '../quadros/sessoes'
import { ServicoRepos } from '../repos/servico'
import { rodarReal, temClaudeDentro } from '../terminais/filhos'
import { LoteDeSaida } from '../terminais/lote'
import { IPC_PREPARO } from '../../shared/preparo'
import { PreparoDosAgentes } from '../terminais/preparo'
import { ServicoTerminais } from '../terminais/servico'
import { spawnReal } from '../terminais/spawnReal'
import { enviarParaJanelas } from './janelas'
import { Tomada } from './tomada'
import type { AcessoBlocos } from '../mcp/blocos/ferramentas'

export type AoEstado = (terminalId: string, aviso: AvisoAgente) => void

export interface Base {
  armazem: Armazem
  perfis: ServicoPerfis
  repos: ServicoRepos
  quadros: ServicoQuadros
  terminais: ServicoTerminais
  /** A saida dos terminais vai para a tela em lotes (Fatia 50). */
  saida: LoteDeSaida
  /** Quem abre agora: responde a confianca da pasta e avisa a tela (Fatia 51). */
  preparo: PreparoDosAgentes
  arquivos: ServicoArquivos
  vigia: VigiaArquivos
  /** Lista de arquivos de cada pasta, feita sem travar o main (Fatia 50): Ctrl+K e links do terminal. */
  indice: IndiceArquivos
  citados: ProcuradorDeCitados
  /** Quem esquece o quadro quando ele sai, reabre ou dorme (R4.18): os servicos se inscrevem no fim. */
  ciclo: CicloDosQuadros
  /** Quem recebe o estado do agente (R4.19), ligado depois de montar agentes e time. */
  estadoDoAgente: Tomada<{ aoEstado: AoEstado }>
  /** Quem limpa os blocos quando um quadro sai do estado (T39.1), ligado depois de registrar os blocos. */
  tirouQuadro: Tomada<{ aoTirarQuadro(): void }>
  /** A lousa para as ferramentas do agente (T42.4), ligada quando o arquivo dos blocos termina de ler. */
  portaBlocos: Tomada<AcessoBlocos>
  esperar(ms: number): Promise<void>
  /** O claude.exe ainda roda no terminal do quadro? Ele nao avisa quando sai (D39). */
  temClaude(quadroId: string): Promise<boolean>
}

async function lerContaReal(perfil: Perfil, home: string): Promise<StatusConta> {
  if (perfil.provedor === 'codex') {
    // T48.1: so logado ou nao, pelo proprio Codex (`codex login status`); o Mãozinha nunca le o auth.json
    return lerStatusCodex(localizarCodex(pathDoProcesso(), existsSync), montarAmbiente(perfil, process.env), executarReal)
  }
  const exe = localizarClaude(home, pathDoProcesso(), existsSync)
  return lerStatusConta(exe, montarAmbiente(perfil, process.env), executarReal)
}

function ehPasta(caminho: string): boolean {
  try {
    return statSync(caminho).isDirectory()
  } catch {
    return false
  }
}

/** Pergunta ao Windows se o PowerShell do quadro tem um claude.exe filho (terminais/filhos.ts). */
function temClaudeEm(terminais: ServicoTerminais): (quadroId: string) => Promise<boolean> {
  return async (id) => {
    const pid = terminais.pid(id)
    return pid !== null && temClaudeDentro(pid, rodarReal)
  }
}

function criarTerminais(estadoDoAgente: Base['estadoDoAgente'], saida: LoteDeSaida, preparo: () => PreparoDosAgentes): ServicoTerminais {
  return new ServicoTerminais(spawnReal, {
    aoDados: (terminalId, dados) => {
      preparo().aoDados(terminalId, dados)
      saida.anotar(terminalId, dados)
    },
    aoSair: (terminalId, codigo) => {
      saida.despejar(terminalId)
      preparo().mostrar(terminalId)
      log('info', `terminal saiu: ${terminalId} (código ${codigo})`)
      enviarParaJanelas(IPC.terminaisSaiu, { terminalId, codigo })
    },
    aoEstado: (terminalId, aviso) => estadoDoAgente.usar().aoEstado(terminalId, aviso),
  })
}

export function montarBase(): Base {
  const home = app.getPath('home')
  const ciclo = new CicloDosQuadros((nome, id, erro) => log('warn', `${nome} não esqueceu o quadro ${id}`, erro))
  const estadoDoAgente = new Tomada<{ aoEstado: AoEstado }>('o estado do agente')
  const tirouQuadro = new Tomada<{ aoTirarQuadro(): void }>('a limpeza das linhas dos blocos')
  const portaBlocos = new Tomada<AcessoBlocos>('a lousa para os agentes')
  // sem a tomada ligada (ainda montando) nada a limpar: o carregar dos blocos limpa de qualquer jeito
  const aoTirarQuadro = (): void => (tirouQuadro.ligada ? tirouQuadro.usar().aoTirarQuadro() : undefined)
  const armazem = criarArmazem(join(app.getPath('userData'), 'estado.json'))
  const perfis = new ServicoPerfis({
    armazem,
    detectar: (ajustes) => detectarPerfis(depsReais(home), ajustes),
    lerConta: (perfil) => lerContaReal(perfil, home),
    home,
    criarPasta: (caminho) => mkdirSync(caminho, { recursive: true }),
  })
  const esperar = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))
  const saida = new LoteDeSaida((terminalId, dados) => enviarParaJanelas(IPC.terminaisDados, { terminalId, dados }))
  const terminais: ServicoTerminais = criarTerminais(estadoDoAgente, saida, () => preparo)
  const preparo = new PreparoDosAgentes({
    home,
    escrever: (id, dados) => terminais.escrever(id, dados),
    avisar: (terminalId, fase) => enviarParaJanelas(IPC_PREPARO.mudou, { terminalId, fase }),
    anotar: (mensagem) => log('info', mensagem),
  })
  const copias = new ServicoCopias({ git: rodarGitReal, existe: existsSync, esperar })
  // tirar o quadro (removido, pasta fechada, trocou de conta) e o momento `saiu` do ciclo
  const fecharTerminal = (id: string): void => ciclo.aconteceu('saiu', id)
  const repos = new ServicoRepos({ armazem, perfis, ehPasta, fecharTerminal, novoId: randomUUID, copias, aoTirarQuadro })
  const quadros = new ServicoQuadros({
    armazem,
    perfis,
    fecharTerminal,
    novoId: randomUUID,
    novaSessao: randomUUID,
    copiarSessao,
    esperar,
    copias,
    aoTirarQuadro,
  })
  const arquivos = new ServicoArquivos({ repos, ...discoReal })
  const indice = new IndiceArquivos(listarSemTravar)
  const citados = new ProcuradorDeCitados({
    repos: () => repos.listar(),
    home,
    // primeiro o disco sem travar (quase tudo que nao existe para aqui); so entao a conferencia de dentro da pasta
    existe: async (repoId, relativo) =>
      (await mudouEm(join(repos.obter(repoId).caminho, relativo))) !== null && arquivos.dentroEExiste(repoId, relativo),
    mudouEm: async (repo, relativo) => (await mudouEm(join(repo.caminho, relativo))) ?? 0,
    indice,
  })
  const vigia = new VigiaArquivos(observarReal, (repoId, caminhos) =>
    enviarParaJanelas(IPC.arquivosMudou, { repoId, caminhos }),
  )
  return { armazem, perfis, repos, quadros, terminais, saida, preparo, arquivos, vigia, indice, citados, ciclo, estadoDoAgente, tirouQuadro, portaBlocos, esperar, temClaude: temClaudeEm(terminais) }
}
