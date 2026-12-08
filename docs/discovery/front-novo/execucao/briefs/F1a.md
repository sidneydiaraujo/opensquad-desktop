# F1a · Contrato de tema, tokens com os nomes do protótipo, contraste testado

Leia antes `briefs/_comum.md`. Cartão: `PLANO-EXECUCAO.md` §4 F1 (esta é a primeira metade; a F1b liga a
janela, o xterm e o React Flow). Decisões D84, D86, D87 em `docs/DECISOES.md`.

## Decisões do Sidney que valem aqui (08/12)
- O app adota os **nomes de token do protótipo** (`--chao`, `--ponto`, `--papel`, `--papel-2/3`, `--linha`,
  `--linha-forte`, `--tinta`, `--tinta-2/3`, `--trab`, `--trab-bg`, `--esp`, `--esp-bg`, `--ok`, `--ok-bg`,
  `--dorme`, `--dorme-bg`, `--term-bg/-tx/-dim`, `--sombra-1/2`, `--nota`, `--nota-tx`, `--marca`,
  `--marca-tx`, `--r-objeto`, `--r-interno`, `--r-pilula`, `--f-titulo/corpo/mono`), trocados **todos de uma
  vez**. O terminal segue o tema (isso é da F1b).
- **Claro é o padrão**; escuro é escolha.

## Referência
- Valores: `docs/discovery/front-novo/proposta-c/estilo.css` linhas 1–33 (`body[data-tema=claro|escuro]`)
  e o `--marca` (procure no arquivo; turquesa `#0E8F9B` no claro, `#2CC5D2` no escuro).
- Fotos: `proposta-c/referencias/inicio.png` (claro) e `tema-escuro.png` (escuro). Abra as duas.
- Hoje: `src/renderer/src/estilos/tokens.css` (um escuro só, nomes `--fundo`, `--painel`, `--cartao`,
  `--borda`, `--texto`, `--apagado`, `--lousa`, `--lousa-pontos`, `--quadro`, `--brilho`, `--destaque`,
  `--ambar`, `--raio-pilula`...).

## Pode tocar (a partir de `src/renderer/src/`)
- **Novos:** `temas/contrato.ts`, `temas/claro.ts`, `temas/escuro.ts`, `temas/contraste.ts` +
  `temas/contraste.test.ts`, `temas/aplicar.ts`, `temas/preferencias.ts` + `temas/preferencias.test.ts`.
- `estilos/tokens.css` (encolhe: fica o que não é cor por tema — raios, fontes, `--t`, blur — e o bloco do
  React Flow; as cores passam a vir de `temas/`).
- `main.tsx`: aplicar o tema salvo **antes** do primeiro render.
- **Script de renome** (fora do repositório):
  `C:\Users\sidne\AppData\Local\Temp\claude\s\153613252060\scratchpad\renome-tokens.mjs`.

## Não pode
- Rodar o script de renome no repositório (outros colegas estão mexendo em `quadro.css`, `QuadroNode.tsx`,
  `topo/`, `lousa/blocos/`; o Opus roda o script quando todos terminarem). Teste-o numa cópia temporária.
- Tocar qualquer outro CSS/TSX além dos listados, `componentes/tema.ts`, `Lousa.tsx`, `src/main`, `preload`.

## O que fazer
1. **Tabela de renome** (antigo → novo), escrita como comentário no topo de `temas/contrato.ts`. Sugestão
   a conferir contra o uso real (grep de cada token): `--fundo`/`--lousa` → `--chao`; `--lousa-pontos` →
   `--ponto`; `--painel` → `--papel`; `--cartao` → `--papel-2`; `--borda` → `--linha`; `--borda-forte` →
   `--linha-forte`; `--texto` → `--tinta`; `--apagado` → `--tinta-2`; `--apagado-2` → `--tinta-3`;
   `--quadro` → `--term-bg` ou `--papel` (veja onde é usado); `--brilho` → `--trab`; `--destaque` →
   `--marca`; `--ambar` → `--esp`; `--raio-pilula` → `--r-pilula`. Tokens que o protótipo não tem
   (`--perigo*`, `--diff-*`, `--time-1..5`, `--principal*`, `--acao-*`, `--cabecalho-*`, `--pasta`,
   `--texto-no-ambar`, `--vidro*`, `--sombra-flutuante`, `--raio-p/m/g`, `--raio`) mantêm o nome (ou um nome
   no mesmo estilo, se ficar claro) e ganham valor claro e escuro. Nenhum nome novo pode ser igual a um
   nome antigo que vai para outro lugar (o renome é de uma passada só).
