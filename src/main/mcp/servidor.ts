// Servidor MCP do Mãozinha (A19, D56): HTTP so em 127.0.0.1, porta escolhida pelo Windows, uma
// chave por quadro. O agente recebe a url e a chave num arquivo em <userData>\agentes (o
// `--mcp-config`); nada vai para as pastas das contas. Quem pode falar: protocolo.conferirPedido.
import { randomBytes } from 'node:crypto'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { log } from '../log'
import { NOME_SERVIDOR, type Ferramentas } from './ferramentas'
import { conferirPedido, responderRpc } from './protocolo'

/** Pedido maior que isto nao e de criar colegas. */
const LIMITE_BYTES = 64 * 1024

/**
 * Prazo de cada chamada no Claude (campo `timeout` do servidor no --mcp-config, em ms; A27). Sem
 * ele o Claude corta a chamada HTTP em 60 s ("The operation timed out."): o agente achava que o
 * pedido tinha falhado enquanto o Sidney ainda ia clicar (ate 5 min) ou os colegas trabalhavam
 * (ate 4 min por espera). Fica acima dos dois.
 */
export const PRAZO_CHAMADA_MS = 6 * 60 * 1000

export interface DepsServidorMcp {
  versao: string
  /** As ferramentas para o quadro dono da chave. */
  ferramentas(quadroId: string): Ferramentas
}

export class ServidorMcp {
  private servidor: Server | null = null
  private porta = 0
  private readonly chaves = new Map<string, string>() // chave -> quadroId

  constructor(private readonly deps: DepsServidorMcp) {}

  iniciar(): Promise<void> {
    return new Promise((resolve, reject) => {
      // R1.3: erro inesperado responde 500 na hora, sem deixar o agente esperando nem promessa solta
      const s = createServer((req, res) =>
        this.atender(req, res).catch((e: unknown) => {
          log('warn', `servidor dos agentes falhou num pedido: ${e instanceof Error ? e.message : String(e)}`)
          if (!res.headersSent) res.writeHead(500)
          res.end()
        }),
      )
      s.on('error', reject)
      s.listen(0, '127.0.0.1', () => {
        this.porta = (s.address() as AddressInfo).port
        this.servidor = s
        log('info', `servidor do Mãozinha para os agentes em 127.0.0.1:${this.porta}`)
        resolve()
      })
    })
  }

  parar(): void {
    this.servidor?.close()
    this.servidor = null
    this.porta = 0
  }

  /** O conteudo do `--mcp-config` do quadro (a chave e a mesma enquanto o app roda); null = sem servidor. */
  configDo(quadroId: string): object | null {
    const endereco = this.enderecoDo(quadroId)
    if (!endereco) return null
    const servidor = {
      type: 'http',
      url: endereco.url,
      headers: { Authorization: `Bearer ${endereco.chave}` },
      timeout: PRAZO_CHAMADA_MS,
    }
    return { mcpServers: { [NOME_SERVIDOR]: servidor } }
  }

  /** Url e chave do quadro (a mesma enquanto o app roda); null = sem servidor. O Codex usa assim (T48.2). */
  enderecoDo(quadroId: string): { url: string; chave: string } | null {
    if (!this.porta) return null
    let chave = [...this.chaves].find(([, id]) => id === quadroId)?.[0]
    if (!chave) {
      chave = randomBytes(32).toString('hex')
      this.chaves.set(chave, quadroId)
    }
    return { url: `http://127.0.0.1:${this.porta}/mcp`, chave }
  }

  /** O quadro saiu da lousa: a chave dele nao vale mais. */
  esquecer(quadroId: string): void {
    for (const [chave, id] of this.chaves) if (id === quadroId) this.chaves.delete(chave)
  }

  private async atender(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const conferido = conferirPedido(
      {
        metodo: req.method ?? '',
        caminho: (req.url ?? '').split('?')[0] ?? '',
        host: req.headers.host,
        origem: req.headers.origin,
        autorizacao: req.headers.authorization,
      },
      this.porta,
      (chave) => this.chaves.get(chave),
    )
    if ('status' in conferido) return void res.writeHead(conferido.status).end()
    let corpo: unknown
    try {
      corpo = JSON.parse(await lerCorpo(req))
    } catch {
      return void res.writeHead(400).end()
    }
    const resposta = await responderRpc(corpo, this.deps.ferramentas(conferido.quadroId), this.deps.versao)
    if (resposta === null) return void res.writeHead(202).end()
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(resposta))
  }
}

function lerCorpo(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const partes: Buffer[] = []
    let total = 0
    req.on('data', (b: Buffer) => {
      total += b.length
      if (total > LIMITE_BYTES) {
        reject(new Error('grande demais'))
        req.destroy()
      } else partes.push(b)
    })
    req.on('end', () => resolve(Buffer.concat(partes).toString('utf8')))
    req.on('error', reject)
  })
}
