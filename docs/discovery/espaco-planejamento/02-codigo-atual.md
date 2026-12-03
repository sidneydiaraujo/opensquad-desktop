# 02 - O código atual como base para o espaço de planejamento (estilo Miro)

Leitura feita em 03/12/2026, só leitura, sobre o commit `1c9472d`. Tudo abaixo vem do código; onde é estimativa ou
memória minha (não verificada no repositório), está marcado. Caminhos relativos a `C:\Users\sidne\pessoal\lousa-ia`.

Resumo honesto antes dos detalhes: a base existe, mas é uma base de "quadros de terminal com uma nota de brinde", não
de um canvas de planejamento. A nota é um nó isolado, sem conectores, sem formas e sem nenhum indício de uso real.
Quase tudo que o Miro tem (conector livre, frame, z-order, desfazer, copiar/colar, seleção por caixa como gesto
principal) teria de ser construído, e três pontos do código atual brigam com a ideia: o esquema do layout, a lista
`ligacoes` (só para agentes) e os eventos de conexão (que assumem quadro).

---

## 1. Lousa (React Flow)

### 1.1 Como quadros e notas viram nós

- `src/renderer/src/lousa/Lousa.tsx:37` - `nodeTypes = { quadro: QuadroNode, nota: NotaNode }`, declarado fora do
  componente (senão o React Flow recria tudo a cada render). Todo tipo novo de bloco entra aqui.
- `Lousa.tsx:38-45` - opções fixas do `<ReactFlow>`: `colorMode: 'dark'`, `minZoom 0.2`, `maxZoom 2`,
  `zoomOnDoubleClick: false`, `deleteKeyCode: null` (a tecla Delete não apaga nada), sem `onlyRenderVisibleElements`,
  sem `snapToGrid`, sem `connectionMode`. A montagem do `<ReactFlow>` está em `Lousa.tsx:196-216`.
- `src/renderer/src/lousa/nos.ts:57-88` - `montarNos(estado, acoes)`: um nó `quadro` por item de `estado.quadros`
  (`position`, `style.width/height`, `dragHandle: '.cabecalho-quadro'`, `data` com quadro, perfil, repo, rótulo...).
  Quadro cujo repo não existe mais some (`nos.ts:61-62`).
- `src/renderer/src/lousa/notas.ts:19-28` - `montarNotas`: um nó `nota` por item de `estado.notas`, com
  `dragHandle: '.cabecalho-nota'`. `notas.ts:14` define a união `NoLousa = QuadroNo | NotaNo`; o código da lousa é
  tipado por essa união (`useVistasSalvas.ts:13`, `useLigacoes.ts:36`, `useNotas.ts:8`), então um terceiro tipo de nó
  exige abrir a união e tocar nesses arquivos.
- `Lousa.tsx:122-132` - `useMontarNos`: a cada mudança de `estado` refaz todos os nós e os junta com os da tela
  (`juntarComAtuais`).
- `nos.ts:47-54` - `caixaDoNo`: lê x, y, largura e altura do nó (largura vem de `width`, `style.width` ou `measured`).

### 1.2 Seleção, arraste, zoom

- Seleção é a do React Flow (sem `selectionOnDrag`, sem `selectionMode`: nada configurado em `src/renderer`). O gesto que
  o app documenta é "Ctrl+clique no cabeçalho ou Shift+arrastar no vazio" (`BarraEnvio.tsx:9-10`). Arrastar no vazio
  move a vista (padrão do RF), o contrário do Miro. Botão do meio também move (`usePanoMeio`, `Lousa.tsx:176`).
- `Lousa.tsx:83-90` `useAlvos`: só nós de `type === 'quadro'` contam como alvo ("nota selecionada não conta").
  `alvos.ts:20-22` acha os quadros existentes lendo o DOM por `[data-quadro]`; a nota usa `data-nota`
  (`NotaNode.tsx:54`), então nunca é alvo nem origem de nada por esse caminho.
- Arraste só pelo cabeçalho: `dragHandle: '.cabecalho-quadro'` / `'.cabecalho-nota'` (`nos.ts:74`, `notas.ts:25`). Num
  bloco de forma/texto estilo Miro o corpo todo precisa arrastar, e o texto editável precisa de `nodrag`.
- Duplo clique no vazio abre a janela "Novo quadro" (`Lousa.tsx:188` + `useNovoQuadro.ts:61-69`). Colide com o gesto
  Miro de duplo clique = criar/editar texto.
- Zoom 0,2 a 2 (`Lousa.tsx:40-41`). O quadro lê o zoom com `useStore((s) => s.transform[2])` (`QuadroNode.tsx:92`), e a
  "vista de cima" (D46, `docs/DECISOES.md:212`) para de desenhar o terminal quando ninguém consegue ler. Esse padrão de
  nível de detalhe por zoom já existe e serve aos blocos.
- Não encontrei desfazer/refazer, copiar/colar de nós nem duplicar na lousa (a busca só acha Ctrl+Z dentro do
  terminal). Apagar é pelo "x" de cada nó (`NotaNode.tsx:69`, `BotaoFechar`).

### 1.3 Salvar layout

