import { describe, expect, it } from 'vitest'
import { dentroDe, exigirDona, pastaPadrao, validarPasta, validarUrl } from './validar'

const HOME = 'C:\\Users\\ana'
const DADOS = 'C:\\Users\\ana\\AppData\\Roaming\\lousa-ia'

describe('validarUrl', () => {
  it('aceita https do Azure DevOps, com e sem usuario, e do GitHub', () => {
    expect(validarUrl(' https://dev.azure.com/org/proj/_git/conhecimento ')).toBe('https://dev.azure.com/org/proj/_git/conhecimento')
    expect(validarUrl('https://org@dev.azure.com/org/proj/_git/repo')).toBe('https://org@dev.azure.com/org/proj/_git/repo')
    expect(validarUrl('https://github.com/fulano/skills.git')).toBe('https://github.com/fulano/skills.git')
  })

  it('recusa senha ou token dentro do endereco', () => {
    expect(() => validarUrl('https://org:abc123@dev.azure.com/org/proj/_git/repo')).toThrow(/senha ou o token/)
  })

  it('recusa o que nao e https, texto vazio e caracteres que quebrariam o argumento', () => {
    expect(() => validarUrl('http://dev.azure.com/org/repo')).toThrow('Use um endereço https://')
    expect(() => validarUrl('git@ssh.dev.azure.com:v3/org/proj/repo')).toThrow()
    expect(() => validarUrl('file:///C:/repo')).toThrow()
    expect(() => validarUrl('')).toThrow('Endereço inválido')
    expect(() => validarUrl('https://dev.azure.com/org/a b')).toThrow('Endereço inválido')
    expect(() => validarUrl('https://dev.azure.com/org/"x')).toThrow('Endereço inválido')
    expect(() => validarUrl('https://dev.azure.com/')).toThrow('Endereço inválido')
  })
})

describe('validarPasta', () => {
  it('aceita uma pasta propria, tirando a barra do fim', () => {
    expect(validarPasta('C:\\Users\\ana\\Maozinha\\compartilhado\\empresa\\', HOME, DADOS)).toBe(
      'C:\\Users\\ana\\Maozinha\\compartilhado\\empresa',
    )
    expect(validarPasta('D:\\repos\\conhecimento', HOME, DADOS)).toBe('D:\\repos\\conhecimento')
  })

  it('recusa as pastas das contas, os dados do app e a pasta do usuario', () => {
    expect(() => validarPasta('C:\\Users\\ana\\.claude\\skills', HOME, DADOS)).toThrow(/pastas das contas/)
    expect(() => validarPasta('c:/users/ana/.claude-empresa/x', HOME, DADOS)).toThrow(/pastas das contas/)
    expect(() => validarPasta('C:\\Users\\ana\\.codex', HOME, DADOS)).toThrow(/pastas das contas/)
    expect(() => validarPasta('C:\\Users\\ana\\.opencode-gratis\\data', HOME, DADOS)).toThrow(/pastas das contas/)
    for (const conta of ['.config\\opencode', '.cache\\opencode\\x', '.local\\share\\opencode', '.local\\state\\opencode']) {
      expect(() => validarPasta(`C:\\Users\\ana\\${conta}`, HOME, DADOS)).toThrow(/pastas das contas/)
    }
    expect(validarPasta('C:\\Users\\ana\\.local\\bin\\repo', HOME, DADOS)).toBe('C:\\Users\\ana\\.local\\bin\\repo')
    expect(() => validarPasta(`${DADOS}\\compartilhado`, HOME, DADOS)).toThrow(/dados do Mãozinha/)
    expect(() => validarPasta('C:\\Users\\ana', HOME, DADOS)).toThrow(/pasta do usuário/)
    expect(() => validarPasta('C:\\', HOME, DADOS)).toThrow(/pasta do usuário/)
    expect(() => validarPasta('repos\\x', HOME, DADOS)).toThrow('Pasta inválida')
  })

  it('pasta com nome parecido nao e confundida com as das contas', () => {
    expect(validarPasta('C:\\Users\\ana\\claude-skills', HOME, DADOS)).toBe('C:\\Users\\ana\\claude-skills')
  })
})

describe('dentroDe e pastaPadrao', () => {
  it('compara sem diferenciar maiusculas nem barras, e prefixo nao e pasta', () => {
    expect(dentroDe('c:/users/ana/x', 'C:\\Users\\ana')).toBe(true)
    expect(dentroDe('C:\\Users\\anabela', 'C:\\Users\\ana')).toBe(false)
  })

  it('nasce em Maozinha\\compartilhado com o id da conta', () => {
    expect(pastaPadrao(HOME, 'empresa')).toBe('C:\\Users\\ana\\Maozinha\\compartilhado\\empresa')
    expect(pastaPadrao(HOME, 'cx:padrao')).toBe('C:\\Users\\ana\\Maozinha\\compartilhado\\cx-padrao')
  })
})

describe('exigirDona', () => {
  it('pasta compartilhada so aceita a conta dona; pasta comum aceita qualquer uma', () => {
    expect(() => exigirDona({ compartilhadoDe: 'empresa' }, 'empresa')).not.toThrow()
    expect(() => exigirDona({ compartilhadoDe: 'empresa' }, 'principal')).toThrow(/outra conta/)
    expect(() => exigirDona({}, 'principal')).not.toThrow()
  })
})
