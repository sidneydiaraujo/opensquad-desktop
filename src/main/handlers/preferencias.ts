import { session } from 'electron'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { z } from 'zod'
import { IPC } from '../../shared/ipc'
import { CHAVES_PREFERENCIAS, LIMITE_VALOR_PREFERENCIA } from '../../shared/preferencias'
import { handle } from '../ipc'
import { ServicoPreferencias, type Arquivo } from '../preferencias/servico'

const Gravar = z.object({ chave: z.enum(CHAVES_PREFERENCIAS), valor: z.string().max(LIMITE_VALOR_PREFERENCIA) })
// chaves fora da lista e valores ruins sao tirados pelo servico (limparPreferencias); aqui so o teto de tamanho
const Migrar = z.object({ valores: z.record(z.string().max(60), z.string().max(LIMITE_VALOR_PREFERENCIA)) })

/** O arquivo real: le se existe; grava num temporario e renomeia, como o estado.json (nunca um arquivo pela metade). */
export function arquivoDasPreferencias(caminho: string): Arquivo {
  return {
    ler: () => {
      try {
        return readFileSync(caminho, 'utf8')
      } catch (erro) {
        if ((erro as NodeJS.ErrnoException).code === 'ENOENT') return null
        throw erro
      }
    },
    gravar: (texto) => {
      mkdirSync(dirname(caminho), { recursive: true })
      writeFileSync(`${caminho}.tmp`, texto, 'utf8')
      renameSync(`${caminho}.tmp`, caminho)
    },
  }
}

/** Descarrega o que o Chromium ainda guarda so na memoria (cookies, armazenamento da tela). */
export const descarregarArmazenamentoDaTela = (): void => session.defaultSession.flushStorageData()

/**
 * Preferencias da tela (Fatia 46, `<userData>\preferencias.json`). Devolve o servico para o fechar do app
 * (index.ts) terminar a gravacao pendente antes de sair.
 */
export function registrarHandlersPreferencias(caminho: string): ServicoPreferencias {
  const servico = new ServicoPreferencias(arquivoDasPreferencias(caminho))
  handle(IPC.preferenciasLer, z.undefined(), () => servico.tudo())
  handle(IPC.preferenciasMigrar, Migrar, ({ valores }) => servico.migrar(valores))
  handle(IPC.preferenciasGravar, Gravar, ({ chave, valor }) => servico.gravar(chave, valor))
  handle(IPC.preferenciasSalvar, z.undefined(), async () => {
    await servico.despejar()
    descarregarArmazenamentoDaTela()
  })
  return servico
}
