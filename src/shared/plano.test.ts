import { describe, expect, it } from 'vitest'
import type { PerfilComConta, Provedor } from './model'
import { DICA_GRATIS, planoDaConta, planoDoPerfil } from './plano'

function perfil(provedor: Provedor, plano: string | null, tipoPlano?: 'gratis' | 'pago'): PerfilComConta {
  return {
    id: 'x', provedor, nome: 'X', cor: '#000000', configDir: 'C:\\x', ehPadrao: false, raizes: [],
    ...(tipoPlano ? { tipoPlano } : {}),
    conta: { logado: true, email: null, plano, erro: null },
  }
}

describe('planoDaConta', () => {
  it('free e gratis', () => expect(planoDaConta('free')).toBe('gratis'))
  it.each(['pro', 'max', 'team', 'enterprise'])('%s e pago', (t) => expect(planoDaConta(t)).toBe('pago'))
  it('ignora maiuscula e espacos', () => {
    expect(planoDaConta('  FREE ')).toBe('gratis')
    expect(planoDaConta('Max')).toBe('pago')
  })
  it('desconhecido, vazio e nulo viram null', () => {
    expect(planoDaConta('outro')).toBeNull()
    expect(planoDaConta('')).toBeNull()
    expect(planoDaConta('   ')).toBeNull()
    expect(planoDaConta(null)).toBeNull()
    expect(planoDaConta(undefined)).toBeNull()
  })
})

describe('planoDoPerfil', () => {
  it('o informado vence o detectado', () => {
    expect(planoDoPerfil(perfil('claude', 'max', 'gratis'))).toBe('gratis')
    expect(planoDoPerfil(perfil('claude', 'free', 'pago'))).toBe('pago')
  })
  it('Claude sem informado usa o detectado', () => {
    expect(planoDoPerfil(perfil('claude', 'free'))).toBe('gratis')
    expect(planoDoPerfil(perfil('claude', 'pro'))).toBe('pago')
    expect(planoDoPerfil(perfil('claude', null))).toBeNull()
  })
  it('Codex sem informado e null, mesmo com plano cru', () => {
    expect(planoDoPerfil(perfil('codex', null))).toBeNull()
    expect(planoDoPerfil(perfil('codex', 'free'))).toBeNull()
  })
  it('Codex com informado usa o informado', () => {
    expect(planoDoPerfil(perfil('codex', null, 'gratis'))).toBe('gratis')
  })
})

describe('DICA_GRATIS', () => {
  it('avisa do limite e do treino', () => {
    expect(DICA_GRATIS).toContain('limite curto')
    expect(DICA_GRATIS).toContain('treinar')
  })
})
