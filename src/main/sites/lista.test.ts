import { describe, expect, it } from 'vitest'
import { SITE_IDS } from '../../shared/model'
import {
  decidirJanelaNova,
  decidirNavegacao,
  ehLinkWeb,
  inicioDoSite,
  linkParaFora,
  podeAbrirFora,
  SITES,
  siteDeProva,
  urlPermitida,
} from './lista'

describe('SITES: a lista fechada', () => {
  it('cada site abre em https num dominio da propria lista', () => {
    for (const qual of SITE_IDS) {
      expect(urlPermitida(SITES[qual].inicio, qual)).toBe(true)
    }
    expect(SITES.chatgpt.inicio).toBe('https://chatgpt.com/')
    expect(SITES.deepseek.inicio).toBe('https://chat.deepseek.com/')
    expect(SITES.gemini.inicio).toBe('https://gemini.google.com/')
  })

  it('sao exatamente os 9 sites, cada um com o inicio combinado', () => {
    expect([...SITE_IDS].sort()).toEqual(
      ['chatgpt', 'claude', 'copilot', 'deepseek', 'gemini', 'grok', 'lechat', 'perplexity', 'qwen'].sort(),
    )
    expect(SITES.claude.inicio).toBe('https://claude.ai/')
    expect(SITES.copilot.inicio).toBe('https://copilot.microsoft.com/')
    expect(SITES.perplexity.inicio).toBe('https://www.perplexity.ai/')
    expect(SITES.grok.inicio).toBe('https://grok.com/')
    expect(SITES.lechat.inicio).toBe('https://chat.mistral.ai/')
    expect(SITES.qwen.inicio).toBe('https://chat.qwen.ai/')
  })

  it('nenhum dominio tem protocolo, barra, porta, espaco ou maiuscula', () => {
    for (const qual of SITE_IDS) {
      for (const d of SITES[qual].dominios) {
        expect(d, `${qual}: ${d}`).toMatch(/^[a-z0-9]+(?:[.-][a-z0-9]+)*\.[a-z]{2,}$/)
        expect(d).not.toMatch(/http|[/:\sA-Z]/)
      }
    }
  })

  it('nunca o dominio inteiro do Google, Microsoft, Apple, Live ou X', () => {
    const inteiros = ['google.com', 'microsoft.com', 'live.com', 'apple.com', 'x.com', 'youtube.com', 'google.com.br']
    for (const qual of SITE_IDS) {
      for (const d of inteiros) expect(SITES[qual].dominios, `${qual}: ${d}`).not.toContain(d)
    }
  })
})

describe('login com Google, Microsoft e Apple', () => {
  it('o login do Google vale no ChatGPT e no DeepSeek (e nos outros que o oferecem)', () => {
    for (const qual of ['chatgpt', 'deepseek', 'gemini', 'claude', 'copilot', 'perplexity', 'grok', 'lechat', 'qwen'] as const) {
      expect(urlPermitida('https://accounts.google.com/o/oauth2/auth', qual), qual).toBe(true)
      expect(urlPermitida('https://accounts.google.com.br/signin', qual), qual).toBe(true)
      expect(urlPermitida('https://accounts.youtube.com/accounts/SetSID', qual), qual).toBe(true)
      expect(urlPermitida('https://consent.google.com/ml', qual), qual).toBe(true)
    }
  })

  it('login.live.com vale no Copilot e nao no DeepSeek', () => {
    expect(urlPermitida('https://login.live.com/oauth20_authorize.srf', 'copilot')).toBe(true)
    expect(urlPermitida('https://login.microsoftonline.com/common', 'copilot')).toBe(true)
    expect(urlPermitida('https://login.live.com/', 'chatgpt')).toBe(true)
    expect(urlPermitida('https://login.live.com/', 'lechat')).toBe(true)
    expect(urlPermitida('https://login.live.com/', 'deepseek')).toBe(false)
    expect(urlPermitida('https://login.live.com/', 'gemini')).toBe(false)
    expect(urlPermitida('https://login.live.com/', 'claude')).toBe(false)
  })

  it('o login da Apple so nos sites que o oferecem', () => {
    expect(urlPermitida('https://appleid.apple.com/auth/authorize', 'chatgpt')).toBe(true)
    expect(urlPermitida('https://appleid.apple.com/auth/authorize', 'copilot')).toBe(true)
    expect(urlPermitida('https://appleid.apple.com/auth/authorize', 'perplexity')).toBe(true)
    expect(urlPermitida('https://appleid.apple.com/auth/authorize', 'grok')).toBe(true)
    expect(urlPermitida('https://appleid.apple.com/auth/authorize', 'deepseek')).toBe(false)
    expect(urlPermitida('https://appleid.apple.com/auth/authorize', 'lechat')).toBe(false)
    expect(urlPermitida('https://www.apple.com/', 'chatgpt')).toBe(false)
  })

  it('o dominio inteiro e os parecidos nao valem em nenhum site', () => {
    const recusadas = [
      'https://www.google.com/',
      'https://google.com/',
      'https://accounts.google.com.evil.io/',
      'https://evilaccounts.google.com/',
      'https://mail.google.com/',
      'http://accounts.google.com/',
      'https://www.microsoft.com/',
      'https://live.com/',
      'https://x.com/',
    ]
    for (const qual of SITE_IDS) {
      for (const url of recusadas) {
        // gemini.google.com e o proprio site do Gemini: o resto de google.com continua fora
        expect(urlPermitida(url, qual), `${qual}: ${url}`).toBe(false)
      }
    }
  })

  it('x.ai vale no Grok, mas x.com nao', () => {
    expect(urlPermitida('https://accounts.x.ai/sign-in', 'grok')).toBe(true)
    expect(urlPermitida('https://x.com/i/oauth2/authorize', 'grok')).toBe(false)
  })
})

