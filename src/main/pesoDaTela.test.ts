// D117: animacao sem fim faz a janela inteira se redesenhar 60 vezes por segundo. So pode nas telas que somem sozinhas.
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const RAIZ = resolve(__dirname, '../renderer/src')
/** Telas curtas: entrar numa conta e abrir um agente. */
const PODEM = ['login.css', 'preparando.css']

const comAnimacaoSemFim = (): string[] =>
  readdirSync(RAIZ, { recursive: true, encoding: 'utf8' })
    .filter((nome) => nome.endsWith('.css') && !PODEM.some((p) => nome.endsWith(p)))
    .filter((nome) => /\binfinite\b/.test(readFileSync(join(RAIZ, nome), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')))

describe('peso da tela', () => {
  it('nenhuma animacao sem fim fora das telas curtas', () => {
    expect(comAnimacaoSemFim()).toEqual([])
  })
})