- `src/renderer/src/lousa/useSalvarLayout.ts:9-11` - `layoutDosNos`: manda todos os nós (`quadros: nos.map(...)`) com
  `{id, caixa}` mais o viewport. `useSalvarLayout.ts:49-58`: só dispara quando termina um arraste ou redimensionar
  (`dragging === false` / `resizing === false`); espera 500 ms (`:7`, `:40-47`). Chama `window.lousa.lousa.salvarLayout`.
- Canal: `src/shared/ipc.ts:99` (`lousa:salvarLayout`), tipo `LayoutLousa` em `ipc.ts:136`, handler em
  `src/main/handlers/lousa.ts:10-12`.
- **Armadilha nº 1 para blocos novos.** `src/main/lousa/layout.ts:15-18` valida com zod `quadros: array(Item).max(5000)` e
  `Caixa` com `largura` e `altura` mínimas de 50 (`layout.ts:10-11`). Um texto de uma linha, um conector curto ou uma
  seta de 20 px de altura faz o zod recusar o layout inteiro (o `handle()` lança em `src/main/ipc.ts:24`) e a lousa para
  de salvar posições. E `aplicarLayout` (`layout.ts:23-32`) só reconhece ids de `estado.quadros` e `estado.notas`: id de
  um tipo novo é ignorado em silêncio (comentário em `:25`). Mover um bloco novo "funcionaria" na tela e nunca seria
  gravado.
- A tela é dona da geometria em movimento (`useNodesState`, `Lousa.tsx:166`); o main guarda o último layout recebido.
  `juntarComAtuais` (`juntarNos.ts:21-38`) preserva position/width/height da tela quando o estado recarrega.

### 1.4 Vistas (`vistas.ts`)

- `src/renderer/src/lousa/vistas.ts:8-14` `aplicarVista`: devolve cada nó à caixa guardada; nó que nasceu depois fica onde
  está. Barramento de pedidos via Ctrl+K (`:16-27`) e lista publicada para a paleta (`:29-47`).
- `useVistasSalvas.ts:42-51` guarda a vista com o mesmo `layout` de todos os nós; main em `src/main/handlers/vistas.ts:13-16`
  e `src/main/vistas/servico.ts`. Esquema `Vista` com `caixas: record(id -> Caixa)` em `src/main/estado/esquema.ts:54`; até
  20 vistas (D35, `docs/DECISOES.md:136`). Crescimento: cada vista copia a caixa de todos os nós; com 500 blocos e 20
  vistas são ~10 mil caixas no `estado.json` (estimativa minha).

### 1.5 Ligações/linhas entre agentes (`linhas.ts`, `useLigacoes`, `LinhaTime`)

- Modelo: `Ligacao {id, de, para, modo, pausada, pedida}` (`src/shared/model.ts:207-215`; zod em `esquema.ts:56-63`) é
  "o quadro A entrega o trabalho ao quadro B" (D39), com regras de time em `src/shared/time.ts`: `ligacoesValidas`
  (`time.ts:74-80`) só aceita agente Claude de contas combinando; `esquema.ts:118-124` (`semPontasSoltas`) descarta na
  leitura toda ligação cujo `de`/`para` não seja id de quadro.
  - Consequência: `Ligacao` não serve para "bloco -> agente" nem "bloco -> bloco". Reaproveitar a lista as descartaria na
    próxima abertura do app. Precisa de uma lista própria (seção 3).
- Arestas: `linhas.ts:63-85` `montarArestas` (`type: 'time'`, `sourceHandle: 'saida'`, `targetHandle: 'entrada'`, seta
  `MarkerType.ArrowClosed`); `LinhaTime.tsx:25-59` desenha `BaseEdge` com `getBezierPath` e rótulo via `EdgeLabelRenderer`.
  `edgeTypes` fixo em `useLigacoes.ts:28`.
- Handles: só `BolinhasTime.tsx:10-29` (um `target` à esquerda, um `source` à direita), só em agente Claude. Nó sem `<Handle>`
  não recebe aresta no React Flow (conhecimento do RF; aqui o nó nota não tem handle).
- `useLigacoes.ts:198-207` devolve o objeto `flow`, espalhado no `<ReactFlow>` (`Lousa.tsx:198`): `edges`, `onConnect`,
  `onConnectEnd`, `isValidConnection` etc. É uma só fonte de arestas e um só conjunto de callbacks, todos assumindo que as
  duas pontas são quadros:
  - `onConnect` -> `acoes.ligar(c.source, c.target)` (`:158`) chama `window.lousa.time.ligar` com ids de bloco, e o main recusa;
  - `fimDaLinha`/`soltouLonge` (`:99-113`): soltar uma linha no vazio cria um colega novo a partir do nó de origem
    (`acoes.colega(de, ...)`, `:122`). Puxar uma linha de um bloco e soltar no vazio dispararia isso com id de bloco;
  - `isValidConnection` = `podeLigar` de quadros (`:154-157`).
  Conector de bloco precisa de callbacks despachados por tipo de nó, ou de um segundo conjunto de edges e handlers.

### 1.6 Desempenho (R4.23) e quantos nós a lousa aguenta

- `src/renderer/src/lousa/juntarNos.ts:3-8` explica a mudança de 08/11: antes, cada mudança de estado refazia o `data` de
  todos os quadros e o RF redesenhava todos ("pesa com 20+"). Agora o nó cujo `data` não mudou campo a campo (`mesmoDado`,
  `:10-19`) mantém o mesmo objeto e o RF o pula. Também troca busca O(n²) por `Map` (`:22`). Diário: `docs/diario/2026-11.md:42`
  (R4.23): "desempenho sem trava (eco mediano 27 ms)".
