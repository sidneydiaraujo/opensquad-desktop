# Proposta B: linha de metrô (v2: tickets + concluídos clicáveis)

Protótipo estático (`index.html` + `estilo.css` + `etiqueta.css` + `ticket.css` + `concluidos.css` + `dados.js` +
`layout.js` + `concluidos.js` + `app.js`), sem dependências. Abra o `index.html` direto no navegador. Tudo é inventado
(cards, skills, agentes).

## O que mudou na v2

1. **Sem analogia de carro.** O "vagão" com duas bolinhas de roda e um pino virou um **ticket de trabalho**:
   canhoto à esquerda na cor da etapa (número do ticket `#41` + sigla da etapa), picote tracejado com dois recortes
   (meia-lua em cima e embaixo) e corpo com ícone da skill, título, cronômetro e "skill · o que faz". O card se prende
   ao trilho por **uma haste fina com uma presilha retangular** na estação atual (marcador num trilho de documento).
   Nenhum círculo no card além do avatar da skill; no modo minimizado o ponto do card virou uma presilha retangular.
2. **Movimento de card, não de veículo.** Ao mudar de etapa o ticket **sobe 3 px e ganha sombra maior** enquanto
   desliza (0,9 s) e **assenta com um leve repique** ao chegar; nesse instante o canhoto troca de cor e o **carimbo** da
   etapa bate (a sigla cresce e assenta, com um piscar curto no canhoto). Sem inclinação, sem enfeite.
3. **Concluídos clicáveis.** O selo "N concluídos" (pilha de tickets pequenos à direita da régua) é um **botão**. Abre,
   dentro da etiqueta, a lista de todos os concluídos, do mais recente ao mais antigo. Cada linha: ícone da skill,
   título, skill · agente, **barra empilhada com o tempo de cada etapa** (cores das etapas), **legenda pequena com os
   números** (Fila 0:38 · Definição 0:40 ...), tempo total, número do ticket e a **hora em que concluiu**. Passar o
   mouse numa fatia destaca a etapa na barra e na legenda e mostra o tempo completo no `title`.
   - Fecha com o botão **Voltar ao quadro**, com **Esc** ou clicando de novo no botão que abriu; o foco volta para ele.
   - **Minimizada:** o chip "✓ N" (nome completo no `title`) abre a mesma lista e a etiqueta cresce o necessário.
   - **Maximizada:** a coluna Concluído mostra só os 2 mais recentes e o botão "Ver os N concluídos" abre o resto;
     o chip do cabeçalho também abre.
   - A simulação gera concluídos de verdade (4 de antes da sessão + os que concluem durante a simulação); a lista
     se atualiza com a etiqueta aberta. Estado de URL: **`?concluidos=1`** abre a lista (combina com tudo).

## A ideia (continua igual)

A etiqueta é um cartão de vidro flutuante, preso ao cabeçalho do terminal por um conector pontilhado, logo acima dele.
Ela é um **mapa de metrô**:

- **Régua no topo:** as sete etapas são estações numa linha. O trecho percorrido acende na cor da etapa do card em
  foco (o que se mexeu por último). A estação mostra quantos cards estão nela.
- **Um trilho por card:** o ticket fica preso ao seu trilho e anda de estação em estação. O trecho já percorrido
  acende na cor da etapa. A cor do avatar é a do agente dono do card.
- **Permissão:** o canhoto vira âmbar com sino e "PEDE", a borda fica âmbar com brilho pulsante, a estação vira um sino
  pulsante, aparece a linha "Pede permissão · … [Ver no terminal]" e o botão do kanban no terminal ganha o selo.
- **Bloqueado:** canhoto e borda em `--perigo`, trilho tracejado e o motivo em uma linha embaixo.
- **Concluído:** canhoto "FEITO" em `--ok`, mostra o tempo total, carimba e, 3 s depois, encolhe e voa para a pilha.
- **Minimizada:** só uma faixa com a linha miniatura, o chip de estado e o chip de concluídos.
- **Maximizada:** o mesmo ticket vira card de coluna; o canhoto vira a **faixa de cima** (picote horizontal, recortes
  nas laterais) e os trilhos saem.
