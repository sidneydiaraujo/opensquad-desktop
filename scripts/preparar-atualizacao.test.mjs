import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { preparar } from './preparar-atualizacao.mjs'

const raiz = mkdtempSync(join(tmpdir(), 'maozinha-atualizacao-'))
afterAll(() => rmSync(raiz, { recursive: true, force: true }))

describe('preparar-atualizacao (D69)', () => {
  it('copia o instalador, grava o pronta.json com o hash e tira a versao anterior', () => {
    mkdirSync(join(raiz, 'release'))
    writeFileSync(join(raiz, 'release', 'Maozinha Setup 0.4.17.exe'), 'instalador novo')
    const destino = join(raiz, 'appdata', 'lousa-ia', 'atualizacao')
    mkdirSync(destino, { recursive: true })
    writeFileSync(join(destino, 'Maozinha Setup 0.4.16.exe'), 'velho')
    writeFileSync(join(destino, 'tentativa.json'), '{}')
    writeFileSync(join(destino, 'outro.txt'), 'fica')

    const pronta = preparar({ raiz, versao: '0.4.17', pastaDestino: destino })

    const hash = createHash('sha256').update('instalador novo').digest('hex')
    expect(pronta).toEqual({ versao: '0.4.17', arquivo: 'Maozinha Setup 0.4.17.exe', sha256: hash })
    expect(JSON.parse(readFileSync(join(destino, 'pronta.json'), 'utf8'))).toEqual(pronta)
    expect(readdirSync(destino).sort()).toEqual(['Maozinha Setup 0.4.17.exe', 'outro.txt', 'pronta.json'])
  })

  it('sem o instalador da versao, falha sem mexer em nada', () => {
    expect(() => preparar({ raiz, versao: '9.9.9', pastaDestino: join(raiz, 'nada') })).toThrow()
  })
})