describe('urlPermitida', () => {
  it('aceita o dominio e os subdominios', () => {
    expect(urlPermitida('https://chatgpt.com/c/abc?x=1#y', 'chatgpt')).toBe(true)
    expect(urlPermitida('https://auth.openai.com/log-in', 'chatgpt')).toBe(true)
    expect(urlPermitida('https://cdn.oaistatic.com/x.js', 'chatgpt')).toBe(false)
    expect(urlPermitida('https://CHAT.DeepSeek.com/', 'deepseek')).toBe(true)
    expect(urlPermitida('https://accounts.google.com/signin', 'gemini')).toBe(true)
  })

  it('o dominio de um site nao vale para o quadro de outro', () => {
    expect(urlPermitida('https://chatgpt.com/', 'deepseek')).toBe(false)
    expect(urlPermitida('https://gemini.google.com/', 'chatgpt')).toBe(false)
    expect(urlPermitida('https://google.com/', 'gemini')).toBe(false)
  })

  it('recusa dominio parecido, nao so igual', () => {
    expect(urlPermitida('https://chatgpt.com.evil.io/', 'chatgpt')).toBe(false)
    expect(urlPermitida('https://evilchatgpt.com/', 'chatgpt')).toBe(false)
    expect(urlPermitida('https://evil.io/?u=https://chatgpt.com/', 'chatgpt')).toBe(false)
    expect(urlPermitida('https://evil.io/chatgpt.com', 'chatgpt')).toBe(false)
    expect(urlPermitida('https://chatgpt.com.@evil.io/', 'chatgpt')).toBe(false)
    expect(urlPermitida('https://chatgpt.com.', 'chatgpt')).toBe(false)
    expect(urlPermitida('https://xn--chatgpt-9d8b.com/', 'chatgpt')).toBe(false)
  })

  it('so https, sem usuario nem senha, na porta padrao', () => {
    expect(urlPermitida('http://chatgpt.com/', 'chatgpt')).toBe(false)
    expect(urlPermitida('javascript:alert(1)', 'chatgpt')).toBe(false)
    expect(urlPermitida('file:///C:/Windows/win.ini', 'chatgpt')).toBe(false)
    expect(urlPermitida('data:text/html,<b>oi</b>', 'chatgpt')).toBe(false)
    expect(urlPermitida('blob:https://chatgpt.com/abc', 'chatgpt')).toBe(false)
    expect(urlPermitida('about:blank', 'chatgpt')).toBe(false)
    expect(urlPermitida('wss://chatgpt.com/', 'chatgpt')).toBe(false)
    expect(urlPermitida('https://user:senha@chatgpt.com/', 'chatgpt')).toBe(false)
    expect(urlPermitida('https://user@chatgpt.com/', 'chatgpt')).toBe(false)
    expect(urlPermitida('https://chatgpt.com:8443/', 'chatgpt')).toBe(false)
    expect(urlPermitida('https://chatgpt.com:443/', 'chatgpt')).toBe(true)
  })

  it('texto invalido, vazio ou enorme nao passa', () => {
    expect(urlPermitida('', 'chatgpt')).toBe(false)
    expect(urlPermitida('chatgpt.com', 'chatgpt')).toBe(false)
    expect(urlPermitida('https://', 'chatgpt')).toBe(false)
    expect(urlPermitida(`https://chatgpt.com/${'a'.repeat(5000)}`, 'chatgpt')).toBe(false)
    expect(urlPermitida(undefined as unknown as string, 'chatgpt')).toBe(false)
    expect(urlPermitida('https://chatgpt.com/', 'inexistente' as never)).toBe(false)
  })

  it('o extra de prova libera so aquela origem exata, so em http', () => {
    const extra = 'http://127.0.0.1:5555'
    expect(urlPermitida('http://127.0.0.1:5555/pagina?a=1', 'gemini', extra)).toBe(true)
    expect(urlPermitida('http://127.0.0.1:5556/', 'gemini', extra)).toBe(false)
    expect(urlPermitida('http://127.0.0.1/', 'gemini', extra)).toBe(false)
    expect(urlPermitida('http://localhost:5555/', 'gemini', extra)).toBe(false)
    expect(urlPermitida('https://127.0.0.1:5555/', 'gemini', extra)).toBe(false)
    expect(urlPermitida('http://u:p@127.0.0.1:5555/', 'gemini', extra)).toBe(false)
    expect(urlPermitida('http://127.0.0.1:5555/', 'gemini')).toBe(false)
    expect(urlPermitida('http://127.0.0.1:5555/', 'gemini', null)).toBe(false)
    // a lista de verdade continua valendo ao lado do extra
    expect(urlPermitida('https://gemini.google.com/', 'gemini', extra)).toBe(true)
    expect(urlPermitida('https://evil.io/', 'gemini', extra)).toBe(false)
  })
})

