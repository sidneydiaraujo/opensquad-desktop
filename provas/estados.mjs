// Estados de teste (o estado.json de uma pasta de dados separada). Nunca o estado real.
// demo: dois terminais comuns na pasta de exemplo (contas Principal e Pessoal, sem login).
// casa: a pasta do usuario salva (aberta na arvore, so leitura) + dois terminais, como no D17.
// git: dois repositorios git novos (app e api) e tres terminais, para copia separada,
// juntar, Ctrl+K e mensagem para varios quadros (Fatias 10 a 13).
// time: tres agentes de verdade (Fatia 28) nos repositorios do git, mais um terminal comum.
// repasse: dois agentes de verdade (Pessoal) no app, ja ligados a1 -> a2 (Fatia 30).
// fantasmas: o app com quatro copias (R3.16): c-sumiu (pasta apagada), c-vazia (pasta esvaziada),
// c-viva (normal) e c-trabalho (pasta apagada, com um commit que nunca foi juntado).
// juntar-time: tres agentes de verdade (Pessoal), cada um numa copia do app, ligados a1 -> a2 -> a3 (Fatia 31).
// contrato: o agente de verdade do `agente` mais um terminal comum da mesma conta (R4.21).
// livre: a conta Pessoal com pasta livre na pasta da rodada (D65), que guarda o app e a api (git)
// mas nao e projeto; nenhum quadro: o cenario abre o quadro livre.
// atualizar: o demo com um instalador de mentira da 9.9.9 pronto na pasta de atualizacao (D69).
// compartilhado: a conta Pessoal com o repositorio compartilhado ligado (D68), servidor --bare local.
// agente-escreve: dois agentes (a1 Pessoal, a2 Principal) na pasta de exemplo, para o agente desenhar
// na lousa pelo MCP (F6); rodar com sem-claude, o PowerShell do a1 faz o papel do Claude.
// codex: UM AGENTE CODEX DE VERDADE (conta "Codex pessoal", acordo de 15/12/2026) na copia da pasta de exemplo (T48.4).
// agente: UM AGENTE DE VERDADE (claude.exe, conta Pessoal) na copia da pasta de exemplo, para a
// linha de status (Fatia 17). Pede o ok do Sidney; o cenario nao manda mensagem nenhuma.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { prepararAtualizacao } from './apoio/atualizar.mjs'
import { estadoCompartilhado, prepararCompartilhado } from './apoio/compartilhado.mjs'

const caixa = (x, largura) => ({ x, y: 40, largura, altura: 440 }) // 440 (F5a): o cabecalho novo e a faixa ocupam ~60 px a mais; o terminal fica com as linhas de antes

const terminal = (id, repoId, perfilId, x, largura) => ({
  id,
  repoId,
  perfilId,
  tipo: 'terminal',
  titulo: `Terminal ${id.slice(1)}`,
  caixa: caixa(x, largura),
})

const repo = (id, nome, caminho) => ({ id, nome, caminho, perfilPadraoId: 'principal' })

export const ESTADOS = ['demo', 'casa', 'git', 'agente', 'contrato', 'time', 'repasse', 'juntar-time', 'fantasmas', 'livre', 'compartilhado', 'atualizar', 'agente-escreve', 'codex', 'preparo']

/** Repositorio git com um commit; identidade e fim de linha locais (o autocrlf do PC nao vale aqui). */
function criarRepo(pasta) {
  mkdirSync(pasta, { recursive: true })
  const git = (...a) => execFileSync('git', a, { cwd: pasta, encoding: 'utf8' })
  git('init', '-q', '-b', 'main')
  git('config', 'user.email', 'prova@lousa')
  git('config', 'user.name', 'prova')
  git('config', 'commit.gpgsign', 'false')
  git('config', 'core.autocrlf', 'false')
  writeFileSync(join(pasta, 'leia.md'), '# app de teste\n')
  git('add', '.')
  git('commit', '-qm', 'init')
  return git
}