- **Não existe medição de quantos nós a lousa aguenta.** O cenário `provas/cenarios/desempenho.js` mede latência de digitação
  (eco da tecla) e atraso da tela com poucos terminais (t1 e t2 na prova base, t1 a t5 com `brilho`, `:36-39`) e a árvore da pasta
  de usuário, nunca centenas de nós. Teto conhecido: o xterm WebGL usa até 14 contextos (`src/renderer/src/componentes/desenhista.ts:6-7`;
  acima disso, desenho normal). O código foi pensado e provado para dezenas de quadros, não para centenas de blocos.
- Sem `onlyRenderVisibleElements` (`Lousa.tsx:38-45`): todos os nós ficam no DOM. Cada nota renderiza markdown (`NotaNode.tsx:43`,
  memoizado por texto). 300 blocos simples com poucos terminais é plausível; 300 notas com markdown mais terminais xterm não
  está provado e precisa de um cenário `provas/` novo antes de prometer.

---

## 2. Nota e o envio ao agente

### 2.1 Nota hoje

- Dados: `src/shared/model.ts:266-270` `Nota {id, texto (até 20 mil letras), caixa}`; no estado em `EstadoSalvo.notas?`
  (`model.ts:202`) e `EstadoTela.notas?` (`:277`). zod: `src/main/estado/esquema.ts:52` (`texto: z.string().max(20000)`).
- Main: `src/main/notas/servico.ts` - `criar` (`:51-59`, usa `lugarLivre`: a nota nunca nasce em cima de outra coisa, o oposto do
  Miro), `salvar` (`:62-68`, lança se passar de 20000 letras ou se a nota não existe), `remover` (`:71-74`). Handlers
  `src/main/handlers/notas.ts:10-18`; canais `ipc.ts:82-84` e API em `ipc.ts:243-248`.
- Tela: `NotaNode.tsx:39-95` (markdown via `renderizarMarkdown`, `leitor/markdown.ts:7,20`, com `html: false`; editar =
  `<textarea className="nodrag nowheel">` `:74-82`; salva 500 ms após a última tecla `:8-33`; `NodeResizer` `:55`),
  `useNotas.ts:15-47` (criar no centro da vista, salvar, remover), `notas.ts` (nó e `comTextoDaNota`). Paleta Ctrl+K "Nova nota"
  em `src/renderer/src/paleta/itens.ts:90`.
- Decisão: D34 (`docs/DECISOES.md:131-135`): lista própria, "fora dos quadros" para não mexer no tipo `Quadro`.

### 2.2 Como a nota vai ao agente

- Gesto: clicar "➤ Mandar" no cabeçalho da nota (`NotaNode.tsx:61-67`) -> `mandarAosAlvos(texto)` (`mandar.ts:8-21`).
- Alvos: `alvosAgora()` (`alvos.ts:24-26`, `escolherAlvos` `:6-10`) = quadros selecionados; sem seleção, o último quadro em que o
  usuário clicou ou digitou (`useUltimoQuadro`, `:29-41`); sem nenhum, aviso "Clique num quadro..." (`mandar.ts:10-13`). Clicar
  no "Mandar" da nota não apaga o "último quadro": ele é gravado em `pointerdown`/`focusin` dentro de `[data-quadro]`
  (`alvos.ts:32-33`).
- O que vai para o terminal: o texto cru da nota (markdown), via `enviarMensagem` (`escrever.ts:8-10`) -> `digitarMensagem`
  (`src/shared/digitar.ts:35-40`): escreve o corpo, espera, escreve `\r`.
  - Multilinha vai como colagem entre `\x1b[200~` e `\x1b[201~` (`digitar.ts:7-8, 24`), senão cada linha seria enviada sozinha.
    Uma linha só vai direto.
  - `PAUSA_ENTER_MS = 150` (`src/shared/contratoClaude.ts:40`): texto e Enter juntos o Claude trata como colagem e não envia
    (D21). A verificação no contrato é "manual" (`contratoClaude.ts:98`).
- Limites: `terminais:escrever` aceita até 1 000 000 caracteres (`src/main/handlers/terminais.ts:20`); a nota tem teto de 20 000.
  O Mãozinha não tem limite próprio para o que o Claude aguenta numa colagem; o comportamento do Claude Code com colagem de 20 mil
  letras não foi verificado aqui (memória minha: ele colapsa colagens grandes num marcador; confira antes de depender).
- Para uma seleção de blocos, hoje não há nada: `useAlvos` só seleciona quadros, e quem decide o conteúdo é a tela (manda texto
  bruto, não ids). `mandarAosAlvos` também não confere o estado do agente: escreve direto, sem o `podeDigitar`
  (`shared/compactar.ts:16`) que o fluxo do time usa para só digitar com o agente parado e `claude.exe` vivo. Mandar com o agente
  "trabalhando" empilha texto na caixa dele; para quadro dormindo conta como "sem terminal aberto" (D62).
- `BarraEnvio.tsx:17-62`: com 2+ quadros selecionados, uma barra no pé manda uma frase digitada a todos. Não envia nota nem bloco.

### 2.3 A nota é útil hoje? Resposta honesta

