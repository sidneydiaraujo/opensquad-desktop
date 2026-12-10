# CG-B · Provedor OpenCode (IA de terminal grátis, sem login)

Leia antes `briefs/_comum.md`, o cartão **CG-B** em `execucao/PLANO-EXECUCAO.md` (§4b),
`docs/discovery/contas-gratuitas/teste-a-mao.md` (o que o Sidney provou à mão em 08/12), a seção "Isolamento entre
contas" do `CLAUDE.md`, e como o **Codex** entra hoje em cada um destes arquivos (ele é o molde):
`src/shared/model.ts`, `src/main/estado/esquema.ts`, `src/main/handlers/perfis.ts`, `src/main/perfis/ambiente.ts`,
`src/main/perfis/detectar.ts`, `src/main/terminais/comandos.ts`, `src/main/montar/base.ts`, `src/main/blocos/abrir.ts`,
`src/main/blocos/enviar.ts`, e na tela `componentes/NovaConta.tsx`, `config/CartaoContaConfig.tsx`, `config/secoes.ts`,
`lousa/NovoRegras.ts`. Você é o único colega deste pedido.

**O que o Sidney quer:** usar IA grátis "como se fosse um dos terminais". O OpenCode (já instalado: 1.19.6, em
`%APPDATA%\npm\opencode.cmd`) roda **sem conta**, com um modelo grátis. Ele vira um provedor igual ao Codex: conta
padrão e contas extras isoladas, quadro de agente abrindo `opencode`.

## Decisões já tomadas (pelo Opus; não reabra)

- **Lista de provedores num lugar só.** Troque o tipo solto por `export const PROVEDORES = ['claude', 'codex',
  'opencode'] as const` e `export type Provedor = (typeof PROVEDORES)[number]` em `model.ts`; os zod usam
  `z.enum(PROVEDORES)`. O próximo provedor (Gemini CLI, depois do teste à mão) entra só acrescentando.
- **Isolamento (teste à mão):** conta OpenCode padrão roda **sem** nenhuma variável; conta extra com pasta `<pasta>`
  recebe **as quatro**: `XDG_CONFIG_HOME=<pasta>\config`, `XDG_DATA_HOME=<pasta>\data`, `XDG_CACHE_HOME=<pasta>\cache`,
  `XDG_STATE_HOME=<pasta>\state` (com só três, o histórico vaza para a pasta padrão). Nunca `HOME`, `USERPROFILE`,
  chave ou token. A Lousa só cria a pasta vazia da conta (como T1.8); as subpastas o próprio OpenCode cria. Nunca ler
  `opencode.db`, `auth.json` nem o histórico.
- **Sem login.** O OpenCode não tem login por navegador (o `/connect` pede chave colada dentro do próprio terminal). A
  conta OpenCode nasce **pronta**: a Nova conta não abre a janela de login para ela, e o cartão da conta diz
  "Sem login · modelo grátis do OpenCode". Detectar = só "instalado ou não" (como o Codex sem a leitura de conta).
  Não instalado: o cartão diz "OpenCode não instalado neste PC" com o comando `npm install -g opencode-ai` para copiar
  (reaproveite o `BotaoCopiar`/`InstalarPrograma` de `componentes/PassosLogin.tsx` se servir).
- **Extras do Claude desligados**, exatamente como no Codex (anel, estado, compactar, hibernar, colegas, MCP, kanban,
  esforço/modelo). Onde o código testa `=== 'codex'` para desligar algo, troque por uma função pura (ex.:
  `ehClaude(provedor)` ou `temExtrasDoClaude`) para o OpenCode cair no mesmo caminho sem um `if` novo por lugar.
- Comando do agente: `opencode` (sem argumentos; sessão/retomar fica para depois). Terminal comum segue PowerShell.
- O selo de plano (CG-A) continua informado pelo usuário; não marque OpenCode como grátis sozinho.

## O que fazer

1. Tipos e zod (`model.ts`, `esquema.ts`, `handlers/perfis.ts`), com o teste do esquema aceitando `opencode` e recusando
   um provedor desconhecido.
2. `perfis/ambiente.ts`: as quatro variáveis na conta extra; **teste do `montarAmbiente()`** para conta OpenCode padrão
   (nenhuma XDG) e extra (as quatro, cada uma na subpasta certa, e nada de `HOME`, `CLAUDE_CONFIG_DIR`, `CODEX_HOME`,
   chave). E o inverso: conta Claude e Codex não recebem XDG.
3. `perfis/detectar.ts` + `terminais/comandos.ts` (+ testes): instalado ou não; comando `opencode\r`. `shellLogin` não é
   chamado para OpenCode (garanta isso e teste).
4. `montar/base.ts`, `blocos/abrir.ts`, `blocos/enviar.ts` e o que mais testar `'codex'`: a função pura dos extras.
5. Tela: a Nova conta oferece **OpenCode** ao lado de Claude e Codex (linha cinza: "Grátis, sem login"); `iaDaConta`
   diz "OpenCode"; `secoes.ts`/`CartaoContaConfig.tsx` mostram o estado certo; ícone/monograma da conta no padrão dos
   outros dois (nada perto do coral `#D97757`).
6. **Prova `provedor-novo`** (`provas/cenarios/provedor-novo.js` + executável falso em `provas/apoio/`, do jeito que as
   provas de Codex/Claude falsos fazem; leia `provas/README.md` e `provas/estados.mjs`): cria uma conta OpenCode extra,
   abre um quadro de agente nela e confere que o terminal rodou o `opencode` falso, que o falso enxergou as quatro XDG
   apontando para a pasta da conta e **não** enxergou `HOME` trocado nem as variáveis das outras contas; foto do Novo
   quadro com a conta OpenCode e do quadro aberto. Sem rede, sem o OpenCode de verdade. Linha em `provas/README.md` e
   na tabela de provas do `CLAUDE.md`.
7. **D92** em `docs/DECISOES.md`: as quatro XDG por conta, por que não enfraquece o isolamento, sem login, extras
   desligados. Em `docs/ARQUITETURA.md`, a regra do ambiente do OpenCode ao lado das de Claude e Codex.

## Pode tocar

- Os arquivos listados acima (+ seus testes), `src/renderer/src/estilos/**` se precisar, `provas/cenarios/provedor-novo.js`,
  `provas/apoio/**`, `provas/estados.mjs` (só para um estado com conta OpenCode, se precisar), `provas/README.md`,
  a linha da tabela de provas do `CLAUDE.md`, `docs/DECISOES.md` (só a D92), `docs/ARQUITETURA.md` (só o ambiente).

## Não pode

- `src/main/sites/**`, `src/renderer/src/lousa/sites/**` (quadro de site).
- Instalar ou atualizar programa no PC (nada de `npm install -g`); ler `~/.config/opencode`, `~/.local/share/opencode`,
  `~/.claude*`, `~/.codex*`, `auth.json`.
- Passar `process.env` inteiro, ou qualquer variável fora da lista, ao terminal.

## Pronto quando

- `npx vitest run` dos testes que tocou verde; `npx tsc --noEmit -p tsconfig.node.json` e `-p tsconfig.web.json`
  limpos; `npx eslint` limpo nos tocados; nenhum arquivo passa de 350 linhas.
- `node provas/rodar.mjs provedor-novo` verde; fotos copiadas para
  `C:\Users\sidne\AppData\Local\Temp\claude\s\153613252060\scratchpad\fotos12\`.
- Na devolução: a lista dos lugares que testavam `'codex'` e o que cada um virou.
