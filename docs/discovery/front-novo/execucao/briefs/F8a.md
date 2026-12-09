# F8a · Barra vertical e gavetas: a casca, Arquivos e Histórico

Leia antes `_comum.md` e `_geometria-pedido4.md` (a lateral deixa de empurrar a lousa: isso é seu).
Cartão: `PLANO-EXECUCAO.md` §4 F8. Mapa: `execucao/CORRESPONDENCIA.md` linhas 14–17 e 43. A gaveta
**Quadros** (lista de quadros por conta e por repositório, repositório compartilhado, pastas recentes) é da
**F8b**, que vem depois de você: deixe o lugar dela pronto (veja abaixo), sem o conteúdo.

## Referência (modo FIDELIDADE)
- `proposta-c/referencias/inicio.png`: barra vertical branca à esquerda (`left:14px; top:74px`), em dois
  blocos: em cima as 3 gavetas (ícones: quadros = grade 2×2, histórico = relógio com seta, arquivos =
  documento); embaixo as ferramentas de hoje (selecionar ativo em `--marca` cheio, mão, | terminal, sticky,
  T, formas, frame, templates, | desfazer, refazer).
- `gaveta-arquivos.png`: gaveta alta por cima da lousa colada na barra: título "Arquivos", botão de
  recolher (ícone de painel) à direita, campo "Buscar arquivo em <pasta>", a árvore (chevrons, ícone de
  arquivo, linha ativa com fundo `--papel-2`, selo "novo", bolinha `--esp` onde o agente escreve).
- `gaveta-historico.png`: a mesma gaveta com o histórico.
- `gaveta-quadros.png` e `tema-escuro_gaveta-quadros.png`: o formato da gaveta (o conteúdo é da F8b).
- Protótipo: `proposta-c/index.html`, `estilo.css`, `app.js` (procure `.barra`, `.gaveta`, `gaveta=`).

## Como é hoje
`lateral/Lateral.tsx` (abas Pastas | Histórico, recolhe numa faixa com `›`, guarda a escolha em
`lateral/recolher.ts`, o Ctrl+K "lateral" alterna por `alternarLateral()`), `lateral/AbasLateral.tsx`,
`lateral/Historico.tsx`, `explorador/Explorador.tsx` (árvore + `SecaoCompartilhada`). A lateral fica no
fluxo de `.app-corpo` (`styles.css`) e empurra a lousa. A barra vertical é `lousa/barra/BarraFerramentas.tsx`
(+ `IconesBarra.tsx`, `ferramentas.ts`), hoje flutuando ao lado da lateral.

## O que fazer
- A lateral vira **uma gaveta por vez** por cima da lousa: `'quadros' | 'historico' | 'arquivos'` ou fechada.
  Estado e preferência em `lateral/recolher.ts` (ou um `lateral/gaveta.ts` novo + teste): qual gaveta está
  aberta, gravada como hoje; a preferência antiga `lousa.lateralRecolhida` continua valendo (recolhida =
  fechada). `alternarLateral()` continua funcionando para o Ctrl+K. Ofereça `abrirGaveta(nome)` /
  `aoMudarGaveta(cb)` no mesmo padrão de ouvintes, para a barra chamar sem tocar em `Lousa.tsx`.
- Barra: o grupo das 3 gavetas no alto da `BarraFerramentas` (botão ativo quando a gaveta está aberta;
  clicar de novo fecha), e a barra no lugar da geometria combinada. O botão "terminal" (`>_`) só entra se já
  houver uma função de criar quadro que a barra alcance sem tocar em `Lousa.tsx`; senão, desvio.
- Gaveta **Arquivos** = o `Explorador` de hoje dentro da casca nova (título, recolher, campo de busca).
  O campo filtra a árvore já carregada por nome, se couber numa função pura com teste; se não couber,
  deixe o campo para a F8b e anote. A `SecaoCompartilhada` sai da gaveta Arquivos e vai para a Quadros
  na F8b: por agora, mantenha-a onde está.
- Gaveta **Histórico** = `Historico.tsx` na casca nova.
- Gaveta **Quadros**: crie só a casca (título "Quadros e pastas", recolher) com um ponto de montagem
  vazio `{/* F8b */}`, para a F8b preencher.
- `styles.css`: a lateral sai do fluxo (a lousa ocupa tudo). O `Leitor` (hoje entre a lateral e a lousa)
  tem que continuar abrindo e legível: se ficar coberto, ponha-o à direita da gaveta e anote.

## Pode tocar
`lateral/*` (inclusive novos), `explorador/Explorador.tsx` (só a casca), `lousa/barra/BarraFerramentas.tsx`,
`lousa/barra/IconesBarra.tsx`, `lousa/barra/ferramentas.ts` (+ teste), `estilos/barra-ferramentas.css`,
`estilos/historico.css`, `estilos/explorador.css`, `styles.css` (só `.app-corpo`/`.area-lousa`/lateral),
e os cenários `provas/cenarios/lateral.js`, `historico.js`, `ferramentas.js`, `modo.js` só trocando
seletor, nunca afrouxando o que conferem.

## Não pode
`Lousa.tsx`, `App.tsx`, `topo/*`, `QuadroNode.tsx`, `CabecalhoQuadro.tsx`, os CSS do quadro, `lousa.css`,
`envio.css`, `terminal.css`, `cabecalho.css`. A lógica da árvore (`arvore.ts`, `useArvore.ts`, `vigiar.ts`,
`useEscritas.ts`) e do histórico (`sessao.ts`) não muda.

## Pronto quando
- `npx vitest run src/renderer/src/lateral src/renderer/src/explorador src/renderer/src/lousa/barra`,
  `npx tsc --noEmit -p tsconfig.web.json` e eslint limpos; ≤ 350 linhas.
- O Opus roda `lateral`, `historico`, `navegar`, `ferramentas`, `modo` e a `front-fotos` (`2-lateral.png`) e
  compara com `inicio.png`, `gaveta-arquivos.png`, `gaveta-historico.png`.