**Não há evidência de uso.** O que existe:
- Foi construída em um dia (20/10/2026; o `NotaNode.tsx` tem um único commit, `61120fb`, nunca mais alterado) e tem prova automática
  (`provas/cenarios/notas.js`, verde).
- O diário só cita a nota depois disso como cenário de regressão (`docs/diario/2026-11.md:24,26,33,42`). Nenhuma frase pedindo
  mudança na nota, nenhum bug de uso.
- O roteiro de aceite tem o item 64 (`docs/aceite/roteiro.md:107`) desmarcado, como todos os itens (131 caixas `[ ]`, zero `[x]`).
  Nem o aceite manual da nota foi registrado.
- D34 diz "plano, lista de tarefas ou rascunho de um pedido"; não há sinal de que isso virou hábito.

Conclusão crítica: a premissa "o Mandar da nota funciona e é desejado" é hipótese não validada. O mecanismo (alvos por seleção ou
último quadro, digitar como colagem) é sólido e testado, mas a feature em si ainda não provou valor. Construir o espaço de
planejamento sobre ela é apostar em algo que o próprio dono não demonstrou usar.

---

## 3. Estado: salvar, migrar, validar

- Arquivo `%APPDATA%\lousa-ia\estado.json`; `src/main/estado/armazem.ts:74-104`. **`carregar()` roda a cada operação**: lê o arquivo,
  `JSON.parse`, `migrar`, `lerTolerante` (valida cada item com zod, `esquema.ts:127-147`) e, se descartou itens, guarda cópia
  `.antes-<ms>` (`armazem.ts:63-72`, máx. 5 cópias `:41`). `salvar` faz `SchemaEstado.parse` do estado inteiro, `writeFileSync`
  síncrono com `JSON.stringify(valido, null, 2)` em `.tmp` e `renameSync` (`:96-102`).
  - Custo: toda gravação (cada pausa de 500 ms de digitação numa nota, cada arraste, cada vista) lê, valida e reescreve o arquivo
    todo na thread principal do Electron, a mesma que repassa a saída de todos os terminais (node-pty). Sem número medido; com
    poucos KB é irrelevante, com milhares de blocos (cada um com texto de até 20 mil letras) deixa de ser. O tamanho máximo não
    está limitado em lugar nenhum além de `layout.ts:16` (5000 caixas por layout) e das 20 000 letras por nota.
- Validação: `SchemaEstado` (`esquema.ts:66-76`) com `versao: z.literal(2)`; leitura tolerante item a item (`itens()` `:86-98`):
  item fora do formato sai sozinho e o resto abre (R1.2). `notas`, `vistas`, `ligacoes` são `optional()`.
- **Estado novo em app antigo perde dados.** `lerTolerante` monta o estado só com os campos que conhece (`esquema.ts:135-145`);
  uma lista `blocos` gravada por versão nova some no primeiro `salvar` de uma versão antiga (mesmo efeito do zod, que remove chaves
  desconhecidas). Quem alterna entre instaladores perderia blocos.
- Migração: `src/main/estado/migrar.ts:1-38` só trata v1 -> v2 (molduras). Não há migração incremental; adicionar listas opcionais
  sem subir a versão é o caminho que a base já usa (notas, vistas, ligacoes).
- Tipos: `EstadoSalvo` `src/shared/model.ts:194-205`; `EstadoTela` `:272-280`; entrega à tela em `src/main/handlers/lousa.ts:13-24`
  (`notas: estado.notas ?? []`).
- **Onde caberia**: `blocos?: Bloco[]` e `conectores?: Conector[]` ao lado de `notas`/`ligacoes` em `EstadoSalvo`/`EstadoTela`
  (`model.ts:202-204, 277-279`), schemas irmãos de `Nota` em `esquema.ts:52`, parse tolerante em `lerTolerante` (`:142-144`),
  `semPontasSoltas` (`:118-124`) estendido para limpar conector sem ponta, e `handlers/lousa.ts:20` com mais dois campos. `Bloco`
  como união discriminada (`texto`, `forma`, `frame`, `nota`...). Mudam junto, obrigatoriamente: `layout.ts:23-32`
  (`aplicarLayout`), `layout.ts:10-11` (mínimo 50), `useSalvarLayout.ts`, vistas e um serviço de blocos novo no main.
- Alternativa que a própria D33 já usou (`docs/DECISOES.md:127-129`): arquivo à parte (`mensagens.json`). Para centenas de blocos com
  texto vale tirar os blocos do `estado.json` (arquivo próprio, ou um por lousa), porque cada arraste reescreve o estado inteiro hoje.
  Decisão a tomar antes de começar.

---

## 4. Ponte agente <-> app (MCP local)

### 4.1 O que existe

- Servidor HTTP em `127.0.0.1`, porta aleatória: `src/main/mcp/servidor.ts:131-209`. Chave por quadro: `chaves: Map<chave, quadroId>`
  (`:134`), `configDo(quadroId)` cria 32 bytes hex e devolve o `--mcp-config` (`:165-179`), `esquecer` revoga ao fechar o quadro
  (`:182-184`). Corpo limitado a 64 KB (`:115`, `lerCorpo` `:211-225`); prazo de cada chamada 6 min (`:123`, campo `timeout`).
