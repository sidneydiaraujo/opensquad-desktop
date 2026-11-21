// Monta o servico do repositorio compartilhado (D68) com o disco, o git e as janelas de verdade.
import { app } from 'electron'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import { IPC } from '../../shared/ipc'
import { enviarParaJanelas } from '../montar/janelas'
import { montarAmbiente } from '../perfis/ambiente'
import type { ServicoPerfis } from '../perfis/servico'
import type { Armazem } from '../estado/armazem'
import { gitDaConta } from './git'
import { ServicoCompartilhado } from './servico'

function situacao(caminho: string): 'nao-existe' | 'vazia' | 'com-arquivos' {
  if (!existsSync(caminho)) return 'nao-existe'
  try {
    return readdirSync(caminho).length === 0 ? 'vazia' : 'com-arquivos'
  } catch {
    return 'com-arquivos'
  }
}

export function montarCompartilhado(armazem: Armazem, perfis: ServicoPerfis): ServicoCompartilhado {
  const dados = app.getPath('userData')
  return new ServicoCompartilhado({
    armazem,
    perfis,
    // o ambiente da conta dona: autor dos commits e a gaveta do login (D42)
    gitDa: (perfil) => gitDaConta(montarAmbiente(perfil, process.env, dados)),
    home: app.getPath('home'),
    dados,
    situacaoDaPasta: situacao,
    criarPasta: (caminho) => mkdirSync(caminho, { recursive: true }),
    novoId: randomUUID,
    agora: Date.now,
    avisar: (estado) => enviarParaJanelas(IPC.compartilhadoMudou, estado),
  })
}
