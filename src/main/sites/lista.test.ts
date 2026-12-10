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
    expect(urlPermitida('https://accounts.google.com/', 'chatgpt')).toBe(false)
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
