// A entrega dos arquivos que o leitor mostra de verdade: a pagina HTML com o CSS, os scripts e as imagens dela (D116).
// Uma pagina roda script, entao so sai daqui o que uma pagina usa: extensao da lista, nada escondido (.env, .git) e nada
// fora da pasta salva (o ServicoArquivos confere, com atalhos e juncoes). Puro: o Electron fica em registrarPrevia.ts.
import { ESQUEMA_PREVIA } from '../../shared/previa'

/** Tudo o que se entrega. JSON fica de fora de proposito: no navegador uma pagina aberta do disco tambem nao o le. */
const TIPOS: Record<string, string> = {
  html: 'text/html', htm: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif',
  bmp: 'image/bmp', ico: 'image/x-icon', svg: 'image/svg+xml',
  woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf',
  mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg',
}

/** A pagina usa a internet como no navegador, mas nao le (XHR) os arquivos vizinhos: do disco ela tambem nao leria. */
const SO_REDE = 'connect-src http: https: ws: wss: data: blob:'

export const LIMITE_PREVIA = 50 * 1024 * 1024

export interface AlvoDaPrevia {
  repoId: string
  relativo: string
  tipo: string
}

export interface DepsPrevia {
  /** Caminho absoluto conferido (dentro da pasta salva); lanca se sair dela. */
  caminho(repoId: string, relativo: string): string
  tamanho(caminho: string): number | null
  ler(caminho: string): Promise<Uint8Array>
}

/** O que a pagina pediu; null = nao se entrega. */
export function alvoDaPrevia(endereco: string): AlvoDaPrevia | null {
  try {
    const url = new URL(endereco)
    if (url.protocol !== `${ESQUEMA_PREVIA}:` || url.host === '') return null
    const partes = url.pathname.split('/').filter((p) => p !== '').map(decodeURIComponent)
    if (partes.length === 0 || partes.some((p) => p.startsWith('.') || /[\\/:\0]/.test(p))) return null
    const nome = (partes[partes.length - 1] ?? '').toLowerCase()
    const tipo = Object.hasOwn(TIPOS, nome.slice(nome.lastIndexOf('.') + 1)) ? TIPOS[nome.slice(nome.lastIndexOf('.') + 1)] : undefined
    return tipo ? { repoId: url.host, relativo: partes.join('/'), tipo } : null
  } catch {
    return null
  }
}

/** Sem `charset` escrito na pagina vale UTF-8; com ele, quem manda e a pagina, como no navegador. */
function tipoComLetras(tipo: string, bytes: Uint8Array): string {
  if (!/^text\/|svg/.test(tipo)) return tipo
  const comeco = new TextDecoder('latin1').decode(bytes.subarray(0, 1024))
  return tipo === 'text/html' && /charset/i.test(comeco) ? tipo : `${tipo}; charset=utf-8`
}

const recusa = (status: number, texto: string): Response =>
  new Response(texto, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } })

export async function responderPrevia(endereco: string, deps: DepsPrevia): Promise<Response> {
  const alvo = alvoDaPrevia(endereco)
  if (!alvo) return recusa(403, 'A prévia não entrega este arquivo.')
  try {
    const caminho = deps.caminho(alvo.repoId, alvo.relativo)
    const tamanho = deps.tamanho(caminho)
    if (tamanho === null) return recusa(404, 'Arquivo não encontrado.')
    if (tamanho > LIMITE_PREVIA) return recusa(413, 'Arquivo grande demais para a prévia.')
    const bytes = await deps.ler(caminho)
    const headers = {
      'content-type': tipoComLetras(alvo.tipo, bytes),
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'content-security-policy': SO_REDE,
    }
    return new Response(new Uint8Array(bytes), { headers })
  } catch {
    return recusa(403, 'A prévia não entrega este arquivo.')
  }
}

/** 0 = a janela do app; 1 = a pagina no leitor; 2 ou mais = um quadro dentro da pagina (ex.: um video embutido). */
export type Profundidade = 0 | 1 | 2

/**
 * Para onde um quadro de dentro da janela pode ir. A pagina do leitor anda entre os arquivos da previa; link http(s) dela
 * vai para o navegador; o que ela embute (nivel 2) pode ser da internet. Nunca file:// nem a propria tela do app.
 */
export function navegacaoDaPrevia(url: string, nivel: Profundidade): 'deixar' | 'fora' | 'recusar' {
  if (nivel === 0) return 'recusar'
  if (url.startsWith(`${ESQUEMA_PREVIA}://`)) return 'deixar'
  if (/^https?:\/\//i.test(url)) return nivel === 1 ? 'fora' : 'deixar'
  return nivel === 2 && /^(about|data|blob):/i.test(url) ? 'deixar' : 'recusar'
}