2. **Contrato** (`contrato.ts`): o tipo `Tema` com todos os tokens de cor; `TEMAS_NOMES = ['claro','escuro']`;
   a lista `PARES_CONTRASTE` (texto × fundo, mínimo 4,5; contorno × fundo, mínimo 3) cobrindo **todo** par
   que a interface usa: `--tinta`, `--tinta-2`, `--tinta-3` sobre `--chao`, `--papel`, `--papel-2`,
   `--papel-3`; `--term-tx`/`--term-dim` sobre `--term-bg`; cada estado sobre o seu `-bg` e sobre `--papel`;
   `--marca-tx` sobre `--marca`; `--nota-tx` sobre `--nota`; `--perigo` sobre `--papel`; etc.
3. **Valores** em `claro.ts` e `escuro.ts`: os do protótipo, iguais. Os tokens que só o app tem: escolha
   valores que conversem com a paleta do protótipo (o escuro do protótipo é cinza neutro `#17181B`, não mais
   ardósia). Estados com cor fixa (D87).
4. **Contraste** (`contraste.ts`, puro): luminância relativa WCAG, razão de contraste, e composição de
   `rgba(...)` sobre o fundo (cor com alfa é misturada sobre o fundo do par; fundo com alfa, sobre `--chao`).
   Aceita `#rgb`, `#rrggbb`, `rgb()/rgba()` com vírgula. Teste: os pares do contrato nos dois temas; mais
   casos conhecidos (preto/branco = 21, mesmo valor = 1).
   **Se um valor do protótipo falhar** (ex.: `--tinta-3 #7A7D88` sobre `#F7F6F2` dá ~3,9), escureça/clareie o
   mínimo para passar e liste na devolução como desvio (valor do protótipo → valor usado → razão). Nunca
   afrouxe o teste.
5. **Aplicar** (`aplicar.ts`): `aplicarTema(nome)` escreve cada token com
   `document.documentElement.style.setProperty`, põe `data-tema` em `<html>` e `color-scheme` certo;
   `aoMudarTema(fn)` para quem precisar escutar (xterm, React Flow na F1b); `trocarTema(nome)` guarda e aplica.
6. **Preferências** (`preferencias.ts`, puro + teste): chave `lousa.tema` (`'claro' | 'escuro'`; qualquer
   outra coisa ou ausente → `'claro'`). E a migração da aparência do terminal: função pura
   `paletaDoTerminal(aparenciaSalva: string | null, tema)` que diz se o terminal **segue o tema** ou usa a
   paleta manual. Regra: sem aparência salva, ou paleta salva `'lousa'` (era o padrão, não dá para saber se
   foi escolha) → segue o tema; `'abyss'` (escolha de verdade) → manual. Teste os casos, inclusive JSON
   estragado.
7. **Script** `renome-tokens.mjs`: recebe a raiz do repositório; numa passada só, troca `--antigo` por
   `--novo` com fronteira (`--borda` não pode pegar `--borda-forte`; use `(?![\w-])`) em
   `src/renderer/src/**/*.{css,ts,tsx}` e `provas/cenarios/*.js`, pulando `src/renderer/src/temas/`; imprime
   quantas trocas por arquivo; opção `--seco` só conta. Teste numa cópia em `%TEMP%`.

## Pronto quando
- `npx vitest run src/renderer/src/temas` passa (todos os pares, os dois temas).
- `npx tsc` da tela limpo nos seus arquivos; `npx eslint` nos tocados limpo; tudo ≤ 350 linhas.
- `tokens.css` não declara mais cor por tema; o app abriria no claro com os valores do protótipo assim que o
  Opus rodar o script (nada pode depender de um token antigo que não esteja na tabela).

## Devolução
A de `_comum.md`, mais: a tabela de renome; a lista de desvios de contraste; a saída de `--seco` do script
(contagem por arquivo).
