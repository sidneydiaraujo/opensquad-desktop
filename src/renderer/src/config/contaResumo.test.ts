import { describe, expect, it } from 'vitest'
import type { StatusConta } from '../../../shared/model'
import { linhaDaConta, linhaSemLogin, resumoDoGit, semUsoNaConta } from './contaResumo'

const conta = (parte: Partial<StatusConta>): StatusConta => ({ logado: true, email: null, plano: null, erro: null, ...parte })

describe('linhaDaConta', () => {
  it('e-mail e plano', () => {
    expect(linhaDaConta(conta({ email: 'a@b.com', plano: 'max' }))).toBe('a@b.com · Plano Max')
  })
  it('sem e-mail: logado ou sem login', () => {
    expect(linhaDaConta(conta({}))).toBe('Logado')
    expect(linhaDaConta(conta({ logado: false }))).toBe('Sem login')
  })
  it('plano sem e-mail', () => {
    expect(linhaDaConta(conta({ plano: 'pro' }))).toBe('Logado · Plano Pro')
  })
})

describe('OpenCode no cartao da conta (D92)', () => {
  it('instalado: "Sem login · modelo grátis do OpenCode", nunca "Logado"', () => {
    expect(linhaDaConta(conta({}), 'opencode')).toBe('Sem login · modelo grátis do OpenCode')
    expect(linhaSemLogin(conta({}))).toBe('Sem login · modelo grátis do OpenCode')
  })
  it('nao instalado: "Não instalado"', () => {
    expect(linhaDaConta(conta({ logado: false, erro: 'OpenCode não instalado neste PC' }), 'opencode')).toBe('Não instalado')
  })
  it('Claude e Codex seguem como antes, com ou sem o provedor', () => {
    expect(linhaDaConta(conta({ email: 'a@b.com' }), 'claude')).toBe('a@b.com')
    expect(linhaDaConta(conta({ logado: false }), 'codex')).toBe('Sem login')
  })
  it('o uso nao aparece em Codex nem OpenCode, e cada um diz o seu nome', () => {
    expect(semUsoNaConta('codex')).toBe('O uso do Codex ainda não aparece')
    expect(semUsoNaConta('opencode')).toBe('O uso do OpenCode não aparece aqui')
  })
})

describe('resumoDoGit', () => {
  it('sem git proprio usa o do PC', () => {
    expect(resumoDoGit(undefined)).toBe('Usa o do PC')
    expect(resumoDoGit({ nome: null, email: null, githubProprio: false })).toBe('Usa o do PC')
  })
  it('e-mail antes do nome, e o login proprio aparece', () => {
    expect(resumoDoGit({ nome: 'Ana', email: 'a@b.com', githubProprio: false })).toBe('a@b.com')
    expect(resumoDoGit({ nome: 'Ana', email: null, githubProprio: true })).toBe('Ana · login próprio')
    expect(resumoDoGit({ nome: null, email: null, githubProprio: true })).toBe('Autor do PC · login próprio')
  })
})
