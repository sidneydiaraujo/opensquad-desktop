import { describe, expect, it } from 'vitest'
import { abaDaConta } from './abaDaConta'

describe('abaDaConta', () => {
  it('conta Claude: letra do nome, provedor ao lado; do bolso cheia, do trabalho vazada', () => {
    expect(abaDaConta({ nome: 'Principal', provedor: 'claude' })).toEqual({
      letra: 'P',
      nome: 'Principal',
      provedor: 'Claude',
      cheia: true,
    })
    expect(abaDaConta({ nome: 'Empresa', provedor: 'claude' })).toEqual({
      letra: 'E',
      nome: 'Empresa',
      provedor: 'Claude',
      cheia: false,
    })
  })

  it('criterio da bolinha (foto inicio.png): cheia = paga do bolso de quem usa; vazada = o nome diz trabalho', () => {
    // a demo: "Pessoal" (~/.claude-pessoal, nao padrao) sai cheia, como o P da foto
    expect(abaDaConta({ nome: 'Pessoal', provedor: 'claude' }).cheia).toBe(true)
    expect(abaDaConta({ nome: 'Codex Pessoal', provedor: 'codex' }).cheia).toBe(true)
    for (const nome of ['Empresa', 'Trabalho', 'Work', 'Cliente Acme', 'Codex Empresa', 'conta-job']) {
      expect(abaDaConta({ nome, provedor: 'claude' }).cheia, nome).toBe(false)
    }
    // so a palavra inteira: "Corporal" e "Jobim" nao sao conta do trabalho
    expect(abaDaConta({ nome: 'Corporal', provedor: 'claude' }).cheia).toBe(true)
    expect(abaDaConta({ nome: 'Jobim', provedor: 'claude' }).cheia).toBe(true)
  })

  it('conta OpenCode (D92): tira o "OpenCode" do nome e mostra o provedor ao lado', () => {
    expect(abaDaConta({ nome: 'OpenCode Gratis', provedor: 'opencode' })).toMatchObject({ nome: 'Gratis', letra: 'G', provedor: 'OpenCode' })
    expect(abaDaConta({ nome: 'OpenCode', provedor: 'opencode' })).toMatchObject({ nome: 'OpenCode', letra: 'O', provedor: 'OpenCode' })
  })

  it('conta Codex: tira o "Codex" do nome (ele ja aparece como provedor)', () => {
    expect(abaDaConta({ nome: 'Codex Pessoal', provedor: 'codex' })).toMatchObject({ nome: 'Pessoal', letra: 'P', provedor: 'Codex' })
    expect(abaDaConta({ nome: 'Codex', provedor: 'codex' })).toMatchObject({ nome: 'Codex', letra: 'C', provedor: 'Codex' })
  })

  it('nome que so comeca parecido com o provedor nao e cortado', () => {
    expect(abaDaConta({ nome: 'Codexis', provedor: 'codex' }).nome).toBe('Codexis')
  })

  it('conta nao encontrada', () => {
    expect(abaDaConta(undefined)).toEqual({ letra: '?', nome: 'conta não encontrada', provedor: '', cheia: false })
  })
})
