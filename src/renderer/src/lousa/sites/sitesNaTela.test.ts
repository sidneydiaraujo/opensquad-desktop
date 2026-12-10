import { describe, expect, it } from 'vitest'
import { SITE_IDS } from '../../../../shared/model'
import { SITES_EM_ORDEM, SITES_NA_TELA } from './sitesNaTela'

describe('SITES_NA_TELA', () => {
  it('tem os 9 sites, cada um com nome, monograma de duas letras e uma dica curta', () => {
    expect(SITES_EM_ORDEM).toEqual(SITE_IDS)
    expect(SITE_IDS).toHaveLength(9)
    for (const id of SITE_IDS) {
      const s = SITES_NA_TELA[id]
      expect(s.nome.length).toBeGreaterThan(1)
      expect(s.mono).toMatch(/^[A-Z]{2}$/)
      expect(s.dica.length).toBeGreaterThan(5)
      expect(s.dica.length).toBeLessThanOrEqual(30)
    }
  })
  it('nenhuma URL ou dominio na tela', () => {
    for (const id of SITE_IDS) expect(JSON.stringify(SITES_NA_TELA[id])).not.toMatch(/https?:|\.com|\.ai/)
  })
  it('monogramas e nomes nao se repetem', () => {
    expect(new Set(SITE_IDS.map((i) => SITES_NA_TELA[i].mono)).size).toBe(9)
    expect(new Set(SITE_IDS.map((i) => SITES_NA_TELA[i].nome)).size).toBe(9)
  })
})
