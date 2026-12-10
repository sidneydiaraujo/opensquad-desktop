# CG-D2b · Quadro de site: a tela (criar, mostrar na lousa, acompanhar) e a prova `quadro-site`

Leia antes `briefs/_comum.md`, `briefs/CG-D1.md`, a **D91** em `docs/DECISOES.md`, `src/shared/ipcSite.ts` (a
`window.lousa.site` que você vai usar), `src/main/sites/servico.ts` e `view.ts` (só para entender), e na tela
`lousa/Lousa.tsx`, `lousa/nos.ts`, `lousa/QuadroNode.tsx`, `lousa/CabecalhoQuadro.tsx`, `lousa/NovoQuadro.tsx`,
`lousa/NovoTipo.tsx`, `lousa/NovoConta.tsx`, `lousa/useNovoQuadro.ts`, `lousa/useEstadoLousa.ts`, `estilos/novo.css`.
Outro colega (CG-D2a) faz **ao mesmo tempo** a lista dos sites no main e a tela de login (`src/renderer/src/componentes/`
login): não toque lá.

**O que o Sidney quer:** escolher a IA e já entrar no site, num chat dentro do Mãozinha, como mais um quadro da
lousa. "Fica a escolha dele": as 9 IAs aparecem. É o site real, numa janela do main por cima da lousa; o Mãozinha
**não** lê a página nem escreve nela (D91). O visual **tem que agradar**: siga o estilo dos cartões do Novo quadro e
do cabeçalho dos quadros que já existem.

`SITE_IDS` em `src/shared/model.ts` já tem os 9 ids: `chatgpt, deepseek, gemini, claude, copilot, perplexity, grok,
lechat, qwen`.

## O ponto difícil (leia antes de escrever)

A página do site é uma `WebContentsView` **nativa por cima de todo o HTML** da janela. Ela tapa qualquer coisa da tela
que passe por cima dela (menus, a janela Novo quadro, Ctrl+K, a gaveta, as ilhas do topo, o minimapa) e come os cliques
dessa área. Por isso:
- A view só aparece quando o **corpo** do quadro está **inteiro** dentro da área da lousa, **não encosta** em nenhum
  elemento flutuante da tela e **nenhuma** sobreposição está aberta. Senão, `esconder(id)` e o corpo mostra um aviso
  (ex.: "Arraste o quadro para a área livre" / "Aproxime para usar" / nada, quando é só um menu aberto).
- Marque os flutuantes com um atributo único (ex.: `data-sobre-lousa`) nos componentes deles: topo (ilhas e painel da
  ilha), gaveta lateral, minimapa, controle de zoom, barra de envio, e o que mais flutuar. Só o atributo, nada mais
  nesses componentes.
- Sobreposição aberta: um `MutationObserver` no `document.body` que liga quando existe `[aria-modal="true"]`,
  `[role="menu"]`, `[role="dialog"]` ou `[role="listbox"]` (confira os menus que a lousa já usa: anel de contexto,
  menu do quadro, Ctrl+K). Um hook só (`useSobreposicaoAberta`) para todos os quadros de site.
- Zoom da lousa abaixo de 0,5: esconde ("Aproxime para usar"). Senão `mostrar(id, retangulo, zoom)` com o zoom da lousa.
- **Não dependa do ResizeObserver** para a posição (com a janela escondida da prova ele não roda): recalcule com
  `getBoundingClientRect()` quando a vista da lousa muda (transform do React Flow), quando o nó move ou muda de tamanho,
  e quando a janela muda de tamanho; um `requestAnimationFrame` por vez; mande ao main só se o retângulo arredondado
  ou a decisão (mostrar/esconder) mudou.
- Ao desmontar o nó (sair da lousa, trocar de vista que o desmonte): `esconder`. Arrastar o quadro é pelo cabeçalho
  (a página come o mouse no corpo).

Regras puras com teste (ex.: `lousa/sites/regrasSite.ts`): `decidirVista({ corpo, area, flutuantes, zoom, sobreposto })
→ { mostrar: true, retangulo } | { mostrar: false, motivo }`, `retanguloArredondado`, `mesmoRetangulo`.

## O que fazer

1. **Novo quadro com "Chat de IA".** No topo da janela (debaixo do título), duas abas: **Terminal de IA** (o que existe
   hoje) e **Chat de IA**. Do bloco (`doBloco`), só a primeira, sem abas. Na aba Chat, os passos viram:
   - **1 · IA**: grade 3×3 com os 9 cartões (monograma em círculo com as iniciais, nome, e uma linha cinza curta:
     "Entra com Google", "Conta Microsoft", "Sem conta para testar" etc.: use só o que é seguro dizer; na dúvida,
     "Precisa de conta"). Sem logotipo de marca. Monograma com tokens do tema (nada perto do coral `#D97757`).
   - **2 · Login**: o apelido da sessão. Chips com os apelidos já usados **para aquele site** (de `estado.sites`) e um
     campo "Outro apelido" (minúsculas, números e hífen, 1 a 30; a mesma regra do main, em função pura com teste).
     Padrão: o último usado naquele site, senão `pessoal`. Dica: "Mesmo apelido, mesmo login. Para outra conta do mesmo
     site, use outro apelido."
   - Botão principal "Abrir chat". Enter abre, Esc cancela, igual hoje.
   `NovoQuadro.tsx` está com 309 linhas: a aba Chat mora em arquivo novo (ex.: `lousa/NovoSite.tsx`, `lousa/sites/*`).
   Os nomes e dicas dos 9 ficam num arquivo da tela (`lousa/sites/sitesNaTela.ts`, `Record<SiteId, …>`); a URL nunca.
