# F5a · O quadro no desenho da B: moldura, aba da conta, cabeçalho e faixa de estado

Leia antes `_comum.md`. Cartão: `PLANO-EXECUCAO.md` §4 F5 (esta é a primeira metade; a F5b faz respostas
rápidas + campo de escrever, segurar para fechar e dormindo). Mapa do que existe:
`execucao/CORRESPONDENCIA.md`, linhas 21–24 e 29. A F4 já dividiu o CSS (`quadro-moldura.css`,
`quadro-cabecalho.css`, `quadro-estados.css`, `quadro-janelas.css`) e tirou `lousa/CabecalhoQuadro.tsx`
de `QuadroNode.tsx`. A F1 deixou os tokens com os nomes do protótipo (`--papel`, `--tinta`, `--linha`,
`--trab`, `--esp`, `--ok`, `--marca`…) e a F3 os ícones (`componentes/Icone.tsx`, `icones.ts`).

## Referência (é a especificação; modo FIDELIDADE)
Abra: `proposta-c/referencias/inicio.png` (Claude 51 trabalhando, Designer B esperando, Arquiteto pronto),
`tema-escuro.png`, `conta.png`. O código do protótipo está em `proposta-c/index.html`, `estilo.css` e `app.js`
(procure `.quadro`, `.obj`, `.aba`, `.faixa`/estado, `.cab`): copie medidas, raios, sombras e espaçamentos
de lá, trocando cor fixa por token.

## O que se vê
- **Moldura:** cartão `--papel` arredondado com a sombra do protótipo; terminal numa caixa interna com borda
  `--linha`. Esperando = contorno `--esp` (como o Designer B); selecionado = anel `--marca`.
- **Aba da conta** saindo por cima do quadro, à esquerda: bolinha com a letra da conta (P/E…), nome da conta e,
  em cinza, o provedor ("Claude"/"Codex"). É o `ContaDoQuadro` de hoje mudado de lugar e de desenho: o clique
  continua trocando a conta (mesmo menu, mesma função).
- **Cabeçalho:** título grande (nome do agente/quadro), embaixo o papel (subtítulo) e a pasta com ícone
  (`pasta`) ou o ramo (ícone de ramo + "ramo <branch>") em quadro de cópia; à direita os botões como ícones
  Lucide (kanban, celular, print, ampliar, fechar; ao lado e juntar quando existem). Mantenha todos os
  `aria-label`, `title` e as funções atuais; só muda onde ficam e como se desenham.
- **Faixa de estado** logo abaixo do cabeçalho, largura do cartão: ícone + palavra do estado (Trabalhando,
  Esperando você, Pronto) + o detalhe (a frase do aviso de hoje, cortada com reticências); à direita o chip do
  modelo com as barrinhas de esforço (`ModeloDoQuadro`, mesma função de trocar) e o anel do contexto
  (`AnelContexto`). Cores de estado fixas (`--trab`, `--esp`, `--ok` com fundo suave do mesmo tom), iguais nos
  dois temas como na foto. Sem estado conhecido: faixa neutra só com modelo e anel. Encerrado: **sem faixa**
  (decisão da MATRIZ). O selo de hoje (`SeloAgente`, `seloDoAviso`) vira a faixa; se precisar de regra nova
  (qual texto/ícone/classe por estado), ela vai numa função pura com teste ao lado.
- **Quadro de terminal comum** (não agente): moldura e aba iguais, sem faixa; título = nome da pasta.
  Se o protótipo não tiver esse caso, siga o mais próximo e anote como desvio na devolução.

## Pode tocar
`lousa/CabecalhoQuadro.tsx`, `lousa/QuadroNode.tsx`, `lousa/ContaDoQuadro.tsx`, `lousa/ModeloDoQuadro.tsx`
(só desenho), um componente novo `lousa/FaixaEstado.tsx` (+ função pura e teste se houver regra),
`estilos/quadro-moldura.css`, `quadro-cabecalho.css`, `quadro-estados.css`, `estilos/cabecalho.css`, e os
cenários de prova cujos seletores quebrarem (`provas/cenarios/cabecalho.js`, `fatia8.js`, `anel.js`,
`modelo.js`, `escrevendo.js`) só trocando seletor, nunca afrouxando o que a prova confere.
Teto de ~6 arquivos de código + CSS; se não couber, pare e devolva o que falta.

## Não pode
- Tocar em `src/renderer/src/temas/*` (a F2 está mexendo agora, na mesma pasta), `MensagensProntas.tsx`,
  `BotaoFechar.tsx`, `Dormindo.tsx` (são da F5b).
- Mudar o que o main decide, IPC, isolamento de contas, comportamento dos botões.
- Cor fixa nova: só tokens.

## Pronto quando
- `npx vitest run` dos testes tocados passa; `npx tsc --noEmit -p tsconfig.web.json` limpo; eslint limpo nos
  tocados; ≤ 350 linhas.
- Rode `node provas/rodar.mjs front-fotos` e abra `1-lousa.png` e `6-quadro-ampliado.png` ao lado de
  `inicio.png`; liste na devolução cada diferença que sobrou (e por quê). Rode também `cabecalho` e `anel` e
  diga o `ok` de cada uma.
