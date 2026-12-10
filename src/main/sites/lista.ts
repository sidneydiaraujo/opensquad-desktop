// A lista fechada de sites que um quadro pode abrir (CG-D, D91). Mora no main: a tela so manda o `qual`.
// Qualquer endereco fora desta lista nao carrega no quadro. Puro (sem electron), com teste.
import type { SiteId } from '../../shared/model'

export interface InfoSite {
  nome: string
  /** Onde o quadro abre. */
  inicio: string
  /** O dominio e os subdominios dele (`auth.openai.com` vale para `openai.com`). So https. */
  dominios: string[]
}

// Dominios de login por provedor (decisao do Sidney: liberar o login Google). Sempre os hosts de login, nunca
// `google.com`, `microsoft.com`, `live.com`, `apple.com` ou `x.com` inteiros (abririam o dominio todo).
const LOGIN_GOOGLE = ['accounts.google.com', 'accounts.google.com.br', 'accounts.youtube.com', 'consent.google.com']
const LOGIN_MICROSOFT = ['login.live.com', 'login.microsoftonline.com', 'account.live.com']
const LOGIN_APPLE = ['appleid.apple.com']

export const SITES: Record<SiteId, InfoSite> = {
  chatgpt: {
    nome: 'ChatGPT',
    inicio: 'https://chatgpt.com/',
    dominios: ['chatgpt.com', 'openai.com', ...LOGIN_GOOGLE, ...LOGIN_MICROSOFT, ...LOGIN_APPLE],
  },
  deepseek: {
    nome: 'DeepSeek',
    inicio: 'https://chat.deepseek.com/',
    dominios: ['deepseek.com', ...LOGIN_GOOGLE],
  },
  gemini: {
    nome: 'Gemini',
    inicio: 'https://gemini.google.com/',
    dominios: ['gemini.google.com', ...LOGIN_GOOGLE],
  },
  claude: { nome: 'Claude', inicio: 'https://claude.ai/', dominios: ['claude.ai', ...LOGIN_GOOGLE] },
  copilot: {
    nome: 'Copilot',
    inicio: 'https://copilot.microsoft.com/',
    dominios: ['copilot.microsoft.com', ...LOGIN_MICROSOFT, ...LOGIN_GOOGLE, ...LOGIN_APPLE],
  },
  perplexity: {
    nome: 'Perplexity',
    inicio: 'https://www.perplexity.ai/',
    dominios: ['perplexity.ai', ...LOGIN_GOOGLE, ...LOGIN_APPLE],
  },
  grok: { nome: 'Grok', inicio: 'https://grok.com/', dominios: ['grok.com', 'x.ai', ...LOGIN_GOOGLE, ...LOGIN_APPLE] },
  lechat: {
    nome: 'Le Chat',
    inicio: 'https://chat.mistral.ai/',
    dominios: ['mistral.ai', ...LOGIN_GOOGLE, ...LOGIN_MICROSOFT],
  },
  qwen: { nome: 'Qwen', inicio: 'https://chat.qwen.ai/', dominios: ['qwen.ai', ...LOGIN_GOOGLE] },
}

const TAMANHO_MAXIMO_URL = 4096

function lerUrl(texto: string): URL | null {
  if (typeof texto !== 'string' || texto.length === 0 || texto.length > TAMANHO_MAXIMO_URL) return null
  try {
    return new URL(texto)
  } catch {
    return null
  }
}

/**
 * Esta URL pode carregar no quadro do site `qual`? So `https:`, sem usuario nem senha, porta padrao,
 * e o host igual a um dominio da lista ou subdominio dele. `extra` (so em prova, ver `siteDeProva`)
 * libera exatamente aquela origem `http://127.0.0.1:<porta>`, e mais nada.
 */
export function urlPermitida(url: string, qual: SiteId, extra?: string | null): boolean {
  const alvo = lerUrl(url)
  if (!alvo || alvo.username !== '' || alvo.password !== '') return false
  if (extra && alvo.protocol === 'http:') return alvo.origin === extra
  if (alvo.protocol !== 'https:' || alvo.port !== '') return false
  const info = SITES[qual] as InfoSite | undefined
  if (!info) return false
  const host = alvo.hostname
  return info.dominios.some((d) => host === d || host.endsWith(`.${d}`))
}

/** http ou https: o que vai para o navegador do sistema quando a pagina quer sair da lista. */
export function ehLinkWeb(url: string): boolean {
  const alvo = lerUrl(url)
  return alvo !== null && (alvo.protocol === 'https:' || alvo.protocol === 'http:')
}

/** Intervalo minimo entre dois links que a pagina manda para o navegador do sistema (revisao de seguranca M1). */
export const INTERVALO_ABRIR_FORA_MS = 2000

/**
 * A pagina pode mandar um link para fora agora? Uma pagina (ou um iframe dela) com `window.open` em laco
 * nao inunda o navegador do sistema: no maximo um link a cada `INTERVALO_ABRIR_FORA_MS`.
 */
export function podeAbrirFora(agora: number, ultimo: number | null): boolean {
  return ultimo === null || agora - ultimo >= INTERVALO_ABRIR_FORA_MS
}

/** A URL normalizada que vai ao `shell.openExternal`, ou null se nao for http/https. */
export function linkParaFora(url: string): string | null {
  const alvo = lerUrl(url)
  return alvo && (alvo.protocol === 'https:' || alvo.protocol === 'http:') ? alvo.href : null
}

const FORMATO_SITE_DE_PROVA = /^http:\/\/127\.0\.0\.1:([1-9]\d{0,4})$/

/**
 * Gancho de prova: `--site-de-prova=http://127.0.0.1:<porta>` troca o inicio de todos os sites por
 * essa origem (a pagina de teste do cenario). So vale com o app rodando um cenario de prova e fora do
 * instalador; em qualquer outro caso o argumento e ignorado. Devolve a origem, ou null.
 */
export function siteDeProva(argv: string[], empacotado: boolean, cenarioAtivo: boolean): string | null {
  if (empacotado || !cenarioAtivo) return null
  const valor = argv.find((a) => a.startsWith('--site-de-prova='))?.slice('--site-de-prova='.length)
  const achou = valor ? FORMATO_SITE_DE_PROVA.exec(valor) : null
  return achou && Number(achou[1]) <= 65535 ? (valor ?? null) : null
}

/** Onde o quadro abre: o inicio da lista, ou a origem de prova. */
export function inicioDoSite(qual: SiteId, extra?: string | null): string {
  return extra ? `${extra}/` : SITES[qual].inicio
}

/** O que fazer com uma navegacao do quadro principal: deixar seguir, ou parar (e abrir no navegador se for http/https). */
export function decidirNavegacao(url: string, qual: SiteId, extra?: string | null): 'deixar' | 'parar' | 'parar-e-abrir-fora' {
  if (urlPermitida(url, qual, extra)) return 'deixar'
  return ehLinkWeb(url) ? 'parar-e-abrir-fora' : 'parar'
}

/** O que fazer com um pedido de janela nova (`window.open`, `target=_blank`): nunca abre janela. */
export function decidirJanelaNova(url: string, qual: SiteId, extra?: string | null): 'carregar-aqui' | 'abrir-fora' | 'ignorar' {
  if (urlPermitida(url, qual, extra)) return 'carregar-aqui'
  return ehLinkWeb(url) ? 'abrir-fora' : 'ignorar'
}