- **Vários terminais:** trilhos agrupados por terminal, base tingida na cor do agente, um conector por terminal.

## Estados pela URL

`?tema=escuro` · `?modo=min` · `?modo=max` · `?varios=1` · `?concluidos=1` · `?parado=1` (congela em 16,8 s: permissão
pendente, bloqueio, um card recém-concluído e 5 na pilha). Dá para combinar (`?parado=1&varios=1&modo=max`). Os botões
da barra de baixo (só da demonstração) mudam tudo ao vivo e atualizam o endereço.

## Decisões

- **Cor por etapa, só de token:** Pendente `--dorme`, Em definição `--time-2`, Executando `--trab`, Testando `--marca`,
  Bloqueado `--perigo`, Aguardando commit `--time-4`, Concluído `--ok`. Nenhum texto usa a cor da etapa diretamente.
- **Texto no canhoto passa de 4,5:1.** No claro o canhoto é a cor da etapa a 92% misturada com `--tinta` (o pior par,
  `--time-4` com branco, vai de 4,13 para 4,59); no escuro é a cor cheia com `--marca-tx`. Conferido para as oito cores
  nos dois temas (mínimo 4,59 no claro, 6,55 no escuro). Sigla em 9 px/600 em caixa alta, número em 14 px/700.
- **Estado nunca só por cor:** sigla da etapa no canhoto, sino (permissão), octógono com x (bloqueio), check
  (concluído), borda tracejada (pendente), anel girando (trabalhando).
- **O ticket só "vira" quando chega:** a posição e o trecho aceso do trilho vão para a etapa nova na hora; a cor, a
  sigla e o carimbo esperam os 900 ms da viagem (no JS, `vis` x `est`). Parado (`?parado=1`) e
  `prefers-reduced-motion` aplicam na hora, sem levantar nem carimbar.
- **Forma recortada por máscara, sombra por filtro:** `.tkc` tem `mask` em duas metades (sem `mask-composite`) e a sombra
  vem de `drop-shadow` no `.tkf` por fora dela, então a sombra acompanha os recortes e a borda não vaza.
- **A lista de concluídos troca o mapa de lugar** (o mapa some, a lista entra, a etiqueta cresce para cima a partir do
  terminal, até 372 px de lista; depois rola). Escolhi isso a sobrepor um painel para não esconder cards em andamento
  pela metade e porque o Esc/Voltar tem um destino óbvio.
- **A pilha só conta quem já pousou nela** (3 s depois de concluir); a lista mostra todos os concluídos, inclusive o
  que acabou de concluir. Na foto parada isso dá "5" na pilha e 6 linhas na lista.
- **Tempo ×20:** 1 s de tela vale 20 s nos cronômetros. A hora de conclusão parte de 14:20 no instante zero.
- Fontes Bahnschrift (títulos) e Segoe (corpo), raios 20/12/pílula, vidro e sombras do `tokens.css`. Os temas são
  cópia de `claro.ts` e `escuro.ts` (com os desvios da D87), mais três sombras e dois números do canhoto, só locais.

## Como a animação funciona

Nada de biblioteca. `layout.js` calcula `--x` (estação), `--y` (trilho), `--w/--h` de cada ticket e o CSS faz o resto
com `transition`. Mudar de etapa é trocar um número: o ticket desliza por `transform` (0,9 s), o trecho aceso do trilho
cresce com a mesma curva. O JS marca `anda` durante a viagem (levanta 3 px, sombra maior) e, aos 900 ms, tira a marca
(assenta), troca a etapa visível e alterna `p0`/`p1` para reiniciar a animação do carimbo. Minimizar, maximizar e mudar
o número de terminais só troca a geometria: o mesmo ticket morfa de ticket horizontal em card de coluna. Os conectores
são um SVG recalculado a cada quadro. O tempo por etapa vem de `dur[]`, acumulado cada vez que o card muda de etapa.

