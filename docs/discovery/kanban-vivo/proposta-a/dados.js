/*
 * Roteiro da demonstracao (nada aqui e dado real do app). Cada card tem um trajeto: [segundo, etapa, estado?, texto?].
 * A primeira linha e o nascimento. O mesmo roteiro serve para a simulacao ao vivo e para o ?parado=1, que so
 * avanca o relogio ate T_SNAP sem animar (um momento em que as 7 faixas tem gente).
 */
window.Dados = (function () {
  const ETAPAS = [
    { id: 'pend', curto: 'Pendente', nome: 'Pendente', cor: '--dorme' },
    { id: 'def', curto: 'Em definição', nome: 'Em definição', cor: '--marca' },
    { id: 'exec', curto: 'Executando', nome: 'Executando', cor: '--trab' },
    { id: 'test', curto: 'Testando', nome: 'Testando', cor: '--time-2' },
    { id: 'bloq', curto: 'Bloqueado', nome: 'Bloqueado / aguardando decisão', cor: '--perigo' },
    { id: 'commit', curto: 'Aguardando commit', nome: 'Aguardando commit', cor: '--esp' },
    { id: 'fim', curto: 'Concluído', nome: 'Concluído', cor: '--ok' },
  ];
  // o estado do card quando o trajeto nao diz: a etapa decide
  const ESTADO_DA_ETAPA = { pend: 'pend', def: 'trab', exec: 'trab', test: 'trab', bloq: 'bloq', commit: 'aguarda', fim: 'fim' };

  const AGENTES = {
    a: { id: 'a', terminal: 'servidor', nome: 'Servidor', mono: 'S', cor: '--time-1' },
    b: { id: 'b', terminal: 'painel', nome: 'Painel', mono: 'P', cor: '--time-3' },
    c: { id: 'c', terminal: 'testes', nome: 'Testes', mono: 'T', cor: '--time-5' },
  };

  const SK = { dev: 'dev-product-builder', qa: 'qa-engineer', ux: 'ux-ui-designer', doc: 'tech-writer', arq: 'system-architect', seg: 'security-reviewer' };
  // u = aparece no kanban de um terminal so; v = aparece no ?varios=1
  const CARDS = [
    { id: 'a1', ag: 'a', modos: 'uv', skill: SK.doc, tarefa: 'Revisar os atalhos do kanban', trajeto: [[21, 'pend'], [37, 'def'], [41, 'exec']] },
    { id: 'a2', ag: 'a', modos: 'u', skill: SK.ux, tarefa: 'Contraste do tema escuro', trajeto: [[1.4, 'pend'], [4.8, 'def'], [30, 'exec'], [38, 'test']] },
    { id: 'a3', ag: 'a', modos: 'uv', skill: SK.dev, tarefa: 'Cabeçalho do quadro com o botão do kanban', trajeto: [[2.6, 'pend'], [5.4, 'def'], [8, 'exec'], [25, 'exec', 'perm', 'Rodar npm run smoke'], [28.8, 'exec', 'trab'], [36, 'test'], [43, 'commit']] },
    { id: 'a4', ag: 'a', modos: 'uv', skill: SK.qa, tarefa: 'Prova do anel de contexto', trajeto: [[5, 'pend'], [7.6, 'def'], [11.4, 'exec'], [25.6, 'test'], [33, 'commit']] },
    { id: 'a5', ag: 'a', modos: 'u', skill: SK.arq, tarefa: 'Remover o canal antigo de eventos', trajeto: [[6.2, 'pend'], [9.6, 'def'], [13, 'exec'], [17, 'bloq', 'bloq', 'Falta sua decisão'], [34.5, 'exec', 'trab']] },
    { id: 'a6', ag: 'a', modos: 'uv', skill: SK.ux, tarefa: 'Ícones das sete etapas', trajeto: [[3, 'pend'], [6.6, 'def'], [10, 'exec'], [15.4, 'test'], [21.5, 'commit'], [35.5, 'fim']] },
    { id: 'a7', ag: 'a', modos: 'u', skill: SK.dev, tarefa: 'Tokens de cor por etapa', trajeto: [[0.6, 'pend'], [2, 'def'], [3.4, 'exec'], [6, 'test'], [8.4, 'commit'], [11, 'fim']] },
    { id: 'a8', ag: 'a', modos: 'u', skill: SK.qa, tarefa: 'Escrever os testes do trilho', trajeto: [[4, 'pend'], [6.8, 'def'], [9, 'exec'], [10.6, 'exec', 'perm', 'Instalar a dependência vitest'], [14, 'exec', 'trab'], [31.5, 'test']] },
    { id: 'b1', ag: 'b', modos: 'v', skill: SK.ux, tarefa: 'Tela de login', trajeto: [[0.8, 'pend'], [28, 'def']] },
    { id: 'b2', ag: 'b', modos: 'v', skill: SK.dev, tarefa: 'Lista de pedidos com filtro', trajeto: [[1.8, 'pend'], [5, 'def'], [8.8, 'exec'], [10.6, 'exec', 'perm', 'Editar src/pedidos.ts'], [14, 'exec', 'trab'], [31, 'test']] },
    { id: 'b3', ag: 'b', modos: 'v', skill: SK.ux, tarefa: 'Escolher a biblioteca de gráficos', trajeto: [[3.6, 'pend'], [7, 'def'], [11, 'exec'], [18, 'bloq', 'bloq', 'Falta sua decisão'], [34, 'exec', 'trab']] },
    { id: 'c1', ag: 'c', modos: 'v', skill: SK.arq, tarefa: 'Plano de migração do banco', trajeto: [[2.4, 'pend'], [6, 'def'], [32, 'exec']] },
    { id: 'c2', ag: 'c', modos: 'v', skill: SK.qa, tarefa: 'Testes do fluxo de pagamento', trajeto: [[3.2, 'pend'], [6.4, 'def'], [9.8, 'exec'], [14.2, 'test'], [33, 'commit']] },
    { id: 'c3', ag: 'c', modos: 'v', skill: SK.seg, tarefa: 'Revisão de segurança do login', trajeto: [[0.4, 'pend'], [3, 'def'], [6, 'exec'], [9, 'test'], [12, 'commit'], [16, 'fim']] },
  ];

  /** Todos os eventos do modo, em ordem de tempo. */
  function eventos(varios) {
    const lista = [];
    CARDS.filter((c) => c.modos.includes(varios ? 'v' : 'u')).forEach((c) => {
      c.trajeto.forEach(([t, etapa, estado, extra], i) => {
        lista.push({ t, id: c.id, ag: c.ag, etapa, estado: estado || ESTADO_DA_ETAPA[etapa], extra: extra || '', nasce: i === 0 });
      });
    });
    return lista.sort((x, y) => x.t - y.t);
  }

  return {
    ETAPAS, AGENTES, CARDS, ESTADO_DA_ETAPA, eventos,
    ESCALA: 40, // 1 s da demonstracao = 40 s mostrados no card (para o tempo andar de verdade)
    T_SNAP: 26, // o momento do ?parado=1
    FIM: 46, // fim do roteiro; depois de uma pausa, recomeca
  };
})();