- Protocolo: `src/main/mcp/protocolo.ts` - JSON-RPC com `initialize`, `ping`, `tools/list` (`DEFINICOES`), `tools/call` (`:21-31`).
  `conferirPedido` (`:75-83`): só `POST /mcp`, `Host == 127.0.0.1:<porta>`, sem `Origin`, `Bearer` de 64 hex.
- Ferramentas: `src/main/mcp/ferramentas.ts` - `criar_colegas` e `esperar_colegas` (`:7-8`), `FERRAMENTAS_NO_CLAUDE` (`:11`), interface
  `Ferramentas` com só `criar` e `esperar` (`:23-26`), zod `ArgumentosCriar` (`:28-34`), `DEFINICOES` (`:56-86`), `REGRA_COLEGAS`
  (`:92-103`, vai no `--append-system-prompt` e é a forma de o Claude saber das ferramentas).
- Implementação por quadro: `src/main/montar/time.ts:138-146` (`ferramentas: (id) => ({ criar, esperar })`).
- Despacho fixo, não por tabela: `protocolo.ts:52-61` (`executar`) tem `if (name === ESPERAR) ... if (name !== CRIAR) falha`. A
  mensagem de erro de `criar` (`:58`) é específica de colegas.
- Liga ao agente: `src/main/handlers/terminais.ts:44-47` (`mcpDoQuadro` -> `agentes.prepararMcp`), `src/main/terminais/alvo.ts:42, 66-76`
  (só provedor `claude`: `perfil.provedor === 'claude' ? arquivosDoClaude(...) : {}`), e a permissão sem perguntar em
  `src/main/agentes/ponte.ts:135` (`permissions.allow = FERRAMENTAS_NO_CLAUDE`).
- Main -> tela: `src/main/montar/janelas.ts:5-9` `enviarParaJanelas(canal, payload)` (só o dado); exemplo `IPC.timeColegaCriado`
  (`ipc.ts:94`, `montar/time.ts:113`; preload `src/preload/index.ts:96`; API `ipc.ts:271`).

### 4.2 Dá para o agente LER e ESCREVER blocos? Sim, com estes passos

1. `ferramentas.ts`: constantes (`ler_blocos`, `escrever_blocos`), entradas em `FERRAMENTAS_NO_CLAUDE` (senão o Claude pede permissão a
   cada chamada, `ponte.ts:135`), `DEFINICOES`, zod dos argumentos, ampliar `Ferramentas`.
2. `protocolo.ts:52-61`: trocar o `if` por uma tabela nome -> executor. Ponto mais frágil (tem teste: `protocolo.test.ts`).
3. `montar/time.ts:138` (ou um `montar/lousa.ts` novo): implementar as ferramentas por `quadroId`, usando um serviço de blocos no main
   (irmão de `notas/servico.ts`, com `Armazem`). **Dono do estado dos blocos: o main** (`armazem`); a tela é projeção. Já é a regra do
   projeto (`CLAUDE.md`: "quem decide é o main").
4. Evento main -> tela novo: `ipc.ts` (`blocos:mudou`, payload com os blocos alterados ou removidos) + `enviarParaJanelas` + preload + um
   `useEffect` na tela que faz merge em `estado` (como `aoColegaCriado`, `useLigacoes.ts:141-145`). O `juntarComAtuais` já preserva a
   geometria que o usuário está mexendo.
5. `alvo.ts:68-70`: acrescentar a regra do board ao `--append-system-prompt` (`REGRA_COLEGAS` hoje só fala de colegas).
6. Só vale para agentes abertos depois da mudança: `--mcp-config`, `settings` e regra são gravados ao abrir o terminal
   (`handlers/terminais.ts:34-49`). Quem já roda não ganha a ferramenta até reabrir (o app já reabre agente para kanban e celular, A24/A33).
7. Contrato com o Claude: a ferramenta nova entra em `shared/contratoClaude.ts` e na prova `contrato-claude`; e na lista "Para mexer em..." do
   `CODEBASE_MAP`.

Pontos críticos de projeto:
- **Escopo por quadro, não global.** A chave já identifica o quadro (`servidor.ts:134`). A ferramenta deve devolver apenas blocos ligados a esse
  quadro (o "ligar bloco a agente" vira a autorização). Sem isso, qualquer agente lê o board inteiro, inclusive o escrito para outra conta
  (agente da conta da empresa lendo o que o usuário escreveu pensando no projeto pessoal): vazamento entre contas, que é a razão de ser do produto.
- **Tamanho.** O pedido do agente é limitado a 64 KB (`servidor.ts:115`), bom para escrita. A resposta não tem limite no servidor; o Claude Code
  trunca ou avisa saída de MCP grande (memória minha: em torno de 25 mil tokens; não verificado aqui). Paginar ou resumir (`ler_blocos` com
  filtro por frame ou ids, texto curto por bloco) em vez de despejar tudo.
- **Escrita concorrente.** Usuário editando o texto e agente escrevendo no mesmo bloco: último a gravar vence; `notas:salvar` manda o texto inteiro
  (`servico.ts:62-68`). Para blocos, `rev` por bloco ou operações pequenas (adicionar, atualizar campo, remover), recusando `atualizar` com `rev`
  velha. `aplicarLayout` só mexe em caixas (`layout.ts:26-31`), então mover bloco não apaga o que o agente escreveu.