/** R3.16: copias de verdade que depois somem ou ficam vazias, como as do PC do Sidney. */
function criarCopiasFantasmas(git, app, saida) {
  const pastas = {}
  for (const nome of ['c-sumiu', 'c-vazia', 'c-viva', 'c-trabalho']) {
    pastas[nome] = join(saida, 'app.copias', nome)
    git('worktree', 'add', '-q', '-b', `lousa/${nome}`, pastas[nome])
  }
  writeFileSync(join(pastas['c-trabalho'], 'novo.md'), '# trabalho que nao foi juntado\n')
  execFileSync('git', ['add', 'novo.md'], { cwd: pastas['c-trabalho'] })
  execFileSync('git', ['commit', '-qm', 'trabalho'], { cwd: pastas['c-trabalho'] })
  rmSync(pastas['c-sumiu'], { recursive: true, force: true })
  rmSync(pastas['c-trabalho'], { recursive: true, force: true })
  for (const item of readdirSync(pastas['c-vazia'])) rmSync(join(pastas['c-vazia'], item), { recursive: true, force: true })
  return pastas
}

/**
 * Pastas que o estado `git` precisa, criadas dentro da saida da rodada. O `app` tem um arquivo
 * em subpasta (Ctrl+K acha) e o mesmo nome dentro de node_modules (Ctrl+K nao pode achar).
 */
export function prepararPastas(nome, saida) {
  if (nome === 'compartilhado') return prepararCompartilhado(saida)
  if (nome === 'atualizar') return prepararAtualizacao(saida)
  if (!['git', 'time', 'repasse', 'juntar-time', 'fantasmas', 'livre'].includes(nome)) return {}
  const app = join(saida, 'app')
  const api = join(saida, 'api')
  const git = criarRepo(app)
  criarRepo(api)
  mkdirSync(join(app, 'docs', 'plano'), { recursive: true })
  writeFileSync(join(app, 'docs', 'plano', 'fatia-12.md'), '# Fatia 12\n\nCtrl+K e Ctrl+F.\n')
  mkdirSync(join(app, 'node_modules', 'x'), { recursive: true })
  writeFileSync(join(app, 'node_modules', 'x', 'fatia-12.md'), 'nao deve aparecer\n')
  // a pasta original precisa nascer limpa: o Juntar recusa com qualquer alteracao pendente
  writeFileSync(join(app, '.gitignore'), 'node_modules/\n')
  git('add', '.')
  git('commit', '-qm', 'docs')
  if (nome === 'fantasmas') return { app, api, ...criarCopiasFantasmas(git, app, saida) }
  return nome === 'juntar-time' ? { app, api, ...criarCopiasDoTime(git, app, saida) } : { app, api }
}

/**
 * Tres copias do app (git worktree, como as da Lousa), para juntar o time (T31.1): c1 com um
 * commit no leia.md; c2 com um commit e um arquivo nao salvo (fica de fora); c3 com um commit no
 * mesmo trecho do leia.md que a c1 (conflito depois que a c1 entra).
 */
function criarCopiasDoTime(git, app, saida) {
  const pastas = {}
  const mudar = (nome, arquivo, texto, salvar = true) => {
    writeFileSync(join(pastas[nome], arquivo), texto)
    if (!salvar) return
    execFileSync('git', ['add', arquivo], { cwd: pastas[nome] })
    execFileSync('git', ['commit', '-qm', `${nome}: ${arquivo}`], { cwd: pastas[nome] })
  }
  for (const nome of ['c1', 'c2', 'c3']) {
    pastas[nome] = join(saida, 'app.copias', nome)
    git('worktree', 'add', '-q', '-b', `lousa/${nome}`, pastas[nome])
  }
  mudar('c1', 'leia.md', '# app de teste\n\nc1 escreveu aqui\n')
  mudar('c2', 'novo-c2.md', '# do c2\n')
  mudar('c2', 'rascunho.md', 'ainda nao salvo\n', false)
  mudar('c3', 'leia.md', '# app de teste\n\nc3 escreveu outra coisa\n')
  return pastas
}

/**
 * `pastas` = { pastaDemo, casa, app, api }: caminhos absolutos montados pelo rodar.mjs.
 * Opcao `brilho` no casa: mais tres terminais, para 5 quadros trabalhando (T21.2).
 * Opcao `seis` no casa: mais um terminal (t6), para 6 quadros com o `brilho` (T37.5).
 * Opcao `nota` no casa: uma nota antiga (T26) no estado, para virar bloco de texto ao abrir (T38.7).
 */
/**
 * Desde o front novo (F7, F8a) a lousa vai de y=0 e x=0, com o topo e a gaveta Arquivos flutuando por cima.
 * A vista dos estados comeca depois deles (gaveta ate 356 px + folga, ilhas ate 58 px + folga), para os quadros
 * ficarem onde a tela os mostrava antes, ao lado da lateral e abaixo da barra antigas.
 */
