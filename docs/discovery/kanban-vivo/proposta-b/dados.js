/* Dados da demonstração (tudo inventado) e utilitários pequenos. Os nomes das etapas são os de ETAPAS em
   src/main/kanban/kanban.ts; cada etapa usa um token do tema (nenhuma cor solta). */
window.MZ = {}
const M = window.MZ

/* 1 s de tela = 20 s de "tempo de trabalho" nos cronômetros, para os números parecerem de uma sessão real */
M.ESCALA = 20
/* hora do relógio (em segundos do dia) no instante 0 da simulação: 14:20 */
M.RELOGIO0 = 14 * 3600 + 20 * 60
/* largura da etiqueta por modo: [1 terminal, 3 terminais] */
M.LARG = { min: [640, 640], normal: [860, 1224], max: [1240, 1240] }

/* ab = sigla que vai no canhoto do ticket (cabe em ~50 px, em maiúsculas) */
M.ETAPAS = [
  { k: 'pend', ab: 'FILA', nome: 'Pendente', longo: 'Pendente', cor: '--dorme' },
  { k: 'def', ab: 'DEFINIÇÃO', nome: 'Em definição', longo: 'Em definição', cor: '--time-2' },
  { k: 'exec', ab: 'EXEC.', nome: 'Executando', longo: 'Executando', cor: '--trab' },
  { k: 'test', ab: 'TESTE', nome: 'Testando', longo: 'Testando', cor: '--marca' },
  { k: 'bloq', ab: 'BLOQ.', nome: 'Bloqueado', longo: 'Bloqueado / aguardando decisão', cor: '--perigo' },
  { k: 'com', ab: 'COMMIT', nome: 'Aguardando commit', longo: 'Aguardando commit', cor: '--time-4' },
  { k: 'ok', ab: 'FEITO', nome: 'Concluído', longo: 'Concluído', cor: '--ok' },
]

/* skill que trabalha no card: o ícone vai no avatar do ticket */
M.SKILLS = {
  ux: { nome: 'ux-ui-designer', curto: 'ux-ui', ic: 'paleta' },
  db: { nome: 'db-expert', curto: 'db', ic: 'banco' },
  qa: { nome: 'qa-engineer', curto: 'qa', ic: 'frasco' },
  seg: { nome: 'security-reviewer', curto: 'seg', ic: 'escudo' },
  docs: { nome: 'tech-writer', curto: 'docs', ic: 'arquivo' },
  ops: { nome: 'devops-engineer', curto: 'devops', ic: 'commit' },
}

/* cada terminal tem a cor do seu agente (tokens --time-N; a conta Codex usa a última) */
M.AGENTES = [
  { nome: 'Claude 51', conta: 'Pessoal', prov: 'Claude', inic: 'P', cor: '--time-1', papel: 'Líder do time' },
  { nome: 'Claude 52', conta: 'Pessoal', prov: 'Claude', inic: 'P', cor: '--time-3', papel: 'Back-end' },
  { nome: 'Codex 3', conta: 'Principal', prov: 'Codex', inic: 'C', cor: '--time-5', papel: 'Testes' },
]

/* ag = terminal dono do card (com 1 terminal só, tudo vira o terminal 0); num = número do ticket;
   dur = segundos em cada uma das seis primeiras etapas (só nos que já nascem concluídos) */
M.CARDS = {
  c0: { num: 38, ag: 0, sk: 'ux', tarefa: 'Ajustar ícones', est: 6, pilha: true, t0: -248, tFim: 0, dur: [20, 40, 110, 50, 0, 28] },
  c1: { num: 41, ag: 0, sk: 'ux', tarefa: 'Tela de login' },
  c2: { num: 42, ag: 1, sk: 'db', tarefa: 'Migrar schema' },
  c3: { num: 43, ag: 2, sk: 'qa', tarefa: 'Testes do login' },
  c4: { num: 44, ag: 0, sk: 'seg', tarefa: 'Auditar login' },
  c5: { num: 45, ag: 1, sk: 'docs', tarefa: 'Docs da API' },
  c6: { num: 46, ag: 2, sk: 'ops', tarefa: 'Soltar versão' },
  c7: { num: 47, ag: 0, sk: 'ux', tarefa: 'Atalhos do teclado' },
}

