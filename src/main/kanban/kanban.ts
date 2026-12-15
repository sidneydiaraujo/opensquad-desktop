// Kanban em md (Fatia 33, D52): um KANBAN.md na raiz da pasta original do projeto, que os
// proprios agentes atualizam. O Mãozinha so cria o arquivo e entrega a regra a cada agente; o
// leitor (T7.4) ja recarrega quando ele muda.
import { join } from 'node:path'
import type { Quadro, Repo } from '../../shared/model'

export const ARQUIVO_KANBAN = 'KANBAN.md'

/**
 * As etapas ate a espera do commit, na ordem: cada uma e uma secao `##` do arquivo (28/10, Sidney).
 * O bloqueio e uma etapa propria: travou ou depende de uma decisao do usuario.
 */
export const ETAPAS = [
  '📋 Pendente',
  '🔍 Em definição',
  '🛠️ Executando',
  '🧪 Testando',
  '🚧 Bloqueado / aguardando decisão',
  '⏳ Aguardando commit',
  '✅ Concluído',
] as const

/** O arquivo novo: titulo, como ler e as secoes vazias. Puro. */
export function modeloKanban(projeto: string): string {
  const secoes = ETAPAS.map((etapa) => `## ${etapa}\n`).join('\n')
  return (
    `# Kanban · ${projeto}\n\n` +
    '> Atualizado pelos agentes do Mãozinha. Cada card: `- **nome do terminal** · tarefa · hora`.\n' +
    '> Fora do git: está no `.git/info/exclude` desta pasta.\n\n' +
    secoes
  )
}

/** Cópia separada (D18) escreve no kanban da pasta original: um arquivo só por projeto. Puro. */
export function repoDoKanban(repo: Repo, obterRepo: (id: string) => Repo): Repo {
  if (!repo.copia) return repo
  try {
    return obterRepo(repo.copia.origemId)
  } catch {
    return repo // a original saiu da lista: fica na propria copia
  }
}

// eslint-disable-next-line no-control-regex
const CONTROLE = /[\u0000-\u001f\u007f]/g

/**
 * A regra que vai para o agente (`--append-system-prompt`). Uma linha so: vai na linha de comando,
 * e caractere de controle viraria Enter no terminal. Puro.
 */
export function regraDoKanban(caminho: string, nome: string): string {
  return regra(`mantenha o arquivo ${caminho} sempre atualizado.`, nome)
}

/**
 * A pasta aberta nao e um projeto (a home, uma pasta de varios projetos; A16): o kanban fica na
 * pasta do projeto em que o agente trabalha, que o Mãozinha cria quando ele salva o primeiro arquivo.
 */
export function regraDoKanbanNoProjeto(raiz: string, nome: string): string {
  return regra(
    `a pasta ${raiz} não é ela mesma um projeto: cada projeto dentro dela tem o seu ${ARQUIVO_KANBAN} na raiz do projeto ` +
      '(a pasta mais próxima dos arquivos que você edita com .git, package.json ou CLAUDE.md). ' +
      `Mantenha sempre atualizado o ${ARQUIVO_KANBAN} do projeto em que você trabalha. Um só por projeto: antes de criar, ` +
      `procure um ${ARQUIVO_KANBAN} nessa pasta e nas de cima até a raiz do repositório git (a pasta com .git) e use o que achar; ` +
      'se não houver nenhum, crie-o na raiz do repositório (ou na do projeto, sem git) com o título "# Kanban · <nome da pasta>" e uma seção "## " para cada etapa abaixo.',
    nome,
  )
}

