# Fatia 47 — kanban ao vivo (proposta B aprovada, D97)

Pedido do Sidney (12/12): o kanban deixa de ser só o `KANBAN.md` e vira um **quadro visual ao vivo**, numa etiqueta
presa ao terminal. Ele avaliou duas propostas e aprovou a **B revisada** em 14/12 ("o kanban ficou bom, pode
implementar"): `docs/discovery/kanban-vivo/proposta-b/` (leia o `LEIAME.md` e as fotos `fotos/1..10`). O que vale é
o visual e a animação da B: ticket com canhoto (número + sigla da etapa), picote, presilha, régua de estações, o
ticket levanta 3 px ao andar e carimba a sigla na chegada, alerta âmbar de permissão, bloqueio em `--perigo`,
concluído voa para a pilha, e o selo de concluídos abre a lista com o tempo por etapa.

## Decisões (D97)

1. **O dado continua no `KANBAN.md`** (os agentes já o mantêm). Formato do card, compatível com o antigo:
   `- **nome** · tarefa · HH:MM`, com dois campos opcionais antes da hora: `· skill: <nome>` (a skill ou subagente
   que faz a tarefa) e, só em Bloqueado, `· motivo: <poucas palavras>`. Card antigo sem os campos continua valendo
   (sem skill, o ticket mostra o nome do agente). A regra que vai ao agente (`regra()` em `kanban.ts`) ensina os
   dois campos.
2. **O main é quem lê e lembra.** `src/main/kanban/` ganha:
   - `cards.ts` (puro): `lerCards(texto)` → cards com etapa (índice de `ETAPAS`, achada pelo nome da seção sem o
     emoji), nome, tarefa, skill, motivo e hora. Linha que não é card é ignorada; seção desconhecida também.
   - `historico.ts` (puro): `atualizarHistorico(hist, cards, agora)` → o histórico novo. Cada card vira um
     **registro** com número de ticket (ordem de nascimento no projeto, nunca reaproveitado), hora em que nasceu,
     a lista `etapas: {etapa, desde}[]` (cada mudança de etapa acrescenta uma) e `fim` ao chegar em Concluído.
     **Identidade:** mesmo nome + mesma tarefa (sem diferenciar maiúscula e espaço); o que sobrar, sumiu um card e
     apareceu outro do **mesmo nome** na mesma leitura = o mesmo card, que mudou de texto (pareia na ordem do
     arquivo). Card que some sem concluir sai do histórico; concluído fica (até os 100 mais recentes), mesmo que
     limpem o `KANBAN.md`. Primeira leitura de um kanban com cards: nascem agora, na etapa em que estão; o que já
     está em Concluído entra como concluído sem tempo por etapa (tempo desconhecido, a tela mostra "—").
   - `rastreador.ts` (Node): segue cada `KANBAN.md` em uso com `fs.watchFile` (1 s; o `fs.watch` perde a troca de
     arquivo por renomeação no Windows), relê, atualiza e grava o histórico em
     `<userData>\kanban-vivo\<sha1 do caminho, 16 letras>.json` (nunca na pasta do projeto, nunca em `~/.claude*`),
     e avisa a tela. Começa a seguir quando um agente abre com kanban (`prepararKanban` achou ou criou o arquivo) e
     quando a tela pede o painel de um quadro. Falha de disco: `log('warn')` e segue sem histórico.
3. **IPC** (`src/shared/ipcKanban.ts`, o `ipc.ts` está no teto): `kanban:ler` recebe **só o `quadroId`** e devolve
   o `PainelKanban` daquele quadro (o main resolve o projeto, o arquivo e os nomes); `kanban:mudou` (main → tela)
   entrega só a `chave` do kanban que mudou, e a tela pede de novo. A tela nunca manda nem recebe caminho.
4. **Quem aparece na etiqueta:** por padrão, os cards **deste terminal** (nome do card = `nomeDoCard` do quadro) e
   os dos terminais **ligados a ele por linha do time** (`Ligacao`, D39) que usam o mesmo kanban: é assim que se
   "interligam vários terminais a um kanban". Um botão no cabeçalho da etiqueta troca para **"Projeto todo"** (todos
   os cards do arquivo). Com mais de um terminal, os trilhos se agrupam por terminal e o avatar ganha a cor dele.
5. **Permissão e pergunta** vêm do estado do agente que a tela já tem (`useAtencao(quadroId)`: `esperando` com
   motivo `permissao` ou `pergunta`, e a `mensagem` do Claude). O card ativo mais recente daquele terminal vira o
   alerta (canhoto âmbar "PEDE", sino, a linha com a mensagem e "Ver no terminal", que foca o terminal). O botão
   do kanban no cabeçalho ganha o selo de alerta, mesmo com a etiqueta fechada.
6. **Botão do cabeçalho:** clicar **abre e fecha a etiqueta** (antes ligava e desligava). Ligar e desligar o kanban
   do agente (A24) passa para um interruptor no cabeçalho da etiqueta, com o mesmo aviso de quando vale. Kanban
   desligado: a etiqueta mostra "Kanban desligado neste agente" e o botão Ligar.
7. **Etiqueta:** presa ao quadro (filha do nó do React Flow, acima do cabeçalho, alinhada ao botão), com o conector
   pontilhado até o botão; anda e escala com o quadro. Três modos (mínimo, normal, máximo) e a lista de concluídos;
   aberta/fechada e o modo ficam **por quadro** em `preferencias` (chave nova `lousa.kanbanVivo`, JSON
   `{ [quadroId]: { aberta, modo } }`), nunca no `localStorage`. Esc fecha a lista; o foco volta ao botão.
8. **Design system:** cores só de token, uma por etapa (Pendente `--dorme`, Em definição `--time-2`, Executando
   `--trab`, Testando `--marca`, Bloqueado `--perigo`, Aguardando commit `--time-4`, Concluído `--ok`); as três
   sombras e os números do canhoto são variáveis locais do componente. `prefers-reduced-motion`: troca na hora, sem
   levantar nem carimbar. Contraste do canhoto como no LEIAME da B (≥ 4,5:1 nos dois temas).
9. **Contagem igual (ponto fraco da B):** o selo e a lista contam os mesmos concluídos. A sigla de Em definição
   vira `DEF.` (a B usava `DEFINIÇÃO`, apertada em 9 px).

## Tarefas

- **T47.1 (main):** `cards.ts`, `historico.ts`, `rastreador.ts`, `handlers/kanban.ts`, o preload, a regra com
  `skill:`/`motivo:` e o começo do rastreio em `prepararKanban`. Testes de `cards`, `historico` e da regra.
- **T47.2 (tela):** `src/renderer/src/kanban/` (etiqueta, ticket, régua, lista de concluídos, `layout.ts` puro com
  teste, `useKanbanVivo.ts`), CSS próprio (`kanban-*.css`), `KanbanDoQuadro.tsx` vira o botão que abre, e a chave
  `lousa.kanbanVivo`.
- **T47.3 (prova e docs):** prova `kanban-vivo` (sem Claude: o PowerShell do agente escreve e move cards; confere
  o ticket andar, o alerta, o concluído com tempo, os três modos, a lista, as fotos claro e escuro); a prova
  `kanban` passa a ligar pelo interruptor da etiqueta; D97, ARQUITETURA, FUNCIONALIDADES, roteiro (itens novos),
  ESTADO, diário e `CLAUDE.md` (prova nova).

## Pronto quando

`npm run check` verde; provas `kanban-vivo`, `kanban` e `front-fotos` com `ok: true`; as fotos da etiqueta parecem
as da proposta B (normal, mínimo, máximo, concluídos, claro e escuro); a versão 0.5.3 gerada.
