# CG-D1 · Quadro de site: a parte do main

Leia antes `briefs/_comum.md`, o cartão **CG-D** em `execucao/PLANO-EXECUCAO.md` (§4b), a seção 3 de
`docs/discovery/contas-gratuitas/viabilidade.md`, `src/main/security.ts`, `src/main/window.ts` e `src/main/ipc.ts`.
Esta fatia é **só o main, o preload e o contrato** (a tela é a CG-D2, no próximo pedido). É a parte mais sensível do
plano: um site de fora dentro do Electron. Na dúvida entre comodidade e segurança, escolha segurança e diga na devolução.
Depois de você, o `security-reviewer` revisa o diff; achado importante não corrigido = bloqueio.

Outro colega (CG-A, selo de plano) trabalha **ao mesmo tempo** em `src/shared/model.ts`, `src/shared/ipc.ts`,
`src/main/estado/esquema.ts` e `src/preload/index.ts`, em outras linhas. Nesses quatro arquivos, faça edições pequenas e
pontuais (Edit, nunca reescrever o arquivo inteiro); se o Edit reclamar que o arquivo mudou, leia de novo e refaça só a sua linha.
`src/shared/ipc.ts` está com 337 linhas: por isso o seu contrato mora num arquivo próprio (como `src/shared/ipcBlocos.ts`).

## Decisões já tomadas (pelo Opus; não reabra)

- **Coleção separada.** O quadro de site **não** é um `Quadro`: não tem pasta, conta de CLI, terminal, MCP nem time. Ele vive
  numa lista própria, `sites`, no estado salvo. Assim ele fica fora do "mandar ao agente", do time e do MCP sem nenhum `if`.
- **Conta de site = um apelido.** `QuadroSite.conta` é um apelido curto (`pessoal`, `trabalho`; minúsculas, números e hífen,
  1 a 30). A sessão do Electron é `partition: 'persist:site-<qual>-<conta>'`: dois quadros com o mesmo site e o mesmo apelido
  dividem o login; apelidos diferentes nunca se veem; nenhum vê os cookies do Mãozinha.
- **A tela nunca manda URL.** Ela manda o `qual` (enum) ao criar e depois só o `id`. A URL inicial e os domínios vivem no main.

## O que fazer

1. **Tipos** em `src/shared/model.ts`: `export type SiteId = 'chatgpt' | 'deepseek' | 'gemini'`;
   `export interface QuadroSite { id: string; qual: SiteId; conta: string; caixa: Caixa; dormindo?: boolean }`;
   `sites?: QuadroSite[]` em `EstadoSalvo` (ausente = nenhum) e em `EstadoTela` (o main sempre manda, vazia = `[]`).
2. **Contrato** `src/shared/ipcSite.ts` (novo; só tipos de `./model`, sem imports de runtime): os nomes dos canais
   (`site:criar`, `site:remover`, `site:mover`, `site:mostrar`, `site:esconder`, `site:dormir`, `site:recarregar` e o evento
   `site:estado`) e o tipo `SiteApi`:
   - `criar(qual, conta, posicao?) → Promise<QuadroSite>`; `remover(id)`; `mover(id, caixa)` (salva a caixa na lousa);
   - `mostrar(id, retangulo: { x, y, largura, altura }, zoom)`: põe a view em cima desse retângulo, em pixels CSS da janela;
   - `esconder(id)`: some sem perder a página; `dormir(id)`: fecha a página e libera a memória (marca `dormindo`);
     `recarregar(id)`;
   - `aoEstado(cb)`: evento `{ id, situacao: 'carregando' | 'pronto' | 'erro' | 'fora-da-lista', titulo: string | null }`.
   Em `src/shared/ipc.ts`, só `site: SiteApi` dentro da `LousaApi` (+ o import do tipo).
3. **Regras puras** em `src/main/sites/` com teste ao lado:
   - `lista.ts`: a **lista fechada** `SITES: Record<SiteId, { nome; inicio: string; dominios: string[] }>`
     (ChatGPT `https://chatgpt.com/`, domínios `chatgpt.com`, `openai.com`; DeepSeek `https://chat.deepseek.com/`, `deepseek.com`;
     Gemini `https://gemini.google.com/`, `gemini.google.com`, `accounts.google.com`) e `urlPermitida(url: string, qual: SiteId, extra?: string | null): boolean`:
     só `https:`, host igual a um domínio ou subdomínio dele (`auth.openai.com` sim; `chatgpt.com.evil.io`, `evilchatgpt.com`,
     `http://chatgpt.com`, `javascript:`, `file:`, `data:`, usuário/senha na URL, porta estranha, texto inválido: não).
     `extra` é a origem da página de prova (item 6): aceita **só** aquela origem exata, `http://127.0.0.1:<porta>`.
   - `retangulo.ts`: `retanguloValido(r: unknown)` (números finitos; largura e altura entre 1 e 10000; x e y entre −20000 e
     20000) e `zoomValido(z)` (finito, preso entre 0,25 e 3).
   - `conta.ts`: `contaValida(apelido)` e `particaoDoSite(qual, conta) = 'persist:site-<qual>-<conta>'`.
   - `servico.ts` (`ServicoSites`): guarda a lista `sites` no estado (do jeito que `src/main/quadros/servico.ts` salva os quadros) e
     cuida das views **por dependência injetada** (`criarView`, `adicionar`, `tirar`), para o teste rodar sem Electron:
     criar (caixa ao lado dos outros ou na `posicao`), remover (fecha a view e apaga), mover, mostrar (cria a view na primeira vez,
     `setBounds` com números inteiros, zoom, visível), esconder, dormir (fecha a view, `dormindo: true`), recarregar, e
     `fecharTudo()` (ao fechar a janela). `mostrar` num site `dormindo` acorda (cria a view de novo, `dormindo` some).
     Teste: as regras acima com dependências falsas, id que não existe é ignorado, retângulo inválido não chega à view.