- **Codex fica de fora**: não recebe MCP (`alvo.ts:42`). Para agentes Codex só sobra "mandar como texto digitado".
- **Prompt injection entre agentes.** Conteúdo de bloco escrito por um agente e lido por outro é entrada não confiável. As ferramentas devem marcar a
  origem (usuário ou agente) e a regra do prompt deve dizer que texto de bloco é dado, não instrução.

---

## 5. Regras que restringem a feature

| Regra (fonte) | O que implica para blocos |
|---|---|
| Isolamento entre contas (`CLAUDE.md`; `src/main/perfis/ambiente.ts`) | Bloco não tem conta, mas o agente tem. Ler e escrever bloco só pelo canal do quadro (chave MCP por quadro) e só blocos ligados a ele. Nada de variável de ambiente nova, nada gravado em `~/.claude*`. Lousa "global" lida por duas contas é vazamento. Enviar bloco a agente de outra conta deve ser gesto explícito do usuário. |
| "A tela só manda ids" (`CLAUDE.md`; D11) | "Ligar bloco ao agente" e "enviar seleção" mandam ids (`blocoIds`, `quadroId`); o main lê o conteúdo do `armazem` e monta o texto. Hoje a nota quebra isso de leve: a tela manda texto cru por `terminais:escrever` (`NotaNode.tsx:65` -> `escrever.ts`), canal que aceita 1 MB para qualquer terminal (`handlers/terminais.ts:20`). Para blocos, canal novo `blocos:enviar {blocoIds, quadroId}`. |
| Canal IPC novo: ipc.ts -> handle() com zod -> preload (`CLAUDE.md`) | Todo canal de bloco (criar, atualizar, remover, ligar, enviar e o evento `blocos:mudou`) segue esse caminho. Schemas zod com lista fechada de tipos, cores (enum ou `#rrggbb`), `max` de texto e de itens. Evento main -> tela entrega só o dado. |
| Teto de 350 linhas por arquivo (lint, `eslint.config.*:34`) | `Lousa.tsx` tem 236, `useLigacoes.ts` 210, `QuadroNode.tsx` 267, `useEstadoLousa.ts` 126: não cabe colocar edição de bloco, atalhos e ferramentas dentro deles. Cada tipo de bloco em arquivo próprio (`BlocoTexto.tsx`, `BlocoForma.tsx`, `FrameNode.tsx`), regras puras em `blocos.ts` com `*.test.ts`. `max-lines-per-function` 80 e `complexity` 12 (avisos) incomodam um `switch` por tipo: usar tabela. |
| `html:false` no markdown (`leitor/markdown.ts:7`) | Texto de bloco, do usuário ou do agente, só renderiza por `renderizarMarkdown`. Nada de HTML ou SVG cru escrito pelo agente; formas são dados (`{tipo, cor, ...}`) desenhados por componentes nossos. `dangerouslySetInnerHTML` já é usado em `NotaNode.tsx:90`: tudo que o alimenta passa por esse renderizador. Imagens viram texto (`markdown.ts:9-12`): imagem em bloco é decisão nova (caminho de arquivo, CSP). |
| Segurança do Electron (`src/main/security.ts`, `window.ts`, `ipc.ts:13-31`) | `secureWebPreferences` não muda. `handle()` recusa origem de fora do app. O servidor MCP já exige Host, sem Origin, Bearer; ferramenta nova não abre outra porta nem aceita sem chave. Conteúdo vindo do agente é não confiável: validar com zod no main antes de gravar e antes de mandar à tela. |
| Versões fixas, sem dependência nova sem decisão (`CLAUDE.md`, "Armadilhas") | Sem libs de desenho (tldraw, perfect-freehand etc.) sem registrar em `docs/DECISOES.md`. Sem compilador C++ no PC: só dependências JS puras. |
| Regra de negócio em função pura com teste ao lado (`CLAUDE.md`) | Posicionamento, quais blocos estão num frame, ordem de z, montagem do texto enviado ao agente: tudo em `src/shared` ou `lousa/*.ts` puro, com teste. |
| Uma tarefa por vez, `npm run check` verde, um commit (`CLAUDE.md`) | A feature é grande demais para uma tarefa: precisa virar fatias em `docs/plano/` (modelo + persistência, formas e texto, conectores, frames, ponte MCP, templates). |

---

## 6. Riscos técnicos de estender o React Flow

API confirmada em `node_modules/@xyflow/react` 12.12.0 e `@xyflow/system` 0.0.83 (`dist/esm/types`).

1. **Edges só entre nós.** `Edge` tem `source`/`target` (id de nó) e `sourceHandle?`/`targetHandle?` (`system/dist/esm/types/edges.d.ts:8-14`).
   Seta que começa ou termina no vazio não existe pronta. Duas saídas: (a) nó "ponto" invisível como extremidade (cria nós fantasmas na lista
   e no layout; `semPontasSoltas` precisa saber), (b) camada SVG própria (perde seleção, hit-test, `onEdgeClick` e minimapa). O nó também
   precisa de `<Handle>` para receber aresta; hoje só o agente Claude tem (`BolinhasTime.tsx`). O Miro liga em qualquer lado: precisa de
   handles nos quatro lados (ou `ConnectionMode.Loose`, `system/.../types/general.d.ts:110-113`, para source-source) e de arestas
   "flutuantes" calculadas por geometria (`useInternalNode` está exportado, `react/dist/esm/index.d.ts:29`, mas o cálculo é nosso). Os
   callbacks de conexão atuais (`useLigacoes.ts:154-158, 99-113`) tratam toda conexão como ligação do time e soltar no vazio cria colega.
