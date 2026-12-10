// Acha as contas de Claude Code, Codex e OpenCode que ja existem no PC (T1.2).
// Regra pura: tudo que toca o disco entra por DepsDeteccao.
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { EstadoSalvo, Perfil, Provedor } from '../../shared/model'

export interface DepsDeteccao {
  home: string // USERPROFILE
  listarPastas(caminho: string): string[] // nomes das subpastas diretas
  existe(caminho: string): boolean // arquivo ou pasta existe
  /** O `opencode` esta instalado? A conta padrao do OpenCode so existe com ele (D92). Ausente = nao. */
  temOpenCode?(): boolean
}

export const PALETA = ['#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ef4444'] as const

interface Familia {
  provedor: Provedor
  padrao: RegExp
  marcadores: string[]
  idPadrao: string
  nomePadrao: string
  id(sufixo: string): string
  nome(sufixo: string): string
  /**
   * Conta padrao que nao nasce de uma pasta no HOME (OpenCode: roda sem variavel, os dados ficam onde ele quiser).
   * Devolve a pasta que a tela mostra, ou null quando a conta padrao nao existe neste PC.
   */
  padraoSemPasta?(deps: DepsDeteccao): string | null
}

const maiuscula = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

const FAMILIAS: Familia[] = [
  {
    provedor: 'claude',
    padrao: /^\.claude(-[a-z0-9][a-z0-9-]*)?$/i,
    marcadores: ['settings.json', '.credentials.json', 'projects'],
    idPadrao: 'principal',
    nomePadrao: 'Principal',
    id: (s) => s,
    nome: maiuscula,
  },
  {
    provedor: 'codex',
    padrao: /^\.codex(-[a-z0-9][a-z0-9-]*)?$/i,
    marcadores: ['auth.json', 'config.toml', 'sessions'],
    idPadrao: 'cx:padrao',
    nomePadrao: 'Codex',
    id: (s) => `cx:${s}`,
    nome: (s) => `Codex ${maiuscula(s)}`,
  },
  {
    // sem marcador: o OpenCode nao tem login nem arquivo de conta; so vale a pasta que o app criou (`criada`)
    provedor: 'opencode',
    padrao: /^\.opencode(-[a-z0-9][a-z0-9-]*)?$/i,
    marcadores: [],
    idPadrao: 'oc:padrao',
    nomePadrao: 'OpenCode',
    id: (s) => `oc:${s}`,
    nome: (s) => `OpenCode ${maiuscula(s)}`,
    padraoSemPasta: (deps) => (deps.temOpenCode?.() ? join(deps.home, '.config', 'opencode') : null),
  },
]

type Ajustes = EstadoSalvo['perfis']

/** A pasta <HOME>/<sufixo> (o projeto da conta), quando existe: sugestao de raiz. */
function raizesDaConta(deps: DepsDeteccao, sufixo: string | null): string[] {
  const raiz = sufixo === null ? null : join(deps.home, sufixo)
  return raiz !== null && deps.existe(raiz) ? [raiz] : []
}

/** Uma pasta do HOME vira conta se tem marcador de conta ou se o proprio app a criou; senao, null. */
function perfilDaPasta(deps: DepsDeteccao, ajustes: Ajustes, familia: Familia, pasta: string): Omit<Perfil, 'cor'> | null {
  const m = familia.padrao.exec(pasta)
  if (!m) return null
  const sufixo = m[1] ? m[1].slice(1).toLowerCase() : null
  if (sufixo === null && familia.padraoSemPasta) return null // `~/.opencode` solta no HOME nao e conta
  const id = sufixo === null ? familia.idPadrao : familia.id(sufixo)
  const configDir = join(deps.home, pasta)
  const temMarcador = familia.marcadores.some((nome) => deps.existe(join(configDir, nome)))
  if (!temMarcador && ajustes[id]?.criada !== true) return null
  return {
    id,
    provedor: familia.provedor,
    nome: sufixo === null ? familia.nomePadrao : familia.nome(sufixo),
    configDir,
    ehPadrao: sufixo === null,
    raizes: raizesDaConta(deps, sufixo),
  }
}

function perfisDaFamilia(deps: DepsDeteccao, ajustes: Ajustes, familia: Familia): Omit<Perfil, 'cor'>[] {
  const achados = deps.listarPastas(deps.home).flatMap((pasta) => perfilDaPasta(deps, ajustes, familia, pasta) ?? [])
  const semPasta = familia.padraoSemPasta?.(deps)
  if (semPasta) {
    achados.push({ id: familia.idPadrao, provedor: familia.provedor, nome: familia.nomePadrao, configDir: semPasta, ehPadrao: true, raizes: [] })
  }
  // padrao primeiro, depois os outros em ordem alfabetica do id
  return achados.sort((a, b) => {
    if (a.ehPadrao !== b.ehPadrao) return a.ehPadrao ? -1 : 1
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
  })
}

/** Os ajustes opcionais que so entram quando existem (git D42, pasta livre D65, compartilhado D68). */
function opcionais(ajuste: Ajustes[string] | undefined): Pick<Perfil, 'git' | 'pastaLivre' | 'compartilhado' | 'tipoPlano'> {
  const { git, pastaLivre, compartilhado, tipoPlano } = ajuste ?? {}
  return {
    ...(git ? { git } : {}),
    ...(pastaLivre ? { pastaLivre } : {}),
    ...(compartilhado ? { compartilhado } : {}),
    ...(tipoPlano ? { tipoPlano } : {}),
  }
}

export function detectarPerfis(deps: DepsDeteccao, ajustes: Ajustes): Perfil[] {
  const todos = FAMILIAS.flatMap((familia) => perfisDaFamilia(deps, ajustes, familia))
  return todos.map((p, posicao) => {
    const ajuste = ajustes[p.id]
    return {
      ...p,
      nome: ajuste?.nome ?? p.nome,
      cor: ajuste?.cor ?? PALETA[posicao % PALETA.length] ?? PALETA[0],
      raizes: ajuste?.raizes ?? p.raizes,
      ...opcionais(ajuste),
    }
  })
}

/** Nomes que o `npm install -g opencode-ai` deixa numa pasta do PATH (o .cmd e o que o PowerShell acha). */
const EXECUTAVEIS_OPENCODE = ['opencode.cmd', 'opencode.exe', 'opencode.ps1', 'opencode'] as const

/** O `opencode` esta numa das pastas do PATH (`;`)? Puro: quem le o disco entra por `existe`. */
export function opencodeNoPath(path: string, existe: (caminho: string) => boolean): boolean {
  const pastas = path.split(';').filter((p) => p !== '')
  return pastas.some((pasta) => EXECUTAVEIS_OPENCODE.some((nome) => existe(join(pasta, nome))))
}

/** O PATH do processo (a chave pode ser `Path`); o terminal da conta recebe o mesmo PATH, entao e a mesma resposta. */
export function pathDoProcesso(): string {
  const chave = Object.keys(process.env).find((k) => k.toUpperCase() === 'PATH')
  return (chave && process.env[chave]) || ''
}

export function depsReais(home: string): DepsDeteccao {
  return {
    home,
    temOpenCode: () => opencodeNoPath(pathDoProcesso(), existsSync),
    listarPastas: (caminho) => {
      try {
        return readdirSync(caminho, { withFileTypes: true })
          .filter((e) => e.isDirectory())
          .map((e) => e.name)
      } catch {
        return []
      }
    },
    existe: (caminho) => existsSync(caminho),
  }
}
