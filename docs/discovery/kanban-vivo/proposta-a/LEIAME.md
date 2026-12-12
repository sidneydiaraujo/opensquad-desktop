# Proposta A, "Trilho" (kanban ao vivo)

A etiqueta é um **dock colado à direita do terminal**: mesma altura, mesmos cantos (20) e mesma sombra do quadro,
com um fio e um puxador na emenda. As sete etapas são **faixas verticais estreitas**, lado a lado. O card desliza de
uma faixa para a próxima com **movimento de mola** e deixa um **rastro curto** na cor da etapa de destino.

## Como abrir
`index.html` direto no navegador (sem dependência, sem servidor). Estados pela URL:
`?tema=escuro` · `?modo=min` · `?modo=max` · `?varios=1` · `?parado=1` (congela num momento com as 7 faixas
ocupadas, o pedido de permissão pulsando e o rastro da última chegada). Extra: `?reduzir=1` simula
`prefers-reduced-motion`. A barra de baixo troca tudo ao vivo (é só da demonstração).
Passar o mouse num card mostra o card inteiro numa dica de vidro (as faixas são estreitas).

## Decisões
- **Cor por etapa, só de tokens:** Pendente `--dorme`, Em definição `--marca`, Executando `--trab`, Testando
  `--time-2`, Bloqueado `--perigo`, Aguardando commit `--esp` ("esperando você"), Concluído `--ok`.
  A cor da etapa só pinta barra, ponto, anel, ícone e rastro; **texto é sempre `--tinta`/`--tinta-2`** (contraste
  ≥ 4,5:1; `--time-4`, por exemplo, não passa como texto, por isso ficou de fora).
- **Atenção:** permissão = card com fundo `--esp-bg`, anel `--esp` que pulsa e botão "Ver no terminal" (destaca o
  pedido no terminal falso). Bloqueado = `--perigo-fundo`/`--perigo-borda`, motivo em uma linha, uma tremida ao chegar.
  A tecla do kanban no cabeçalho do quadro ganha um ponto âmbar quando o trilho está fechado ou minimizado.
- **Concluído:** o card encolhe (some o texto) e mostra o tempo total.
- **Três tamanhos no mesmo elemento:** normal (faixas), mínimo (7 pontos com contagem + o card em foco; um pontinho
  corre de uma etapa para a outra com rastro), máximo (colunas largas no lugar do terminal, card completo: agente,
  terminal, texto inteiro, trajeto em 7 tracinhos, estado por extenso). O puxador da emenda alterna normal e mínimo; Esc sai do máximo.
- **Vários terminais:** cada card leva o quadradinho do agente (cor `--time-1/3/5` + letra), o mesmo das alças
  coloridas na borda de cada quadro, que "entram" no dock.
- **Honestidade:** o tempo na demonstração é acelerado (1 s = 40 s, "relógio ×40") para o cronômetro andar.

## Como a animação funciona (`movimento.js`)
1. **Mola:** uma curva CSS `linear()` calculada de uma mola amortecida real (leve passar-do-ponto), usada também
   nas transições de largura (normal ↔ mínimo ↔ máximo).
2. **FLIP:** o card troca de faixa no DOM e a Web Animations API o leva do lugar velho ao novo (só `transform`);
   os vizinhos se ajeitam um pouco mais rápido. Entrar = sobe e abre; concluir = o corpo colapsa por CSS.
3. **Rastro:** um traço SVG (gradiente na cor da etapa de destino) corre junto do card, na mesma curva da mola, e some.
4. **Reduzir movimento:** sem `animate()`, sem pulso, sem giro: só troca de estado (o pedido de permissão vira um
   anel grosso fixo). Cobre o `prefers-reduced-motion` do sistema e `?reduzir=1`.

## O que o app precisaria para construir
- **Dados:** o main já vigia o `KANBAN.md` (cards em `## etapa`: `- **nome** · tarefa · HH:MM`). Falta o campo
  opcional `· skill: <nome>` e um parser puro (com teste) que devolva `{id, etapa, tarefa, skill, desde}`; o id estável
  pode ser o nome+tarefa. O tempo do card vem de "desde" (aparece) até o momento em que cai em Concluído.
- **Estado ao vivo:** `AvisoAgente` já traz `trabalhando`, `esperando` (`permissao`, `pergunta`, `login`), `terminou`,
  `parado`, `erro`: permissão = card com `esperando/permissao` na etapa em que está; "Ver no terminal" foca o quadro.
  Um canal novo de IPC em `src/shared/ipc.ts` entrega o kanban parseado ao quadro (evento só com o dado).
- **Tela:** componente irmão do `KanbanDoQuadro.tsx` dentro do `.quadro-cartao`; o botão atual passa a alternar
  fechado/normal. Largura do dock ~760 px no zoom 100% (min 190 px). Mover card = FLIP com `Element.animate`;
  tokens como no `tokens.css` (nenhuma cor nova, exceto os pares de etapa no `contrato.ts` se quiserem).
- **Vários terminais:** o quadro "ligado" ao kanban guarda `kanbanId`; o dock agrega os cards dos quadros com o mesmo id.
- **Pontos fracos conhecidos:** com mais de ~4 cards numa faixa a pilha passa da altura (falta rolagem/agrupar);
  faixas de ~90 px cortam nomes longos de skill em 2 linhas (por isso a dica); 760 px de dock ao lado do terminal
  pesa numa lousa cheia (o mínimo existe por isso).