function regra(onde: string, nome: string): string {
  const etapas = ETAPAS.map((e) => e.replace(/^\S+\s/, '')).join(', ')
  const texto =
    `Quadro de tarefas do projeto (Mãozinha): ${onde} ` +
    `Seu nome nos cards: ${nome}. ` +
    'Toda tarefa entra no quadro, não só as planejadas: cada pedido do usuário é uma tarefa, inclusive pesquisa, leitura do código, definição, perguntas e respostas que dão trabalho. ' +
    `Ao começar uma tarefa, antes do primeiro passo, crie um card na seção da etapa, no formato "- **${nome}** · tarefa em poucas palavras · HH:MM". ` +
    'Antes de criar, procure um card seu da mesma tarefa: se existir, mova esse em vez de criar outro. ' +
    `A cada mudança de etapa, mova o card para a seção certa e atualize a hora. Etapas, na ordem: ${etapas}. ` +
    'Se uma skill ou subagente faz a tarefa, ponha "· skill: <nome>" no card, antes da hora. ' +
    'Se a tarefa travar ou depender de uma decisão do usuário, mova o card para "Bloqueado / aguardando decisão" e escreva no card o motivo em poucas palavras, como "· motivo: <poucas palavras>" antes da hora; quando destravar, volte o card para a etapa em que estava (e tire o motivo). ' +
    'Ao terminar e esperar o commit do usuário, deixe o card em "Aguardando commit"; depois do commit, em "Concluído". ' +
    'Se faltar a seção de uma etapa no arquivo, crie-a na ordem acima. ' +
    'Releia o arquivo antes de editar, mexa só nos seus cards e nunca apague os dos outros. ' +
    'O arquivo é UTF-8: edite com a ferramenta de edição (no PowerShell, sempre com -Encoding utf8). ' +
    'Não faça commit deste arquivo nem crie um segundo kanban no mesmo projeto.'
  return texto.replace(CONTROLE, ' ')
}

/**
 * D99: o lembrete que o gancho UserPromptSubmit poe junto de cada mensagem do usuario (a regra so no prompt de sistema
 * o agente esquecia: em 15 min de pesquisa e codigo, nenhum card).
 */
export const LEMBRETE_DO_KANBAN =
  'Mãozinha · kanban: esta mensagem é uma tarefa (pesquisa, definição, código ou teste, tudo conta). Antes do primeiro passo, ' +
  `crie ou mova o seu card no ${ARQUIVO_KANBAN}, como diz a regra do quadro de tarefas; a cada mudança de etapa, mova o card.`

/** O `.git/info/exclude` com o kanban; null se ja tem. Puro. */
export function comExclusao(texto: string): string | null {
  const linhas = texto.split(/\r?\n/).map((l) => l.trim())
  if (linhas.includes(`/${ARQUIVO_KANBAN}`) || linhas.includes(ARQUIVO_KANBAN)) return null
  const base = texto === '' || texto.endsWith('\n') ? texto : `${texto}\n`
  return `${base}# kanban do Mãozinha (D52)\n/${ARQUIVO_KANBAN}\n`
}

export interface DiscoKanban {
  existe(caminho: string): boolean
  ehPasta(caminho: string): boolean
  ler(caminho: string): string
  escrever(caminho: string, texto: string): void
  criarPasta(caminho: string): void
}

/**
 * Cria o KANBAN.md se ainda nao existe e o tira do git (so o exclude local: o `.gitignore` e do
 * usuario e iria nos commits). `.git` arquivo (a pasta ja e um worktree) fica sem exclude.
 * Devolve o caminho do kanban e se ele acabou de ser criado.
 */
export function garantirKanban(
  pasta: string,
  projeto: string,
  disco: DiscoKanban,
): { arquivo: string; criado: boolean } {
  const arquivo = join(pasta, ARQUIVO_KANBAN)
  const criado = !disco.existe(arquivo)
  if (criado) disco.escrever(arquivo, modeloKanban(projeto))
  const git = join(pasta, '.git')
  if (disco.ehPasta(git)) {
    const info = join(git, 'info')
    const exclude = join(info, 'exclude')
    const novo = comExclusao(disco.existe(exclude) ? disco.ler(exclude) : '')
    if (novo !== null) {
      disco.criarPasta(info)
      disco.escrever(exclude, novo)
    }
  }
  return { arquivo, criado }
}

/** Nome do card: o mesmo do time (`nomeNoTime`): papel, senao apelido da copia, senao o titulo. */
export function nomeDoCard(quadro: Quadro, repo: Repo): string {
  return quadro.papel || repo.copia?.apelido || quadro.titulo
}