/* concluídos de antes (já saíram do quadro): só aparecem na lista de concluídos. tFim em segundos de trabalho,
   negativo = antes do instante 0 */
M.HIST = [
  { num: 37, ag: 2, sk: 'qa', tarefa: 'Cobertura do cadastro', dur: [30, 70, 130, 95, 0, 25], tFim: -300 },
  { num: 36, ag: 1, sk: 'db', tarefa: 'Índices do relatório', dur: [15, 45, 210, 60, 80, 30], tFim: -780 },
  { num: 35, ag: 2, sk: 'ops', tarefa: 'Pipeline de build', dur: [10, 30, 95, 40, 0, 65], tFim: -1500 },
  { num: 34, ag: 1, sk: 'docs', tarefa: 'Guia de instalação', dur: [20, 150, 60, 20, 0, 18], tFim: -2400 },
]

/* [segundos de tela, ação, card, ...argumentos]. O momento ?parado=1 é 16,8 s: tem alerta, bloqueio e um concluído */
M.PARADO_EM = 16.8
M.FIM = 37
M.ROTEIRO = [
  [0.5, 'nasce', 'c1'], [1.5, 'nasce', 'c2'], [2.5, 'nasce', 'c3'],
  [3.3, 'move', 'c1', 1, 'lendo o briefing'],
  [4.0, 'nasce', 'c4'],
  [4.8, 'move', 'c1', 2, 'desenhando o botão'],
  [5.4, 'move', 'c2', 1, 'mapeando as tabelas'],
  [5.9, 'move', 'c4', 1, 'lendo o diff'],
  [6.8, 'move', 'c2', 2, 'escrevendo a migração'],
  [7.2, 'move', 'c3', 1, 'lendo os casos'],
  [7.9, 'move', 'c4', 2, 'varrendo dependências'],
  [8.6, 'nasce', 'c5'],
  [9.0, 'move', 'c3', 2, 'escrevendo os testes'],
  [9.6, 'move', 'c5', 1, 'rascunhando o sumário'],
  [10.0, 'nasce', 'c6'],
  [10.4, 'move', 'c3', 3, 'rodando a suíte'],
  [10.8, 'move', 'c6', 2, 'montando o pacote'],
  [11.2, 'alerta', 'c3', 'rodar a suíte (npm run check)'],
  [12.4, 'bloqueia', 'c2', 'Migrar a tabela agora ou manter o schema atual?'],
  [13.0, 'move', 'c4', 3, 'conferindo o resultado'],
  [14.0, 'move', 'c6', 5, 'esperando seu commit'],
  [14.8, 'move', 'c4', 5, 'esperando seu commit'],
  [15.6, 'concluir', 'c4'],
  [18.0, 'permite', 'c3'],
  [18.4, 'pilha', 'c4'],
  [19.5, 'nasce', 'c7'],
  [21.0, 'move', 'c2', 2, 'seguindo a migração'],
  [21.5, 'move', 'c1', 3, 'rodando os testes'],
  [23.0, 'move', 'c7', 1, 'lendo as telas'],
  [24.0, 'move', 'c1', 5, 'esperando seu commit'],
  [25.0, 'concluir', 'c6'],
  [25.8, 'move', 'c2', 3, 'conferindo a migração'],
  [27.0, 'move', 'c5', 2, 'escrevendo a doc'],
  [28.0, 'pilha', 'c6'],
  [28.5, 'concluir', 'c1'],
  [30.0, 'move', 'c2', 5, 'esperando seu commit'],
  [31.4, 'pilha', 'c1'],
  [32.5, 'concluir', 'c3'],
  [35.0, 'pilha', 'c3'],
]

M.ic = (n, c = '') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`
M.fmt = (s) => {
  s = Math.max(0, Math.floor(s))
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}
M.fmtLongo = (s) => {
  s = Math.max(0, Math.floor(s))
  return Math.floor(s / 60) + ' min ' + String(s % 60).padStart(2, '0') + ' s'
}
/* hora do relógio em que algo aconteceu, a partir dos segundos de trabalho */
M.hora = (s) => {
  const t = M.RELOGIO0 + Math.floor(s)
  return String(Math.floor(t / 3600) % 24).padStart(2, '0') + ':' + String(Math.floor((t % 3600) / 60)).padStart(2, '0')
}