2. **Texto editável dentro do nó.** Precisa de `nodrag nowheel` no campo (a `NotaNode` já faz, `NotaNode.tsx:75`). `deleteKeyCode: null`
   (`Lousa.tsx:41`) faz Delete/Backspace não apagarem bloco; Escape sai da edição (`:81`). Ctrl+K é capturado na fase de captura pela paleta, e
   atalhos de ferramenta (V, T, R...) colidiriam com a digitação nos terminais xterm da mesma janela. O duplo clique do app já tem dono
   (`Lousa.tsx:188`, abre "Novo quadro"): criar texto pede outro gesto ou uma ferramenta ativa (modo).
3. **Mão livre.** O RF não tem. Dá para usar `ViewportPortal` (`react/dist/esm/index.d.ts:13`; "mesmo viewport, mesmas coordenadas, afetado por
   zoom e pan") com um `<svg>`, mas: a ordem de camada em relação aos nós não é configurável (traço por cima do terminal?); a entrada de caneta
   ou mouse disputa com o pan (`panOnDrag`, `usePanoMeio`); cada traço é uma lista de pontos que incha o `estado.json` (cada arraste regrava
   tudo, seção 3). Biblioteca de traço suave é dependência nova. Recomendo cortar a mão livre da primeira versão.
4. **Sobreposição e z-index.** `zIndex` por nó existe (`nodes.d.ts:51`); `elevateNodesOnSelect` é `true` por padrão (`component-props.d.ts:555-559`);
   `zIndexMode` é `'basic'` por padrão (`:645-653`; `'auto'` trata seleção e sub flows, `'manual'` desliga). Não há "trazer para frente / enviar
   para trás" pronto: guardar `z` no bloco e aplicar. Selecionar um bloco o eleva e o põe acima do terminal vizinho. A regra de hoje é que nada
   nasce em cima de nada (`quadros/lugar.ts`, `notas/servico.ts:54`): para formas e frames isso precisa mudar.
5. **Frames/grupos com `parentId`.** O RF suporta (`parentId`, `extent: 'parent'`, `expandParent`, `nodes.d.ts:50-61`), mas: a `position` do filho
   é relativa ao pai (hoje todas as caixas guardadas são absolutas: `quadro.caixa`, `nota.caixa`, `Vista.caixas`, `layout.ts`); `caixaDoNo`
   (`nos.ts:47-54`) leria posição relativa como absoluta; mover o frame mexe em todos os filhos; o RF espera o pai antes dos filhos no array
   de nós (do conhecimento do RF, não confirmado nos tipos). Um quadro com terminal que trocasse de pai seria remontado, e remontar xterm é
   caro (o processo continua no main, `CLAUDE.md`, mas a tela refaz o buffer). Alternativa mais segura: o frame não é pai, é um retângulo atrás,
   e "o que está dentro" é calculado por geometria (função pura com teste); mover o frame move quem está dentro por regra nossa.
6. **Desempenho com 300+ blocos junto de terminais.** Nada está medido (1.6). Custos conhecidos: sem `onlyRenderVisibleElements`
   (`component-props.d.ts:331`; ligar desmonta nós fora da tela, e com terminais força remontar xterm); `useMontarNos` recria o `data` de
   todos a cada mudança de `estado` e depende do `juntarComAtuais` (`Lousa.tsx:128-131`); `LinhaTime` usa hooks por aresta (`useRepasse`,
   `useAtencao`); `layoutDosNos` manda todos os nós a cada arraste (`useSalvarLayout.ts:9-11`) e o main revalida e reescreve o arquivo
   inteiro de forma síncrona (seção 3); o minimapa desenha todos (`Lousa.tsx:93-105`); o limite de 14 contextos WebGL (`desenhista.ts:7`).
   Exigir um cenário `provas/cenarios/blocos-300.js` com 300 blocos e alguns terminais medindo eco e atraso, igual ao `desempenho`, antes
   de aceitar a feature.
7. **Sem desfazer.** Não há desfazer na lousa. Num espaço onde o agente também escreve, "o agente apagou meus blocos" sem desfazer é o pior
   caso. Precisa pelo menos de lixeira lógica (`removido` por N minutos) ou histórico por operação; o `armazem` só guarda 5 cópias `.antes-`
   e só quando descarta itens (`armazem.ts:63-72`).
8. **Vistas e altura automática.** `aplicarVista` (`vistas.ts:8-14`) restaura `position` absoluta e largura/altura fixas: quebra com frames
   filhos (risco 5) e com blocos de altura automática (texto que cresce).
9. **Estado novo em app antigo** (seção 3): registrar em `docs/DECISOES.md` e, se importar, subir `versao` para 3 com recusa de abrir estado mais novo.

---

## O que reaproveitar, o que mudar, o que não dá

| Peça | Situação | Onde | Observação |
|---|---|---|---|
| Nó React Flow com `NodeResizer`, `nodrag nowheel`, `dragHandle` | Reaproveitar | `NotaNode.tsx:39-95` | Molde do bloco de texto; `data-nota` vira `data-bloco` |
| `useNodesState` + `juntarComAtuais` (R4.23) | Reaproveitar | `Lousa.tsx:166`, `juntarNos.ts:21` | Mantém geometria viva e evita redesenho em massa |
| Persistência por debounce de 500 ms e `lousa:salvarLayout` | Mudar | `useSalvarLayout.ts`, `layout.ts:10-32` | Tirar o mínimo de 50, aceitar tipos novos |
| `Nota` como lista própria no estado com zod tolerante | Reaproveitar o padrão | `esquema.ts:52,142`, `model.ts:202` | Listas novas `blocos` e `conectores`, sem subir a versão (cuidado com app antigo) |
| `estado.json` único, escrita síncrona e carga completa por operação | Mudar | `armazem.ts:74-104` | Com centenas de blocos, arquivo próprio ou gravação por lote; medir antes |
| Salvar texto de nota pelo main (`notas:salvar`) | Reaproveitar, ampliando | `notas/servico.ts`, `handlers/notas.ts` | Serviço de blocos no main como dono; `rev` por bloco |
| Nota atual | Reaproveitar como tipo de bloco "texto" | `NotaNode.tsx`, `notas.ts` | Migrar `notas` para `blocos` sem perder dados; sem evidência de uso |
| `Ligacao` (linhas do time) | Não dá para reusar | `shared/model.ts:207`, `esquema.ts:118-124`, `shared/time.ts:74` | Só agente Claude entre quadros; ligação com bloco seria descartada na leitura. Criar `Conector` |
| Arestas, `onConnect`, `onConnectEnd`, `isValidConnection` | Mudar | `useLigacoes.ts:154-207` | Hoje tudo assume quadro e soltar no vazio cria colega; despachar por tipo de nó |
| `LinhaTime` com `getBezierPath` | Reaproveitar o molde | `LinhaTime.tsx:25-59` | Edge custom (`edgeTypes`) com rótulo via `EdgeLabelRenderer` |
| Handles (`BolinhasTime`) | Mudar | `BolinhasTime.tsx:10-29` | Só em agente Claude; blocos precisam de handles nos 4 lados ou arestas flutuantes |
| Conector para o vazio (seta solta) | Construir | - | O RF só liga nó a nó; nó-ponto invisível ou camada própria |
| Mão livre | Não dá (v1) | - | Sem suporte no RF; custo de estado e dependência nova |
| Formas (retângulo, elipse, losango...) | Construir | - | Componentes próprios dirigidos por dados; sem HTML cru (`html:false`) |
| Frames | Construir, sem `parentId` na v1 | `nodes.d.ts:50-61` | Retângulo atrás e inclusão por geometria (função pura) em vez de nó-pai |
| z-order (frente e trás) | Construir | `nodes.d.ts:51` | Guardar `z` no bloco; `elevateNodesOnSelect` vai cobrir terminais |
| Seleção por caixa como gesto principal | Mudar com cuidado | `Lousa.tsx:38-45`, `usePanoMeio` | Hoje arrastar no vazio move a vista; as provas `selecao` e `fatia8` dependem disso |
| Seleção -> alvos do envio | Reaproveitar o padrão | `alvos.ts:6-26`, `Lousa.tsx:83-90` | Hoje só `type==='quadro'`; separar "blocos selecionados" de "quadro destino" |
| Digitar no agente (texto, 150 ms, Enter, colagem) | Reaproveitar | `shared/digitar.ts:21-40`, `contratoClaude.ts:40` | Montar o texto no main (`blocos:enviar` com ids) e checar `podeDigitar` |
| `BarraEnvio` (mensagem a 2+ quadros) | Reaproveitar a ideia | `BarraEnvio.tsx:17-62` | Hoje manda frase digitada, não bloco |
| Servidor MCP (chave por quadro, 64 KB, Host/Origin/Bearer) | Reaproveitar | `mcp/servidor.ts`, `protocolo.ts:75-83` | Já é a ponte certa e segura; o escopo por quadro é o controle de privacidade |
| Registro de ferramentas MCP | Mudar | `protocolo.ts:52-61`, `ferramentas.ts:11,23,56` | `if` vira tabela; `FERRAMENTAS_NO_CLAUDE` e regra no prompt; só Claude, só ao reabrir |
| Evento main -> tela | Reaproveitar | `montar/janelas.ts:5`, `ipc.ts:94` | Novo `blocos:mudou`; merge na tela como `aoColegaCriado` |
| Agente Codex lendo ou escrevendo blocos | Não dá | `terminais/alvo.ts:42` | Sem MCP para Codex hoje; só texto digitado |
| Markdown seguro | Reaproveitar | `leitor/markdown.ts` | Todo texto de bloco passa por aqui |
| Desfazer, copiar/colar, duplicar, atalhos de ferramenta | Construir | - | Não existem na lousa; agente escrevendo exige desfazer |
| "Vista de cima" por nível de zoom | Reaproveitar o padrão | `QuadroNode.tsx:92`, D46 | Blocos também simplificam abaixo de certo zoom |
| Vistas salvas | Mudar | `vistas.ts`, `esquema.ts:54` | Caixas absolutas e crescimento com muitos blocos |
| Templates editáveis | Construir | - | Template = conjunto de blocos e conectores relativos a uma origem, em dado fechado; entra pelo serviço de blocos |
| Prova de desempenho com muitos nós | Construir | `provas/cenarios/desempenho.js` | Hoje só poucos terminais; falta o cenário com centenas de blocos |
