# Proposta B: linha de metrô

Protótipo estático (`index.html` + `estilo.css` + `etiqueta.css` + `dados.js` + `layout.js` + `app.js`), sem
dependências. Abra o `index.html` direto no navegador. Tudo é inventado (cards, skills, agentes).

## A ideia

A etiqueta é um cartão de vidro flutuante, preso ao cabeçalho do terminal por um conector pontilhado (o mesmo
traço dos conectores da lousa), logo acima dele. Ela é um **mapa de metrô**:

- **Régua no topo:** as sete etapas são estações numa linha. O trecho percorrido acende na cor da etapa do card em
  foco (o que se mexeu por último). A estação mostra quantos cards estão nela.
- **Um trilho por card:** o card é um **vagão** (pílula com ícone da skill, tarefa, "skill · o que faz agora" e
  cronômetro) que anda sobre o seu trilho, de estação em estação. O trecho que ele já andou acende na cor da etapa.
  A cor do avatar é a do agente dono do card.
- **Permissão:** o vagão fica âmbar e pulsa, a estação vira um sino pulsante em `--esp`, aparece a linha
  "Pede permissão · … [Ver no terminal]" e o botão do kanban no terminal ganha o selo. "Ver no terminal" acende o
  contorno do terminal que pediu.
- **Bloqueado:** o vagão para, o trilho vira tracejado em `--perigo` e o motivo aparece em uma linha embaixo.
- **Concluído:** o vagão chega na última estação, mostra o tempo total ("3 min 52 s"), pulsa uma vez e, 3 s depois,
  encolhe e voa para a pilha de concluídos no canto da régua (a pilha tem o número e, no passar do mouse, os tempos).
- **Minimizada:** só uma faixa com a linha miniatura (sete estações e um ponto por card andando) e um chip de estado
  ("1 pede permissão", "3 em andamento", "1 bloqueado"). O selo no botão do terminal chama atenção.
- **Maximizada:** a mesma peça vira o kanban de sete colunas; a régua continua no topo e o card ganha a linha da
  skill e do agente. Os trilhos saem, a pilha vira a própria coluna Concluído.
- **Vários terminais:** os trilhos ficam agrupados por terminal, com a base de cada trilho tingida na cor do agente
  e um conector de cada terminal para a mesma etiqueta.

## Estados pela URL

`?tema=escuro` · `?modo=min` · `?modo=max` · `?varios=1` · `?parado=1` (congela em 16,8 s, o momento mais rico:
permissão pendente, bloqueio, um card recém-concluído e a pilha com 1). Dá para combinar (`?parado=1&varios=1&modo=max`).
Os botões da barra de baixo (só da demonstração) mudam tudo ao vivo e atualizam o endereço.

## Decisões

- **Cor por etapa, só de token:** Pendente `--dorme`, Em definição `--time-2`, Executando `--trab`, Testando `--marca`,
  Bloqueado `--perigo`, Aguardando commit `--time-4`, Concluído `--ok`. A cor aparece em preenchimento, anel e linha
  (contorno ≥ 3:1); **nenhum texto usa cor de etapa**: o texto é `--tinta`/`--tinta-2`, ou o token do estado
  (`--esp`, `--perigo`, `--ok`) sobre o seu fundo suave, pares que o `contrato.ts` já confere em 4,5:1.
- **Estado nunca só por cor:** sino (permissão), octógono com x (bloqueio), check (concluído), borda tracejada
  (pendente), anel girando (trabalhando).
- **Etiqueta cresce para cima:** o terminal não sai do lugar; a etiqueta fica ancorada na base e cresce para cima.
- **Tempo ×20:** 1 s de tela vale 20 s nos cronômetros, para os números parecerem de uma sessão real.
- Fontes Bahnschrift (títulos) e Segoe (corpo), raios 20/12/pílula, vidro e sombras do `tokens.css`. Os temas são
  cópia de `claro.ts` e `escuro.ts` (com os desvios da D87).
- `prefers-reduced-motion`: sem transição nem animação; o vagão aparece na etapa nova, o alerta fica com anel fixo.
  `?parado=1` usa a mesma regra (sem pulso, anel fixo).

## Como a animação funciona

Nada de biblioteca. `layout.js` calcula, para cada card, `--x` (a estação), `--y` (o trilho) e `--w/--h` e escreve
no elemento; o CSS faz o resto com `transition` (vagão `transform` 0,9 s; trecho aceso `width` com a mesma curva,
então a ponta acesa acompanha o vagão). Mudar de etapa é trocar um número. Minimizar/maximizar/mudar o número de
terminais só troca a geometria: o mesmo vagão morfa de pílula em card de coluna. Os conectores são um SVG recalculado
a cada quadro (cotovelo com cantos redondos, pontilhado "andando" em direção à etiqueta; âmbar quando há pedido).

## O que seria preciso no app

1. **Dado:** `KANBAN.md` já traz o card (`**nome** · tarefa · HH:MM`) e a seção (= etapa). Faltam o campo opcional
   `· skill: <nome>` e o **motivo do bloqueio** (hoje não existe: sugiro uma 4ª parte `· motivo: …` só em Bloqueado).
2. **Permissão:** `AvisoAgente` `esperando` com motivo `permissao` já dá o alerta; falta ele carregar o **texto do
   que foi pedido** ("rodar a suíte…") para a linha do vagão. `pergunta` entra como a decisão do bloqueado.
3. **Tempo:** guardar a hora de nascimento do card (a hora do `KANBAN.md` serve) e a de chegada em Concluído.
4. **Tela:** componente `EtiquetaKanban` no `renderer`, três modos (`min`/`normal`/`max`) guardados por quadro;
   conector como aresta do React Flow (a etiqueta como nó preso ao quadro) em vez do SVG fixo daqui.
   Tokens novos: nenhum.
5. **"Ver no terminal":** foca/rola o quadro do agente e acende o contorno `--esp`.

## Pontos fracos (para decidir antes de aprovar)

- **Altura:** seis cards = seis trilhos (~490 px de etiqueta). Funciona em 900 px de janela, mas com mais de ~7
  cards ativos precisa de rolagem ou de agrupar os trilhos (ex.: concluídos sempre na pilha, pendentes numa
  linha só).
- **Cor de etapa x cor de agente:** os dois usam a paleta `--time-*`/estado; em `?varios=1` o avatar (agente) e a
  linha (etapa) podem ter tons parecidos (ex.: teal do agente 1 e `--marca` de Testando). Distingue-se pela forma
  (círculo sólido x linha), mas é o ponto mais frágil; uma saída é fixar as cores das etapas e dar ao agente só um
  monograma.
- **Vagão largo (260 px) sobre estações a ~95 px:** o vagão cobre cerca de três estações; a leitura da etapa vem do
  pino sob o vagão, da guia pontilhada e da régua, não do vagão em si.
- No maximizado o motivo do bloqueio quebra em 2 linhas (a coluna é estreita); nos outros modos é 1 linha.
- Conferido só no Edge (Chromium); a animação ao vivo foi verificada pelo estado (fotos e cliques simulados), não
  gravada em vídeo.

## Fotos (`fotos/`)

`1-normal-claro` · `2-normal-escuro` · `3-minimizado` · `4-maximizado` · `5-varios` ·
`6-varios-maximizado-escuro` · `7-varios-minimizado` (todas com `?parado=1`, 1400×900).
