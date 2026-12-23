// O que rodar no terminal para cada provedor (T2.3). \r = Enter.
import { ESFORCOS, MODELOS, type Esforco, type Modelo, type Provedor } from '../../shared/model'
import { FORMATO_SESSAO } from '../quadros/sessoes'
import { comandoCodex, type EscolhasCodex, type McpCodex } from './codex'

/** Conversa do quadro (T6.1): `existe` = o Claude ja gravou algo com esse id nesta conta. */
export interface SessaoAgente {
  id: string
  existe: boolean
}

/**
 * Texto literal no PowerShell: aspas simples, e a aspa simples de dentro dobrada. R1.1: o
 * PowerShell tambem fecha o texto em ‘ ’ ‚ ‛ (provado em 07/11/2026: o resto virava comando); elas
 * viram a aspa reta antes de dobrar.
 */
export const literalPowerShell = (texto: string): string =>
  `'${texto.replace(/[‘’‚‛]/g, "'").replace(/'/g, "''")}'`

/** O que mais vai na linha do Claude. `modelo` e `esforco` vem dos enums, nunca de texto livre. */
export interface ExtrasAgente {
  /** Arquivo da Lousa com a linha de status que conta o painel do agente (T17.2). */
  settings?: string
  modelo?: Modelo
  esforco?: Esforco
  /** Texto acrescentado as instrucoes do Claude (o kanban, D52); vira uma linha so. */
  regra?: string
  /** Arquivo da Lousa com o servidor de ferramentas do Mãozinha (A19: criar colegas). */
  mcp?: string
  /** Pastas que o Claude tambem enxerga (`--add-dir`): o repositorio compartilhado da conta (D68). */
  pastasExtras?: string[]
  /** Nome da sessao no app do Claude (`--remote-control`, A33): ligado, da para mandar prompt pelo celular. */
  celular?: string
  /** Codex (T48.2): o servidor do Mãozinha por `-c`; a chave vai na variavel do terminal, nunca aqui. */
  mcpCodex?: McpCodex
  /** Codex (T48.7): modelo e esforco do quadro. */
  codex?: EscolhasCodex
}