## O que seria preciso no app

1. **Dado:** `KANBAN.md` já traz o card (`**nome** · tarefa · HH:MM`) e a seção (= etapa). Faltam o campo opcional
   `· skill: <nome>`, o **motivo do bloqueio** (4ª parte `· motivo: …` só em Bloqueado) e um **número de ticket** (pode
   ser a ordem de nascimento).
2. **Tempo por etapa (novo, é o que a lista de concluídos precisa):** guardar a hora em que o card entrou em cada etapa
   (um log `card, etapa, hora` ao lado do `KANBAN.md`, ou campo `· etapas: 0:38,0:40,1:42…` ao concluir). Sem isso só
   dá para mostrar o tempo total. O histórico de concluídos também precisa sobreviver à limpeza do `KANBAN.md`.
3. **Permissão:** `AvisoAgente` `esperando` com motivo `permissao` já dá o alerta; falta ele carregar o **texto do que
   foi pedido**. `pergunta` entra como a decisão do bloqueado.
4. **Tela:** componente `EtiquetaKanban` no `renderer`, três modos (`min`/`normal`/`max`) guardados por quadro, mais o
   estado "lista de concluídos" (aberta/fechada); conector como aresta do React Flow. Tokens novos: nenhum de cor
   (as três sombras do ticket e `--can-pct`/`--can-mix` seriam variáveis locais do componente).
5. **"Ver no terminal":** foca/rola o quadro do agente e acende o contorno `--esp`.

## Pontos fracos (para decidir antes de aprovar)

- **Altura:** seis cards = seis trilhos (~490 px de etiqueta). Funciona em 900 px de janela, mas com mais de ~7 cards
  ativos precisa de rolagem ou de agrupar trilhos. Para caber com 3 terminais apertei o espaçamento (passo de 52 px).
- **Cor de etapa x cor de agente:** os dois usam a paleta `--time-*`/estado; em `?varios=1` o avatar (agente) e o
  canhoto (etapa) podem ter tons parecidos (ex.: teal do agente 1 e `--marca` de Testando). Distingue-se pela forma
  (círculo x canhoto retangular) e pela sigla, mas continua o ponto mais frágil.
- **Sigla em 9 px:** "DEFINIÇÃO" é a mais larga e cabe com folga pequena no canhoto de 58 px; em tela de baixa
  densidade pode ficar no limite de leitura. O `title` do ticket traz tudo por extenso.
- **Presilha pequena:** a haste tem 3 px visíveis entre o ticket e o trilho; em 1x ela lê como "pino", só em tela 2x
  fica claro que é uma presilha. Se incomodar, trocar por uma haste maior custa 6 px por trilho.
- **Lista com agente repetido:** com 1 terminal todos os cards são do mesmo agente, então a coluna "skill · agente"
  repete "Claude 51"; com `?varios=1` fica variada.
- **Barra de etapas curtas:** etapa menor que 1 s some da barra (fatia mínima de 4 px nas demais); no real convém
  agrupar etapas abaixo de alguns segundos.
- Conferido só no Edge (Chromium), com `mask`, `drop-shadow` e `color-mix`. A animação ao vivo foi verificada com
  capturas em tempo real (foto 10) e por simulação de cliques/teclas via DevTools (abrir, Esc, Voltar, chip, botão do
  maximizado, `?concluidos=1`, lista aberta durante a simulação, `prefers-reduced-motion`); não foi gravada em vídeo.

## Fotos (`fotos/`, todas 1400×900, `?parado=1`)

`1-normal-claro` · `2-normal-escuro` · `3-minimizado` · `4-maximizado` · `5-varios` · `6-varios-maximizado-escuro` ·
`7-concluidos-claro` (`?concluidos=1`) · `8-concluidos-escuro` · `9-varios-minimizado` · `10-movendo-claro` (sem
`parado`, captura em tempo real: o ticket #41 levantado no meio da viagem, ainda com a sigla da etapa anterior).