describe('decidirNavegacao e decidirJanelaNova', () => {
  it('dentro da lista segue; http/https de fora vai para o navegador; o resto para', () => {
    expect(decidirNavegacao('https://chatgpt.com/c/1', 'chatgpt')).toBe('deixar')
    expect(decidirNavegacao('https://evil.io/', 'chatgpt')).toBe('parar-e-abrir-fora')
    expect(decidirNavegacao('http://chatgpt.com/', 'chatgpt')).toBe('parar-e-abrir-fora')
    expect(decidirNavegacao('file:///C:/x', 'chatgpt')).toBe('parar')
    expect(decidirNavegacao('javascript:1', 'chatgpt')).toBe('parar')
    expect(decidirJanelaNova('https://auth.openai.com/x', 'chatgpt')).toBe('carregar-aqui')
    expect(decidirJanelaNova('https://evil.io/', 'chatgpt')).toBe('abrir-fora')
    expect(decidirJanelaNova('data:text/html,x', 'chatgpt')).toBe('ignorar')
    expect(decidirJanelaNova('about:blank', 'chatgpt')).toBe('ignorar')
  })

  it('ehLinkWeb: so http e https', () => {
    expect(ehLinkWeb('http://a.com')).toBe(true)
    expect(ehLinkWeb('https://a.com')).toBe(true)
    expect(ehLinkWeb('mailto:a@a.com')).toBe(false)
    expect(ehLinkWeb('ms-msdt:/id x')).toBe(false)
    expect(ehLinkWeb('lixo')).toBe(false)
  })
})

describe('siteDeProva (o gancho do cenario)', () => {
  const argv = ['app', '--smoke', '--site-de-prova=http://127.0.0.1:4321']

  it('vale so em cenario de prova e fora do instalador', () => {
    expect(siteDeProva(argv, false, true)).toBe('http://127.0.0.1:4321')
    expect(siteDeProva(argv, true, true)).toBeNull()
    expect(siteDeProva(argv, false, false)).toBeNull()
    expect(siteDeProva(['app'], false, true)).toBeNull()
  })

  it('so aceita http://127.0.0.1:<porta>, nada mais', () => {
    const com = (v: string): string[] => [`--site-de-prova=${v}`]
    expect(siteDeProva(com('http://127.0.0.1:80'), false, true)).toBe('http://127.0.0.1:80')
    expect(siteDeProva(com('http://127.0.0.1:65535'), false, true)).toBe('http://127.0.0.1:65535')
    expect(siteDeProva(com('http://127.0.0.1:65536'), false, true)).toBeNull()
    expect(siteDeProva(com('http://127.0.0.1:0'), false, true)).toBeNull()
    expect(siteDeProva(com('http://127.0.0.1'), false, true)).toBeNull()
    expect(siteDeProva(com('http://127.0.0.1:80/'), false, true)).toBeNull()
    expect(siteDeProva(com('http://127.0.0.1:80/x'), false, true)).toBeNull()
    expect(siteDeProva(com('http://localhost:80'), false, true)).toBeNull()
    expect(siteDeProva(com('https://127.0.0.1:80'), false, true)).toBeNull()
    expect(siteDeProva(com('http://evil.io:80'), false, true)).toBeNull()
    expect(siteDeProva(com('http://127.0.0.1:80@evil.io'), false, true)).toBeNull()
    expect(siteDeProva(com(''), false, true)).toBeNull()
  })

  it('o inicio do site troca pela origem de prova', () => {
    expect(inicioDoSite('chatgpt', 'http://127.0.0.1:4321')).toBe('http://127.0.0.1:4321/')
    expect(inicioDoSite('chatgpt', null)).toBe('https://chatgpt.com/')
    expect(inicioDoSite('gemini')).toBe('https://gemini.google.com/')
  })
})

describe('podeAbrirFora e linkParaFora (revisao de seguranca M1)', () => {
  it('o primeiro link sai; outro antes de 2 s nao; depois de 2 s sai', () => {
    expect(podeAbrirFora(1000, null)).toBe(true)
    expect(podeAbrirFora(2999, 1000)).toBe(false)
    expect(podeAbrirFora(3000, 1000)).toBe(true)
  })
  it('so http e https saem, normalizados', () => {
    expect(linkParaFora('HTTPS://Exemplo.com/a b')).toBe('https://exemplo.com/a%20b')
    expect(linkParaFora('http://x.org')).toBe('http://x.org/')
    expect(linkParaFora('mailto:a@b.c')).toBeNull()
    expect(linkParaFora('javascript:alert(1)')).toBeNull()
    expect(linkParaFora('nao e url')).toBeNull()
  })
})
