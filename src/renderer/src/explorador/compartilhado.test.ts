import { describe, expect, it } from 'vitest'
import type { EstadoCompartilhado } from '../../../shared/model'
import { tempoDesde, temEnvio, textoDoEstado } from './compartilhado'

const MIN = 60_000
const base: EstadoCompartilhado = {
  perfilId: 'empresa',
  repoId: 'r1',
  situacao: 'em-dia',
  alteracoes: [],
  atras: 0,
  aFrente: 0,
  ultimaAtualizacao: 0,
  mensagem: null,
  ocupado: false,
}

describe('tempoDesde', () => {
  it('minutos, horas e dias', () => {
    expect(tempoDesde(0, 30_000)).toBe('agora')
    expect(tempoDesde(0, 3 * MIN)).toBe('há 3 min')
    expect(tempoDesde(0, 125 * MIN)).toBe('há 2 h')
    expect(tempoDesde(0, 25 * 60 * MIN)).toBe('há 1 dia')
    expect(tempoDesde(0, 80 * 60 * MIN)).toBe('há 3 dias')
  })
})

describe('textoDoEstado', () => {
  it('em dia, com alteracoes, envios e novidades', () => {
    expect(textoDoEstado(base, 3 * MIN)).toBe('Atualizado há 3 min')
    expect(textoDoEstado({ ...base, alteracoes: ['a', 'b'], aFrente: 1, atras: 1 }, 0)).toBe(
      'Atualizado agora · 2 alterações para enviar · 1 envio pendente · 1 novidade no servidor',
    )
  })

  it('sem conexao diz da VPN e da ultima vez; erro mostra a mensagem; ocupado avisa', () => {
    expect(textoDoEstado({ ...base, situacao: 'sem-conexao' }, 125 * MIN)).toBe('Sem conexão (a VPN está ligada?) · última atualização há 2 h')
    expect(textoDoEstado({ ...base, situacao: 'sem-conexao', ultimaAtualizacao: null }, 0)).toMatch(/ainda sem atualização/)
    expect(textoDoEstado({ ...base, situacao: 'erro', mensagem: 'Login pendente' }, 0)).toBe('Login pendente')
    expect(textoDoEstado({ ...base, ocupado: true }, 0)).toBe('Falando com o servidor…')
  })

  it('o aviso do main vai junto', () => {
    expect(textoDoEstado({ ...base, atras: 1, alteracoes: ['a'], mensagem: 'Envie antes' }, 0)).toMatch(/servidor\. Envie antes$/)
  })

  it('temEnvio', () => {
    expect(temEnvio(base)).toBe(false)
    expect(temEnvio({ ...base, aFrente: 1 })).toBe(true)
  })
})
