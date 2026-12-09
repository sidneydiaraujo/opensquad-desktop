import { describe, expect, it } from 'vitest'
import { abaDaConta } from './abaDaConta'

describe('abaDaConta', () => {
  it('conta Claude: letra do nome, provedor ao lado, padrao cheia', () => {
    expect(abaDaConta({ nome: 'Principal', provedor: 'claude', ehPadrao: true })).toEqual({
      letra: 'P',
      nome: 'Principal',
      provedor: 'Claude',
      cheia: true,
    })
    expect(abaDaConta({ nome: 'Empresa', provedor: 'claude', ehPadrao: false })).toEqual({
      letra: 'E',
      nome: 'Empresa',
      provedor: 'Claude',
      cheia: false,
    })
  })

  it('conta Codex: tira o "Codex" do nome (ele ja aparece como provedor)', () => {
    expect(abaDaConta({ nome: 'Codex Pessoal', provedor: 'codex', ehPadrao: false })).toMatchObject({ nome: 'Pessoal', letra: 'P', provedor: 'Codex' })
    expect(abaDaConta({ nome: 'Codex', provedor: 'codex', ehPadrao: true })).toMatchObject({ nome: 'Principal', letra: 'P', provedor: 'Codex' })
  })

  it('nome que so comeca parecido com o provedor nao e cortado', () => {
    expect(abaDaConta({ nome: 'Codexis', provedor: 'codex', ehPadrao: false }).nome).toBe('Codexis')
  })

  it('conta nao encontrada', () => {
    expect(abaDaConta(undefined)).toEqual({ letra: '?', nome: 'conta não encontrada', provedor: '', cheia: false })
  })
})