4. **A view (só aqui entra Electron)** `src/main/sites/view.ts`: `new WebContentsView({ webPreferences: { ...secureWebPreferences,
   partition: particaoDoSite(...) } })`, **sem preload**, `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`.
   Na sessão da partição (uma vez por partição):
   - `setPermissionRequestHandler` → sempre nega; `setPermissionCheckHandler` → `false`; `setDevicePermissionHandler` → `false`;
   - user agent sem o pedaço `Electron/x.y` e sem o nome do app (alguns sites recusam navegador embutido).
   No `webContents`:
   - `setWindowOpenHandler`: nunca abre janela nova; URL permitida carrega na própria view; outra `http(s)` vai para o navegador do
     sistema (`shell.openExternal`); o resto é ignorado;
   - `will-navigate`, `will-redirect` e `will-frame-navigate` do quadro principal: fora da lista → `preventDefault()`, abre fora se for
     `http(s)`, e manda `situacao: 'fora-da-lista'`;
   - `will-attach-webview` → `preventDefault()`;
   - `did-start-loading`/`did-stop-loading`/`did-fail-load`/`page-title-updated` → evento `site:estado` para a tela (só o dado).
   O main nunca lê a página nem injeta script nela (sem `executeJavaScript`, sem `insertCSS`).
5. **Canais** `src/main/handlers/site.ts` (novo): `handle()` com zod para cada canal (`qual` = `z.enum`, `conta` com `contaValida`,
   `id` string 1–100, retângulo e zoom com as regras do item 3); registre em `src/main/index.ts` como os outros handlers, com a janela
   principal para as views. `src/preload/site.ts` (novo) monta a `SiteApi` só repassando, e `src/preload/index.ts` ganha a linha
   `site: apiSite` (+ import). O `lousa:carregar` passa a mandar `sites` (ache onde o `EstadoTela` é montado). O zod do estado em
   `src/main/estado/esquema.ts` lê `sites` item a item, como os quadros (item ruim sai sozinho).
6. **Gancho de prova** (para a CG-D2 escrever o cenário `quadro-site` sem internet): só quando o app roda um cenário de prova e **não**
   está empacotado (`lerCenario(...) !== null`), o argumento `--site-de-prova=http://127.0.0.1:<porta>` troca o `inicio` de todos os
   sites por essa origem e a passa como `extra` ao `urlPermitida`. Fora de prova o argumento é ignorado. Função pura com teste
   (ex.: `siteDeProva(argv, empacotado, cenarioAtivo)` em `src/main/sites/lista.ts`); não reescreva `cenario.ts` além de, se precisar,
   exportar o que já existe. Diga na devolução como o cenário deve passar o argumento (veja como `provas/rodar.mjs` monta o argv).
7. **Decisão D91** em `docs/DECISOES.md` (depois da D90, que o colega da CG-A escreve agora: ponha a sua no fim da lista e o Opus
   arruma a ordem): por que `WebContentsView` e não `<webview>` (o `webviewTag` fica desligado; a view é do main, sem preload);
   lista fechada no main; partição por site + apelido; sem automação (o Mãozinha não manda texto ao site nem lê a resposta: termos de
   uso e fragilidade); sem permissões. Em `docs/ARQUITETURA.md`, os canais `site:*` na tabela de canais.

## Pode tocar

- `src/shared/model.ts`, `src/shared/ipc.ts` (só a linha da `LousaApi` + import), `src/shared/ipcSite.ts` (novo)
- `src/main/sites/*` (novos, com testes), `src/main/handlers/site.ts` (novo), `src/main/index.ts`, `src/main/estado/esquema.ts`
  (+ o teste que cobre a leitura do estado), o arquivo do main que monta o `EstadoTela` (+ teste, se houver)
- `src/preload/site.ts` (novo), `src/preload/index.ts` (só a linha `site` + import)
- `docs/DECISOES.md` (só a D91), `docs/ARQUITETURA.md` (só os canais `site:*`)

## Não pode

- `src/renderer/**` (é a CG-D2). Se o `tsc` da tela quebrar porque a `LousaApi` ganhou `site`, diga onde (ex.: um mock da api nos
  testes da tela) e conserte **só** esse mock.
- Afrouxar `secureWebPreferences`, ligar `webviewTag`, dar preload à view, `executeJavaScript`, `insertCSS`, ler cookies ou a página.
- Perfis, plano, selo (`perfis/*`, `handlers/perfis.ts`): são do CG-A.
- Provas da janela.

## Pronto quando

- `npx vitest run src/main/sites` e o teste do esquema verdes; `npx tsc --noEmit -p tsconfig.node.json` e `-p tsconfig.web.json`
  limpos; `npx eslint` limpo nos tocados; nenhum arquivo passa de 350 linhas.
- Na devolução: a lista exata de proteções do item 4 com a linha onde cada uma está, para o revisor de segurança conferir.