/** Nome no celular numa linha, sem aspas nem traco na frente (viraria opcao), ate 60 letras. */
export function nomeNoCelular(texto: string): string | null {
  // eslint-disable-next-line no-control-regex
  const limpo = texto.replace(/[\u0000-\u001f\u007f"“”]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s-]+/, '').trim()
  return limpo ? limpo.slice(0, 60).trim() : null
}

/**
 * Aspas duplas viram aspas tipograficas (A25): o PowerShell 5.1 nao as protege ao passar o texto
 * para o claude.exe, que cortava a regra ali e recebia o resto ("**Claude") como primeira mensagem.
 */
export function semAspasDuplas(texto: string): string {
  let abertas = false
  return texto.replace(/"/g, () => {
    abertas = !abertas
    return abertas ? '“' : '”'
  })
}

/** `--append-system-prompt` com a regra numa linha so; vazia, nada. */
function argumentoRegra(regra: string | undefined): string | null {
  // caractere de controle no meio viraria Enter: o resto da linha seria outro comando
  // eslint-disable-next-line no-control-regex
  const linha = regra?.replace(/[\u0000-\u001f\u007f]/g, ' ').trim()
  return linha ? `--append-system-prompt ${literalPowerShell(semAspasDuplas(linha))}` : null
}

/** Os arquivos da Lousa que o Claude le: a linha de status (T17.2) e a ferramenta de colegas (A19). */
function argumentosDeArquivo(extras: ExtrasAgente): string[] {
  const args: string[] = []
  if (extras.settings) args.push(`--settings ${literalPowerShell(extras.settings)}`)
  if (extras.mcp) args.push(`--mcp-config ${literalPowerShell(extras.mcp)}`)
  for (const pasta of extras.pastasExtras ?? []) args.push(`--add-dir ${literalPowerShell(pasta)}`)
  return args
}

/** O que o Sidney escolheu no cabecalho: modelo, esforco (T19.1) e celular (A33). */
function escolhasDoQuadro(extras: ExtrasAgente): string[] {
  const args: string[] = []
  if (extras.modelo && MODELOS.includes(extras.modelo)) args.push(`--model ${extras.modelo}`)
  if (extras.esforco && ESFORCOS.includes(extras.esforco)) args.push(`--effort ${extras.esforco}`)
  // sempre com nome: sem ele, o --remote-control tomaria o que viesse depois
  const celular = extras.celular === undefined ? null : nomeNoCelular(extras.celular)
  if (celular) args.push(`--remote-control ${literalPowerShell(celular)}`)
  return args
}

/** Com conversa: retoma se ja existe, senao abre uma nova com o id que o Lousa escolheu. */
export function comandoAgente(provedor: Provedor, sessao?: SessaoAgente, extras: ExtrasAgente = {}): string {
  // Codex (T48.2): regra e ferramentas por `-c`; retoma so conversa que existe na conta (T48.3); modelo e esforco do quadro (T48.7)
  if (provedor === 'codex') return `${comandoCodex(extras.regra, extras.mcpCodex, sessao?.existe ? sessao.id : undefined, extras.codex)}\r`
  const partes = ['claude', ...argumentosDeArquivo(extras), ...escolhasDoQuadro(extras)]
  const regra = argumentoRegra(extras.regra)
  if (regra) partes.push(regra)
  const base = partes.join(' ')
  if (!sessao || !FORMATO_SESSAO.test(sessao.id)) return `${base}\r`
  return sessao.existe ? `${base} --resume ${sessao.id}\r` : `${base} --session-id ${sessao.id}\r`
}

/** Variavel do terminal que leva a linha do agente; apagada antes de ele nascer, para nao passar adiante. */
export const VARIAVEL_ABRIR = 'MAOZINHA_ABRIR'

/**
 * Abre o agente sem digitar nada no PowerShell (Fatia 51): antes a linha inteira do comando, com as regras, ficava
 * escrita em azul no topo da conversa. O comando vai numa variavel (sem as aspas da linha de comando do Windows) e o
 * `-NoExit` deixa o PowerShell vivo quando o agente sai, como antes.
 */
export function shellDoAgente(comando: string): { shell: { arquivo: string; args: string[] }; env: Record<string, string> } {
  const abrir = `$c = $env:${VARIAVEL_ABRIR}; Remove-Item Env:${VARIAVEL_ABRIR}; Invoke-Expression $c`
  return {
    shell: { arquivo: 'powershell.exe', args: ['-NoLogo', '-NoExit', '-Command', abrir] },
    env: { [VARIAVEL_ABRIR]: comando.replace(/\r$/, '') },
  }
}

/** Marcador que o login escreve quando o programa (claude ou codex) nao esta instalado; a tela procura por ele. */
export const MARCADOR_SEM_PROGRAMA = 'LOUSA-SEM-PROGRAMA'

/**
 * O login roda direto no PowerShell (-Command), sem prompt nem eco do comando, e o shell
 * sai junto com ele (T6.4): a janela de login nao mostra o terminal, entao o codigo de
 * saida diz se deu certo e o "ver detalhes" mostra so o que o CLI escreveu.
 * Antes confere se o programa existe: sem ele o PowerShell daria erro, `$LASTEXITCODE` ficaria vazio e o
 * terminal sairia com 0. Sem o programa, escreve o marcador (montado por concatenacao, para nao aparecer no
 * eco do proprio comando) e sai com 127.
 */
export function shellLogin(provedor: Provedor): { arquivo: string; args: string[] } {
  const programa = provedor === 'claude' ? 'claude' : 'codex'
  const entrar = provedor === 'claude' ? 'claude auth login' : 'codex login'
  const marcador = `('${MARCADOR_SEM_PROGRAMA.slice(0, 10)}' + '${MARCADOR_SEM_PROGRAMA.slice(10)}')`
  const comando =
    `if (Get-Command ${programa} -ErrorAction SilentlyContinue) { ${entrar}; exit $LASTEXITCODE } ` +
    `else { Write-Output ${marcador}; exit 127 }`
  return { arquivo: 'powershell.exe', args: ['-NoLogo', '-NoProfile', '-Command', comando] }
}
