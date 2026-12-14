import { describe, expect, it } from 'vitest'
import { etapaDaSecao, lerCards, nomeSemEmoji } from './cards'
import { modeloKanban } from './kanban'

describe('etapaDaSecao', () => {
  it('acha a etapa pelo nome, sem o emoji e sem ligar para caixa e espaco', () => {
    expect(etapaDaSecao('📋 Pendente')).toBe(0)
    expect(etapaDaSecao('🔍 Em definição')).toBe(1)
    expect(etapaDaSecao('🛠️ Executando')).toBe(2)
    expect(etapaDaSecao('🧪 Testando')).toBe(3)
    expect(etapaDaSecao('🚧 Bloqueado / aguardando decisão')).toBe(4)
    expect(etapaDaSecao('⏳ Aguardando commit')).toBe(5)
    expect(etapaDaSecao('✅ Concluído')).toBe(6)
    expect(etapaDaSecao('executando')).toBe(2)
    expect(etapaDaSecao('  EM   DEFINICAO ')).toBe(1)
    expect(etapaDaSecao('🛠 Executando')).toBe(2) // sem o seletor de variacao do emoji
  })
  it('Bloqueado vale so com a primeira parte do nome', () => {
    expect(etapaDaSecao('🚧 Bloqueado')).toBe(4)
  })
  it('secao desconhecida: null', () => {
    expect(etapaDaSecao('📦 Ideias')).toBeNull()
    expect(etapaDaSecao('')).toBeNull()
  })
})

describe('nomeSemEmoji', () => {
  it('tira o emoji do comeco, o acento e a caixa', () => {
    expect(nomeSemEmoji('✅ Concluído')).toBe('concluido')
  })
})

describe('lerCards', () => {
  it('le o card completo na secao certa', () => {
    const texto = '## 🛠️ Executando\n- **Dev** · ajustar o login · skill: qa-engineer · 14:30\n'
    expect(lerCards(texto)).toEqual([
      { etapa: 2, nome: 'Dev', tarefa: 'ajustar o login', skill: 'qa-engineer', hora: '14:30' },
    ])
  })

  it('card antigo, so com tarefa e hora', () => {
    expect(lerCards('## 📋 Pendente\n- **Dev** · tarefa · 09:05')).toEqual([
      { etapa: 0, nome: 'Dev', tarefa: 'tarefa', hora: '09:05' },
    ])
  })

  it('a hora e opcional', () => {
    expect(lerCards('## 📋 Pendente\n- **Dev** · tarefa sem hora')).toEqual([{ etapa: 0, nome: 'Dev', tarefa: 'tarefa sem hora' }])
    expect(lerCards('## 📋 Pendente\n- **Dev** · 14:30')).toEqual([{ etapa: 0, nome: 'Dev', tarefa: '', hora: '14:30' }])
  })

  it('skill e motivo em qualquer ordem antes da hora', () => {
    const texto =
      '## 🚧 Bloqueado / aguardando decisão\n' +
      '- **Dev** · migrar · motivo: falta a chave · skill: db-expert · 10:00\n' +
      '- **QA** · testar · motivo: espera o deploy\n'
    expect(lerCards(texto)).toEqual([
      { etapa: 4, nome: 'Dev', tarefa: 'migrar', skill: 'db-expert', motivo: 'falta a chave', hora: '10:00' },
      { etapa: 4, nome: 'QA', tarefa: 'testar', motivo: 'espera o deploy' },
    ])
  })

  it('um separador dentro do motivo continua o motivo; dentro da tarefa continua a tarefa', () => {
    const texto = '## 🚧 Bloqueado\n- **Dev** · lado A · lado B · motivo: porque x · y · 11:11\n'
    expect(lerCards(texto)).toEqual([{ etapa: 4, nome: 'Dev', tarefa: 'lado A · lado B', motivo: 'porque x · y', hora: '11:11' }])
  })

  it('campo vazio nao vira campo', () => {
    expect(lerCards('## 🛠️ Executando\n- **Dev** · t · skill:  · 10:00')).toEqual([
      { etapa: 2, nome: 'Dev', tarefa: 't', hora: '10:00' },
    ])
  })

  it('ignora o resto: titulo, citacao, texto, linha sem negrito, card fora de secao ou em secao desconhecida', () => {
    const texto = [
      '# Kanban · app',
      '- **Fora** · antes de qualquer secao · 08:00',
      '> Cada card: `- **nome do terminal** · tarefa · hora`.',
      '',
      '## 📦 Ideias',
      '- **Outro** · em secao desconhecida · 08:01',
      '## 🧪 Testando',
      'texto solto',
      '- sem negrito · tarefa · 08:02',
      '- **SemSeparador** tarefa',
      '- **Ok** · valido · 08:03',
    ].join('\n')
    expect(lerCards(texto)).toEqual([{ etapa: 3, nome: 'Ok', tarefa: 'valido', hora: '08:03' }])
  })

  it('aceita \\r\\n, asterisco como marcador e subtitulo ### dentro da secao', () => {
    const texto = '## 📋 Pendente\r\n### lote 1\r\n* **A** · um · 1:05\r\n- **B** · dois\r\n'
    expect(lerCards(texto).map((c) => [c.nome, c.hora])).toEqual([['A', '1:05'], ['B', undefined]])
  })

  it('mesmo nome em varias secoes e cards repetidos ficam na ordem do arquivo', () => {
    const texto = '## 📋 Pendente\n- **A** · x\n- **A** · y\n## ✅ Concluído\n- **A** · z\n'
    expect(lerCards(texto).map((c) => [c.etapa, c.tarefa])).toEqual([[0, 'x'], [0, 'y'], [6, 'z']])
  })

  it('o arquivo novo (modelo) nao tem card nenhum', () => {
    expect(lerCards(modeloKanban('app'))).toEqual([])
  })
})
