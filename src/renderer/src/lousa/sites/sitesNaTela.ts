// Como cada um dos 9 sites aparece na tela (CG-D2b, D91): nome, monograma e a linha cinza do cartao. So texto da
// tela: a URL e os dominios moram no main (src/main/sites/lista.ts) e nunca passam por aqui. Sem logotipo de marca:
// o monograma sao as iniciais, desenhadas com as cores do tema.
import { SITE_IDS, type SiteId } from '../../../../shared/model'

export interface SiteNaTela {
  nome: string
  /** Duas letras no circulo. */
  mono: string
  /** A linha cinza do cartao: so o que o login do app permite (os dominios liberados em lista.ts). */
  dica: string
}

export const SITES_NA_TELA: Record<SiteId, SiteNaTela> = {
  chatgpt: { nome: 'ChatGPT', mono: 'GP', dica: 'Google, Microsoft ou Apple' },
  deepseek: { nome: 'DeepSeek', mono: 'DS', dica: 'Entra com Google' },
  gemini: { nome: 'Gemini', mono: 'GM', dica: 'Conta Google' },
  claude: { nome: 'Claude', mono: 'CL', dica: 'Entra com Google' },
  copilot: { nome: 'Copilot', mono: 'CO', dica: 'Conta Microsoft' },
  perplexity: { nome: 'Perplexity', mono: 'PX', dica: 'Google ou Apple' },
  grok: { nome: 'Grok', mono: 'GK', dica: 'Google ou Apple' },
  lechat: { nome: 'Le Chat', mono: 'LC', dica: 'Google ou Microsoft' },
  qwen: { nome: 'Qwen', mono: 'QW', dica: 'Entra com Google' },
}

/** Os 9, na ordem da grade 3x3. */
export const SITES_EM_ORDEM: readonly SiteId[] = SITE_IDS
