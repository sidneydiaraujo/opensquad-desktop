// As sete etapas do kanban ao vivo (Fatia 47, D97): sigla do canhoto, nome e a cor (so de token do tema).
// A ordem e os indices sao os de ETAPAS em src/main/kanban/kanban.ts (a tela nao importa o main).
import type { IndiceEtapa } from '../../../shared/ipcKanban'

export interface InfoEtapa {
  /** Parte da classe CSS do ticket (`s-<k>`). */
  k: 'pend' | 'def' | 'exec' | 'test' | 'bloq' | 'com' | 'ok'
  /** No canhoto do ticket (9 px, caixa alta). */
  sigla: string
  /** Nome na regua de estacoes. */
  nome: string
  /** Nome por extenso (titulo do ticket e coluna do maximizado). */
  longo: string
  /** Nome curto da legenda da lista de concluidos. */
  curto: string
  /** O que o card esta fazendo, para a linha "skill . o que faz" do ticket. */
  faz: string
  /** Token de cor do tema, sem o var(): `--dorme`, `--time-2`... */
  cor: string
}

export const ETAPAS: readonly InfoEtapa[] = [
  { k: 'pend', sigla: 'FILA', nome: 'Pendente', longo: 'Pendente', curto: 'Fila', faz: 'na fila', cor: '--dorme' },
  { k: 'def', sigla: 'DEF.', nome: 'Em definição', longo: 'Em definição', curto: 'Definição', faz: 'definindo', cor: '--time-2' },
  { k: 'exec', sigla: 'EXEC.', nome: 'Executando', longo: 'Executando', curto: 'Exec.', faz: 'executando', cor: '--trab' },
  { k: 'test', sigla: 'TESTE', nome: 'Testando', longo: 'Testando', curto: 'Teste', faz: 'testando', cor: '--marca' },
  {
    k: 'bloq',
    sigla: 'BLOQ.',
    nome: 'Bloqueado',
    longo: 'Bloqueado / aguardando decisão',
    curto: 'Bloq.',
    faz: 'aguardando decisão',
    cor: '--perigo',
  },
  {
    k: 'com',
    sigla: 'COMMIT',
    nome: 'Aguardando commit',
    longo: 'Aguardando commit',
    curto: 'Commit',
    faz: 'esperando seu commit',
    cor: '--time-4',
  },
  { k: 'ok', sigla: 'FEITO', nome: 'Concluído', longo: 'Concluído', curto: 'Feito', faz: 'concluído', cor: '--ok' },
]

export const ETAPA_CONCLUIDO: IndiceEtapa = 6
export const ETAPA_BLOQUEADO: IndiceEtapa = 4

/** Etapas em que o agente esta trabalhando (anel girando no avatar): definicao, execucao e teste. */
export const trabalhando = (etapa: IndiceEtapa): boolean => etapa >= 1 && etapa <= 3

/** A etapa de um indice. Nunca falha: o tipo `IndiceEtapa` so tem 0 a 6. */
export function etapaDe(indice: IndiceEtapa): InfoEtapa {
  return ETAPAS[indice] ?? (ETAPAS[0] as InfoEtapa)
}
