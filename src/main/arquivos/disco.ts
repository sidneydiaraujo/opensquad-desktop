// O disco de verdade para o ServicoArquivos e o VigiaArquivos (T7.1).
import { shell } from 'electron'
import { readdirSync, readFileSync, realpathSync, statSync, watch } from 'node:fs'
import { readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import type { ItemArquivo } from '../../shared/model'
import type { ListarSemTravar } from './indice'
import type { DepsArquivos } from './servico'
import type { Observar } from './vigia'

function ehPasta(caminho: string): boolean {
  try {
    return statSync(caminho, { throwIfNoEntry: false })?.isDirectory() === true
  } catch {
    return false // atalho para algo que o Windows nao deixa ler (EPERM)
  }
}

function listarPasta(caminho: string): ItemArquivo[] {
  let entradas
  try {
    entradas = readdirSync(caminho, { withFileTypes: true })
  } catch {
    throw new Error('Pasta não encontrada')
  }
  return entradas.map((d) => ({
    nome: d.name,
    pasta: d.isDirectory() || (d.isSymbolicLink() && ehPasta(join(caminho, d.name))),
  }))
}

/** A mesma lista sem bloquear o main (indice.ts): so le o tipo de quem e atalho. */
export const listarSemTravar: ListarSemTravar = async (caminho) => {
  const entradas = await readdir(caminho, { withFileTypes: true })
  return Promise.all(
    entradas.map(async (d) => {
      if (!d.isSymbolicLink()) return { nome: d.name, pasta: d.isDirectory() }
      const pasta = await stat(join(caminho, d.name)).then((s) => s.isDirectory(), () => true)
      return { nome: d.name, pasta, atalho: true }
    }),
  )
}

/** Quando o arquivo mudou (ms), sem bloquear; null = nao existe ou nao e arquivo. */
export async function mudouEm(caminho: string): Promise<number | null> {
  return stat(caminho).then((s) => (s.isFile() ? s.mtimeMs : null), () => null)
}

export const discoReal: Omit<DepsArquivos, 'repos'> = {
  listarPasta,
  tamanho: (caminho) => {
    const info = statSync(caminho, { throwIfNoEntry: false })
    return info?.isFile() ? info.size : null
  },
  lerBytes: (caminho) => readFileSync(caminho),
  abrirNoWindows: (caminho) => shell.openPath(caminho),
  mostrarNaPasta: (caminho) => shell.showItemInFolder(caminho),
  caminhoReal: (caminho) => {
    try {
      return realpathSync.native(caminho)
    } catch {
      return null // nao existe, ou o Windows nao deixa ver (EPERM)
    }
  },
}

/**
 * fs.watch de uma pasta so (sem subpastas, D17). Nada de stat aqui: o Windows nega stat
 * em arquivos de alguns apps (EPERM) e um erro neste retorno derrubava o main.
 */
export const observarReal: Observar = (caminho, aoMudar, aoFalhar) => {
  try {
    const vigia = watch(caminho, (_tipo, nome) => {
      const texto = nome?.toString()
      if (texto) aoMudar(texto)
    })
    vigia.on('error', aoFalhar)
    return { fechar: () => vigia.close() }
  } catch {
    return { fechar: () => undefined }
  }
}
