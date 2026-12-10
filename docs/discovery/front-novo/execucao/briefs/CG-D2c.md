# CG-D2c · Quadro de site: travamento com vários sites e a página "vazando" ao arrastar

Leia antes `briefs/_comum.md`, `briefs/CG-D2b.md`, `src/main/sites/servico.ts`, `src/main/sites/view.ts`,
`src/main/estado/armazem.ts` e, na tela, `src/renderer/src/lousa/sites/useViewDoSite.ts`, `regrasSite.ts`,
`layoutVivo.ts` e `SiteNode.tsx`.

## O que o Sidney viu (teste à mão no dev, 6 sites abertos)

1. O Electron avisou que a janela não respondia; tudo ficou lento.
2. Ao arrastar a lousa (pan), a página de cada site "vaza" para fora do quadro: ela chega atrasada à posição nova.

## Causa (o Opus conferiu no código)

- A cada quadro de animação do pan, **cada** site manda `site:mostrar` (`useViewDoSite.ts`, `dizerAoMain`), e o main,
  em `ServicoSites.mostrar` (`servico.ts:100`), chama `this.deps.armazem.carregar()`, que faz `readFileSync` +
  `JSON.parse` + zod do `estado.json` **inteiro**, no processo principal. Com 6 sites a 60 fps são centenas de leituras
  síncronas do disco por segundo: o main trava.
- A view nativa anda por IPC, um passo atrás do HTML: durante o movimento ela sempre fica fora do lugar.

## O que fazer

1. **Main sem disco no caminho quente.** Em `ServicoSites.mostrar`: se a view do `id` já existe (e portanto não está
   dormindo), só ajusta retângulo, zoom e visível, **sem** `armazem.carregar()`. O disco só é lido quando a view ainda não
   existe (criar ou acordar). Confira que `dormir` e `remover` tiram a view do mapa (para o próximo `mostrar` acordar
   pelo caminho frio). Em `view.ts`, `definirBounds`, `definirZoom` e `definirVisivel` não chamam o Electron se o valor é
   igual ao último aplicado. Teste em `servico.test.ts`: dez `mostrar` seguidos numa view que existe leem o armazém **uma**
   vez só (conte as chamadas do armazém falso).
2. **Esconder durante o movimento.** Na tela, enquanto a lousa se move (transform do React Flow mudando), o nó é
   arrastado ou redimensionado, a página **some** na hora (um `esconder` só, no começo do movimento) e o corpo mostra o
   monograma e o nome do site, apagados, no lugar. Quando o retângulo medido fica **parado por 150 ms**, a página volta
   com um `mostrar` só. Nada de `mostrar` por quadro de animação. Regra pura com teste em `regrasSite.ts` (ex.:
   `fasesDoMovimento` / `deveMostrarDepoisDeParar(ultimaMudancaMs, agoraMs)` e a detecção de "mudou" pelo retângulo
   arredondado e pelo zoom). O primeiro aparecimento (quadro novo) não espera o movimento: mostra assim que mede.
3. **Custo do observador.** Em `layoutVivo.ts`, confira que, com a lousa em movimento, as medidas (`getBoundingClientRect`,
   `querySelectorAll` dos flutuantes e sobreposições) rodam no máximo uma vez por quadro de animação **para todos os
   sites juntos** (flutuantes e sobreposição medidos uma vez e repartidos), não uma vez por site.

## Pode tocar

- `src/main/sites/servico.ts`, `servico.test.ts`, `view.ts`
- `src/renderer/src/lousa/sites/*` (+ testes), `src/renderer/src/estilos/site.css`

## Não pode

- Lista de sites, permissões, `urlPermitida`, handlers, preload, shared. Nada de `capturePage` ou ler a página.

## Pronto quando

- `npx vitest run src/main/sites src/renderer/src/lousa/sites` verde; `npx tsc --noEmit -p tsconfig.node.json` e
  `-p tsconfig.web.json` limpos; `npx eslint` limpo nos tocados; nenhum arquivo passa de 350 linhas.
- `node provas/rodar.mjs quadro-site` verde (ajuste o cenário só se a regra nova de esperar 150 ms mudar o que ele
  confere: o retângulo final depois do pan continua tendo de bater com o corpo). Copie as fotos para
  `C:\Users\sidne\AppData\Local\Temp\claude\s\153613252060\scratchpad\fotos11c\`.