2. **Criar**: `window.lousa.site.criar(qual, apelido, posicao)` com a posição de onde o Novo quadro nasceu (a mesma que
   o quadro comum usa); o site volta e entra na lousa. Se falhar, a mensagem aparece no Novo quadro, como hoje.
3. **Nó `site`** na lousa (`nodeTypes`), montado de `estado.sites` (função pura com teste, ex.: `nosDeSites`):
   cabeçalho no estilo do `CabecalhoQuadro` (monograma + nome do site + o apelido como aba; situação: "Carregando…",
   erro, e um aviso curto de alguns segundos quando vier `fora-da-lista`: "Link aberto no navegador"), botões
   recarregar, dormir e fechar (o fechar segue o padrão do quadro comum). Corpo: a área que a view cobre; quando a view
   está escondida ou dormindo, um aviso centrado (dormindo: "Dormindo · clique para abrir", que chama `mostrar`).
   Redimensiona como o quadro comum; ao soltar o arraste ou o redimensionar, `site.mover(id, caixa)`.
   Evento `site.aoEstado` (um ouvinte só para todos, ex.: num hook `useSites`).
4. **Fora do resto:** o nó `site` não entra em mandar ao agente, seleção para envio, time/conectores, juntar, ampliar
   nem na contagem de "lousa vazia" que esconde o convite (confira cada lugar que percorre os nós: muitos filtram por
   `type === 'bloco'`; garanta que o `site` não some no `useMontarNos` nem vira quadro). Remover: `site.remover(id)`.
5. **Lousa.tsx tem 343 linhas.** Tudo de site entra por um hook (`useSites`) e um componente; em `Lousa.tsx` só as
   linhas mínimas. Se ainda passar de 350, extraia uma parte pura dele pela costura natural.
6. **Prova `quadro-site`** (`provas/cenarios/quadro-site.js` + o que precisar em `provas/rodar.mjs` e
   `provas/apoio/`): para este cenário, o `rodar.mjs` sobe um servidor `http` local (Node puro, porta livre em
   `127.0.0.1`) com uma página de teste (título, um texto, um link para `https://exemplo.invalid/fora` e um botão que
   navega para lá) e passa `--site-de-prova=http://127.0.0.1:<porta>` ao Electron; fecha o servidor no fim. Veja como
   os outros cenários pedem ao main foto, clique de verdade e eventos (`src/main/cenario.ts`, `provas/README.md`). O
   cenário:
   - abre o Novo quadro, escolhe a aba Chat, o ChatGPT e o apelido `prova`, clica "Abrir chat" (foto da janela com a
     aba Chat, no tema claro e no escuro, como a `front-fotos` faz);
   - confere que o nó aparece e que a view está mostrada em cima do corpo (se o main não der como ler os limites da
     view, confira pelo que a tela mandou ao `mostrar`, guardado num registro de prova, e pela foto);
   - arrasta a lousa (pan) e confere que o retângulo acompanhou; abre um menu e confere que a view escondeu;
   - clica o link de fora na página (clique de verdade nas coordenadas do corpo) e espera o `fora-da-lista` no
     cabeçalho ("Link aberto no navegador"); em prova o main **não** abre o navegador (o colega da CG-D2a garante);
   - dormir e acordar; remover.
   Fotos: Novo quadro na aba Chat (claro e escuro) e o quadro de site na lousa com a página de teste.
   Linha do cenário em `provas/README.md` e na tabela de provas do `CLAUDE.md`.

## Pode tocar

- `src/renderer/src/lousa/**` (novos e os existentes que precisar), `src/renderer/src/estilos/**` (css novo do site e
  ajustes em `novo.css`), os componentes flutuantes **só** para o atributo `data-sobre-lousa`
- `provas/cenarios/quadro-site.js` (novo), `provas/rodar.mjs`, `provas/apoio/**`, `provas/README.md`, a linha da tabela
  de provas no `CLAUDE.md`

## Não pode

- `src/main/**`, `src/preload/**`, `src/shared/**` (se faltar algo no main, pare e devolva a pergunta).
- `src/renderer/src/componentes/` do login (é da CG-D2a).
- Mandar URL ao main, ler a página, injetar script, qualquer automação no site.

## Pronto quando

- Testes das regras puras verdes (`npx vitest run src/renderer/src/lousa`), `npx tsc --noEmit -p tsconfig.web.json`
  limpo, `npx eslint` limpo nos tocados, nenhum arquivo passa de 350 linhas.
- `node provas/rodar.mjs quadro-site` verde (pode rodar esta: é a sua) e as fotos copiadas para a devolução (diga o
  caminho). Não rode as outras provas: o Opus roda.
