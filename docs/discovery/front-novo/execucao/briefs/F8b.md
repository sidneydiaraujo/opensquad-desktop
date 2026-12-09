# F8b · Gaveta Quadros

Leia antes `_comum.md` e `_geometria-pedido4.md`. Cartão: `PLANO-EXECUCAO.md` §4 F8 (segunda metade). A
**F8a já fez** a casca: a lateral é uma gaveta por vez (`'quadros' | 'historico' | 'arquivos'`) por cima da
lousa, aberta pelos botões no alto da barra vertical; a gaveta Quadros existe com o título "Quadros e
pastas", o botão de recolher e um ponto de montagem vazio (`{/* F8b */}`). Leia o que a F8a deixou em
`lateral/` antes de começar.

## Referência (modo FIDELIDADE)
- `proposta-c/referencias/gaveta-quadros.png` e `tema-escuro_gaveta-quadros.png`:
  - campo "Buscar quadro, pasta ou conta" (filtra as três listas abaixo);
  - **Por conta:** um item por quadro: bolinha da cor do estado (`--trab` azul trabalhando, `--esp`
    esperando, `--ok` pronto, `--tinta-3` dormindo/sem estado), nome do quadro e, à direita, em cinza,
    "P · Claude" (letra da conta · provedor). Item do quadro em foco com fundo `--papel-2`. Clique enquadra
    o quadro (`pedirFoco` de `lousa/foco.ts`).
  - **Por repositório:** cada pasta (ícone de pasta) com "N quadros"; cópias (ramo) com ícone de ramo,
    "pasta · ramo" e "1 ramo". Clique: o que for natural e já existir (ex.: enquadrar o primeiro quadro da
    pasta, ou `pedirNovoQuadro(repoId)`); diga na devolução qual escolheu.
  - **Repositório compartilhado:** a caixa "Trazer um repositório da rede para uma conta" com o endereço.
    Hoje isso mora no cartão da conta em Ajustes (`componentes/RepoCompartilhado.tsx`,
    `RepoCompartilhadoSecao`, por conta) e a árvore da cópia em `explorador/SecaoCompartilhada.tsx`.
    **Não mova lógica:** se der para mostrar aqui um resumo de leitura (as cópias ligadas e a pasta) e um
    botão que abre o lugar de hoje, faça; senão, deixe a seção de fora e anote o desvio.
  - **Pastas recentes:** os repositórios sem quadro aberto; clique chama `pedirNovoQuadro(repoId)`.
- Protótipo: `proposta-c/index.html`, `estilo.css`, `app.js` (procure `gaveta=quadros`, `.gaveta`).

## O que fazer
- `lateral/quadrosDaGaveta.ts` + teste (novos): função pura que, a partir de quadros, repos, perfis, mapa
  de atenção e o texto da busca, monta as listas (por conta, por repositório, recentes) já filtradas e na
  ordem. Estados vêm do que já existe (`lousa/useAtencao`, `lousa/atencao.ts`, quadro dormindo).
- `lateral/GavetaQuadros.tsx` (novo) e o CSS dele (no `historico.css` ou num `gaveta-quadros.css` novo),
  montado no ponto que a F8a deixou.

## Pode tocar
`lateral/*` (inclusive novos), um CSS novo `estilos/gaveta-quadros.css` ou `estilos/historico.css`, e o
cenário `provas/cenarios/lateral.js` só acrescentando conferência (nunca afrouxando).

## Não pode
`Lousa.tsx`, `App.tsx`, `topo/*`, `explorador/*` (salvo ler), os componentes do quadro, `componentes/*`
(salvo ler/importar). Nenhum canal de IPC novo.

## Pronto quando
- `npx vitest run src/renderer/src/lateral`, `npx tsc --noEmit -p tsconfig.web.json` e eslint limpos;
  ≤ 350 linhas.
- O Opus roda `lateral`, `navegar` e a `front-fotos` com a gaveta Quadros aberta e compara com
  `gaveta-quadros.png`.