const LIVRE = { x: 380, y: 74 }

export function estadoDe(nome, pastas, opcoes = []) {
  const demo = repo('rd', 'pasta-demo', pastas.pastaDemo)
  const base = { versao: 2, perfis: {}, viewport: { ...LIVRE, zoom: 0.8 }, ultimoPerfilId: 'principal' }
  if (nome === 'casa') {
    return {
      ...base,
      repos: [repo('home', 'casa', pastas.casa), demo],
      quadros: [
        terminal('t1', 'rd', 'principal', 40, 620),
        terminal('t2', 'rd', 'principal', 680, 520),
        ...(opcoes.includes('brilho') ? [1220, 1760, 2300].map((x, i) => terminal(`t${i + 3}`, 'rd', 'pessoal', x, 520)) : []),
        ...(opcoes.includes('seis') ? [terminal('t6', 'rd', 'pessoal', 2840, 520)] : []),
      ],
      ...(opcoes.includes('nota') ? { notas: [{ id: 'nota-velha', texto: '# Lembrete\nrevisar o plano', caixa: { x: 40, y: 1060, largura: 320, altura: 30 } }] } : {}),
    }
  }
  if (nome === 'compartilhado') return estadoCompartilhado(base, demo, terminal, pastas)
  if (nome === 'livre') {
    return { ...base, perfis: { pessoal: { pastaLivre: dirname(pastas.app) } }, ultimoPerfilId: 'pessoal', repos: [demo], quadros: [] }
  }
  if (nome === 'fantasmas') {
    const copia = (n) => ({
      ...repo(n, 'app', pastas[n]),
      copia: { origemId: 'r1', branch: `lousa/${n}`, apelido: n },
    })
    return {
      ...base,
      repos: [repo('r1', 'app', pastas.app), ...['c-sumiu', 'c-vazia', 'c-viva', 'c-trabalho'].map(copia)],
      quadros: [terminal('q1', 'r1', 'principal', 40, 560)],
    }
  }
  if (nome === 'git') {
    // q2 (api) fica longe, fora da tela: o Ctrl+K precisa levar a vista ate ele
    return {
      ...base,
      // pasta-demo (R1.5): pasta sem git, sem quadro: a caixa da copia vem desligada
      repos: [repo('r1', 'app', pastas.app), repo('r2', 'api', pastas.api), demo],
      quadros: [
        terminal('q1', 'r1', 'principal', 40, 560),
        terminal('q2', 'r2', 'pessoal', 2400, 560),
        terminal('q3', 'r1', 'principal', 640, 560),
      ],
    }
  }
  if (nome === 'time') {
    // Fatia 28: agentes de verdade (claude.exe) que o cenario fecha na pergunta de confianca.
    // a1 e a2 na mesma pasta (Pessoal), a3 em outro repo e outra conta (Principal), t1 terminal
    // opcao etiqueta (Fatia 47, kanban-vivo): os quadros descem para a etiqueta do kanban caber acima deles
    const desce = opcoes.includes('etiqueta') ? 560 : 0
    const agente = (id, repoId, perfilId, x, y) => ({
      ...terminal(id, repoId, perfilId, x, 460),
      tipo: 'agente',
      titulo: `Claude ${id.slice(1)}`,
      caixa: { x, y: y + desce, largura: 460, altura: 370 },
      kanban: true, // A22: os agentes do estado time seguem o kanban do projeto
    })
    return {
      ...base,
      viewport: { ...LIVRE, zoom: 0.6 },
      repos: [repo('r1', 'app', pastas.app), repo('r2', 'api', pastas.api)],
      quadros: [
        agente('a1', 'r1', 'pessoal', 40, 40),
        // opcao dormindo (D111, cenario painel-ir): o a2 ja abre hibernado
        { ...agente('a2', 'r1', 'pessoal', 640, 40), ...(opcoes.includes('dormindo') ? { dormindo: true } : {}) },
        agente('a3', 'r2', 'principal', 40, 440),
        { ...terminal('t1', 'r2', 'principal', 640, 460), caixa: { x: 640, y: 440 + desce, largura: 460, altura: 300 } },
      ],
      // opcao ligados (A26, cenario prontos): a1 lidera um time com o a2
      ...(opcoes.includes('ligados') ? { ligacoes: [{ id: 'l1', de: 'a1', para: 'a2', modo: 'automatico' }] } : {}),
    }
  }
  if (nome === 'repasse') {
    // Fatia 30: o claude.exe de cada um e fechado na confianca; o cenario poe o Claude falso
    // altura 600: com o cabecalho do F5 o a2 rolava o RECEBI 1 para fora antes da conferencia
    const agente = (id, x) => ({ ...terminal(id, 'r1', 'pessoal', x, 520), caixa: { x, y: 40, largura: 520, altura: 600 }, tipo: 'agente', titulo: `Claude ${id.slice(1)}` })
    return {
      ...base,
      viewport: { ...LIVRE, zoom: 0.8 },
      repos: [repo('r1', 'app', pastas.app)],
      quadros: [agente('a1', 40), agente('a2', 700)],
      ligacoes: [{ id: 'l1', de: 'a1', para: 'a2', modo: 'automatico' }],
    }
  }
  if (nome === 'juntar-time') {
    // Fatia 31: o claude.exe de cada um e fechado na confianca; ninguem recebe mensagem
    const copia = (id, caminho) => ({ id, nome: id, caminho, perfilPadraoId: 'pessoal', copia: { origemId: 'r1', branch: `lousa/${id}`, apelido: id } })
    const agente = (id, repoId, x) => ({ ...terminal(id, repoId, 'pessoal', x, 440), tipo: 'agente', titulo: `Claude ${id.slice(1)}` })
    return {
      ...base,
      viewport: { ...LIVRE, zoom: 0.7 },
      repos: [repo('r1', 'app', pastas.app), copia('c1', pastas.c1), copia('c2', pastas.c2), copia('c3', pastas.c3)],
      quadros: [agente('a1', 'c1', 40), agente('a2', 'c2', 560), agente('a3', 'c3', 1080)],
      ligacoes: [
        { id: 'l1', de: 'a1', para: 'a2', modo: 'automatico' },
        { id: 'l2', de: 'a2', para: 'a3', modo: 'automatico' },
      ],
    }
  }
  if (nome === 'contrato') {
    // R4.21: o agente de verdade e um terminal comum na mesma conta, para conferir o claude.exe e o --help
    const a1 = { ...terminal('a1', 'rd', 'pessoal', 40, 900), tipo: 'agente', titulo: 'Claude 1' }
    return { ...base, repos: [demo], quadros: [a1, terminal('t1', 'rd', 'pessoal', 980, 620)] }
  }
  if (nome === 'codex') {
    // T48.4: um agente Codex DE VERDADE na conta "Codex pessoal" (~/.codex-codex-pessoal, plano logado), com kanban
    const x1 = { ...terminal('x1', 'rd', 'cx:codex-pessoal', 40, 900), tipo: 'agente', titulo: 'Codex 1', kanban: true }
    return { ...base, repos: [{ ...demo, perfilPadraoId: 'cx:codex-pessoal' }], quadros: [x1], ultimoPerfilId: 'cx:codex-pessoal' }
  }
  if (nome === 'preparo') {
    // Fatia 51: um Claude e um Codex DE VERDADE abrindo numa pasta nova (os dois perguntam se confiam nela)
    const a1 = { ...terminal('a1', 'rd', 'pessoal', 40, 640), tipo: 'agente', titulo: 'Claude 1' }
    const x1 = { ...terminal('x1', 'rd', 'cx:codex-pessoal', 720, 640), tipo: 'agente', titulo: 'Codex 1' }
    return { ...base, repos: [demo], quadros: [a1, x1] }
  }
  if (nome === 'agente-escreve') {
    const agente = (id, perfilId, x) => ({ ...terminal(id, 'rd', perfilId, x, 620), tipo: 'agente', titulo: `Claude ${id.slice(1)}` })
    return { ...base, viewport: { ...LIVRE, zoom: 0.6 }, repos: [demo], quadros: [agente('a1', 'pessoal', 40), agente('a2', 'principal', 1400)] }
  }
  if (nome === 'agente') {
    const a1 = { ...terminal('a1', 'rd', 'pessoal', 40, 900), tipo: 'agente', titulo: 'Claude 1' }
    return { ...base, repos: [demo], quadros: [a1] }
  }
  if (nome !== 'demo' && nome !== 'atualizar') throw new Error(`estado desconhecido: ${nome} (use ${ESTADOS.join(' ou ')})`)
  return {
    ...base,
    repos: [demo],
    quadros: [terminal('t1', 'rd', 'principal', 40, 620), terminal('t2', 'rd', 'pessoal', 680, 520)],
  }
}
