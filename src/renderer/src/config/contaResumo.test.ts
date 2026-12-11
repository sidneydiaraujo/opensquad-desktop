import { describe, expect, it } from 'vitest'
import type { StatusConta } from '../../../shared/model'
import { linhaDaConta, resumoDoGit, semUsoNaConta } from './contaResumo'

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

describe('semUsoNaConta', () => {
  it('o uso nao aparece no Codex', () => {
    expect(semUsoNaConta()).toBe('O uso do Codex ainda não aparece')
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
