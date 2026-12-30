---
mapeado_em: 2026-11-29
ultimo_commit: a7cb1f5
arquivos: 511
tokens: 508196
---
# Mapa do código: Mãozinha (lousa-ia)

> Gerado pela skill cartografo (2 leitores Sonnet, só o código: `src/`, `scripts/`, `eslint-rules/`, `provas/`).
> Não substitui o CLAUDE.md (regras) nem o `docs/ARQUITETURA.md` (desenho): o mapa diz onde fica cada coisa.

## Visão geral

App Electron (Windows) com uma lousa infinita (React Flow) de quadros. Cada quadro é um terminal PowerShell
(node-pty) ou um agente (Claude Code / Codex) numa pasta, **com conta própria**. Regra de ouro: **a tela só
manda ids; o main decide pasta, conta e comando**. Dados em `%APPDATA%\lousa-ia` (estado.json, agentes\, logs\).

```mermaid
graph LR
    subgraph Tela [src/renderer: React 19 + React Flow + xterm]
        App --> Lousa --> Quadro --> Term[Terminal xterm]
        App --> Lateral & Topo & Paleta & Leitor
    end
    Tela -->|window.lousa| Preload[src/preload]
    Preload -->|invoke / eventos| Handlers[main/handlers<br/>handle + zod]
    Handlers --> Servicos[serviços: quadros, perfis, repos, cópias, time]
    Servicos --> Terminais[main/terminais<br/>node-pty]
    Terminais -->|montarAmbiente| Claude[claude.exe / codex]
    Claude -->|ganchos JSON| Ponte[main/agentes PonteAgentes]
    Claude -->|MCP HTTP 127.0.0.1| MCP[main/mcp: criar_colegas, esperar_colegas]
    MCP --> Time[main/time]
    Shared[src/shared: ipc, model, contratoClaude, time] -.-> Tela & Preload & Handlers
```

## Pastas

```
src/shared/      contratos puros: ipc.ts (todo canal nasce aqui), model.ts, contratoClaude.ts, digitar.ts, time.ts
src/preload/     contextBridge `window.lousa`: só repassa invoke/eventos (nunca o objeto event)
src/main/
  index.ts       entrada: instância única, --smoke, userData, registrarCanais, MCP, atualizador
  ipc.ts         handle(canal, schemaZod, fn): origem confiável + zod; único jeito de registrar canal
  security.ts, window.ts, log.ts, registros.ts
  montar/        fiação (base, agentes, time, projetos, janelas, Tomada = ligação tardia)
  handlers/      canais IPC por área (app, perfis, repos, quadros, copias, terminais, arquivos, agentes, time…)
  perfis/        contas e isolamento: ambiente.ts (montarAmbiente), detectar, conta, git
  terminais/     ServicoTerminais (pty), alvo.ts (qual comando), comandos.ts (linha segura no PowerShell), status
  agentes/       PonteAgentes (settings/ganchos por quadro), estadoPorGancho, ajustes, compactar, hibernar, uso
  quadros/, repos/, copias/   quadros e ciclo; pastas por ficha; worktrees `<pasta>.copias`
  time/, mcp/    colegas, repasse, pedidos; servidor MCP local com chave por quadro
  estado/, arquivos/, kanban/, compartilhado/, atualizar/, avisos/, janela/, lousa/, mensagens/, vistas/
  blocos/        documento da lousa (blocos.json, F1/F2): esquema zod, gravação agrupada, migração das notas antigas
src/renderer/src/
  App.tsx, componentes/ (Terminal e conta), lousa/ (React Flow), lateral/, explorador/, leitor/, paleta/, topo/, estilos/
scripts/         sem-run-as-node, limpeza, preparar-atualizacao, soltar-versao (D72), gerar-icone (luvinha via Electron escondido, D95)
eslint-rules/    max-lines (350), no-direct-console, no-direct-data-access
provas/          rodar.mjs + 49 cenários na janela real escondida; apoio/ (Claude falso etc.)
docs/            ESTADO, plano/, diario/, DECISOES, ARQUITETURA, FUNCIONALIDADES, aceite/
```

## Módulos

### src/shared
`ipc.ts` (constante `IPC` com todos os canais + `LousaApi` = o que a tela vê), `model.ts` (Perfil, Repo, Quadro,
EstadoAgente, AvisoAgente, MODELOS, ESFORCOS), `contratoClaude.ts` (tudo que o app supõe do `claude.exe`, com
`VERSAO_CONFERIDA`: mudou o Claude, mexa aqui e rode a prova `contrato-claude`), `digitar.ts` (texto, pausa de
150 ms, Enter; multilinha em bracketed paste), `time.ts` (regras puras do time: podeLigar, ordem, limparPapel,
`LIMITE_REPASSES = 3`), `compactar.ts`, `pontuar.ts`, `uso.ts`.

### main: núcleo, IPC e segurança
- `index.ts`: entrada; registra handlers, compartilhado, atualizador, hibernação, ponte e servidor MCP; nega
  permissões do navegador.
- `ipc.ts`: `handle()` recusa origem de fora (`isTrustedUrl`), valida com zod, loga e relança.
- `security.ts` (`secureWebPreferences`), `window.ts` (nega `window.open` e navegação para fora).
- `log.ts`: único lugar com console; mascara e-mail; `registros.ts` guarda 14 dias, 5 MB/dia.
- `montar/`: `montarBase` → `montarAgentes` → `montarTime`; dependências circulares resolvidas por `Tomada`
  (usar antes de ligar lança erro).

### main/perfis (o produto existe por causa disto)
`montarAmbiente(perfil)`: ambiente do zero só com `VARIAVEIS_PERMITIDAS`; a conta entra por **uma** variável
(`CLAUDE_CONFIG_DIR` ou `CODEX_HOME`), omitida na conta padrão. Git e gh por conta via variáveis
(`GIT_AUTHOR_*`, `GH_CONFIG_DIR`, `GCM_NAMESPACE`). `detectar.ts` acha as contas; `conta.ts` lê
`claude auth status --json` (nunca loga o stdout).

### main/terminais
`ServicoTerminais` (abrir é idempotente, histórico de 1 MB, silêncio de 30 s = parado), `alvo.ts` (monta
`--settings`, `--mcp-config`, `--add-dir`, regras do kanban e dos colegas), `comandos.ts` (literal do PowerShell,
`--model/--effort` só de enum, sessão só UUID), `status.ts` (OSC 7501), `filhos.ts` (`temClaudeDentro(pid)`).

### main/agentes
`PonteAgentes` grava por quadro em `<userData>\agentes` o `<id>.settings.json` (statusLine, ganchos,
permissões das ferramentas MCP, `deny Edit` em pasta somente leitura) e vigia `<id>.json/.estado.json/
.escrita.json/.mcp.json`. **Nada vai para as pastas das contas.** `estadoPorGancho`, `ajustes` (modelo reabre
na mesma conversa; esforço ao vivo), `compactar(Sozinho)`, `hibernar` (parado 2 h → dormindo), `uso`,
`ordemDoEstado` (ordem fixa dos ouvintes).

### main/quadros, repos, copias
`ServicoQuadros` (criar exige a dona da pasta; `trocarConta` copia só o `.jsonl` da conversa e usa `--resume`),
`ciclo.ts` + `inscricoes.ts` (quem tem estado por quadro se inscreve ou vaza memória), `sessoes.ts` (único código
que escreve entre pastas de contas). `repos/`: pasta nova chega como **ficha** de uso único, nunca como caminho.
`copias/`: worktree `<pasta>.copias`, branch `lousa/<apelido>`, juntar com merge (conflito desfaz), nunca `--force`.

### main/time + mcp (colegas)
`ServicoTime`, `repasse.ts` (fim da vez de A vira texto na fila de B; freio de 3), `apresentar.ts` (mensagem só
com agente parado e claude.exe vivo), `pedidos.ts` (pedido do agente espera o clique do usuário, 5 min),
`espera.ts` (`esperar_colegas`, até 4 min), `colega.ts`, `reaproveitar.ts`, `juntar.ts`.
`mcp/ferramentas.ts` (`criar_colegas` até `LIMITE_COLEGAS = 4`, `esperar_colegas`, `REGRA_COLEGAS`),
`mcp/protocolo.ts` (JSON-RPC; só `POST /mcp`, Host 127.0.0.1, sem Origin, `Bearer` de 64 hex por quadro),
`mcp/servidor.ts` (porta aleatória, corpo até 64 KB, chamada até 6 min).
`mcp/blocos/` (F6, D81: `ler_blocos`, `criar_blocos`, `atualizar_blocos`; `alcance.ts` diz o que o quadro enxerga,
`criar.ts`/`atualizar.ts` planejam as ops, `ferramentas.ts` aplica pela porta da lousa e recusa o que ampliaria o alcance).

### main: demais
`estado/` (armazém JSON atômico, corrompido vira `.corrompido-<ms>`, migração v1→v2), `arquivos/` (lateral
relativa ao repo, proteção contra `..` e junções), `kanban/` (`KANBAN.md` por projeto), `compartilhado/`
(repo git compartilhado por conta, D68), `atualizar/` (D69, PC parado), `avisos/`, `lousa/layout.ts`.

### src/renderer (tela)
- `App.tsx`: `BarraTopo` + `Lateral` + `Leitor` + `Lousa`, com `PedidoColegas` e `Paleta` por cima. Estado global
  mínimo por props; `registrarErros.ts` manda erros da tela ao main.
- `componentes/Terminal.tsx`: um `useEffect` por chave (`quadro:<id>`), cada comportamento é `ligarX()` que
  devolve o desligar; desmontar **não** fecha o terminal do main; `nodrag nowheel`; puros `escala`, `nitidez`,
  `desenhista` (WebGL, até 14 contextos), `links`, `teclas`, `soltar`.
- `componentes/useMenuNoBotao` + puro `lugarDoMenu`: todo menu em portal que nasce de um botão do quadro (D108).
- `lousa/`: `Lousa.tsx` (React Flow, `nodeTypes` fixos fora do componente), `QuadroNode`, janelas
  (novo quadro, juntar, pedido de colegas, kanban, celular, modelo), hooks (`useEstadoLousa`, `useSalvarLayout`
  500 ms, `useLigacoes`…), puros (`nos`, `juntarNos`, `atencao`, `repasses`…), barramento `foco.ts`.
- `lousa/blocos/` (F2, edição no estilo Miro): `useBlocos` (cópia do documento do main via `aoMudar`) →
  `useDocumento` (recusa `rev-velha` vira aviso) → `useDesfazer` (`pilha.ts`); `useSelecaoBlocos` + puro `colar.ts`
  (copiar, colar, duplicar, ordem); `BlocoNode`/`BlocoForma`/`formas.ts`; `BarraSelecao` + puro `barra.ts`
  (cor, borda, forma, fonte, tamanho); `fontesProntas` espera as fontes embutidas. Na `lousa/`: `useTeclasLousa`
  + puro `teclasLousa` (Delete, Ctrl+Z/Y/C/V/D só com foco na lousa), `useModoLousa`/`BotaoModo` (tecla V),
  `useTextoSalvo` (500 ms e na saída da edição). Tipos e ops em `src/shared/blocos.ts` e `shared/blocos/`.
  Fatia 49 (setas livres): `CamadaSeta` + `arrastarSeta` (gesto das alças), puros `alvoDaSeta`, `contorno`, `caminho`,
  `setaLivre`; ferramenta em `lousa/Ferramentas.tsx`. Fatia 52: `BarraLetra` + `shared/blocos/letra.ts` (letra em px),
  `formasNovas`, `arrumar.ts` (alinhar, distribuir), `guias.ts` + `useGuias` + `LinhasGuia`.
  F3 (conectores e frames): `arestasConectores` (puro: pontas flutuantes na borda) + `useConectores`/`ConectorEdge`/
  `PontaCentro`; gesto de desenhar em `BolinhasBloco` + `useGestoConector` + puro `novoConector` (sticky solto no vazio);
  menu da linha em `MenuConector` + `useMenuConector` + puro `opcoesConector`; frames em `FrameNode`, puro `frames.ts`
  (`dentroDoFrame`, `comFilhosDoFrame`, `ordemDosFrames`) e `useArrastarFrame`; `recemCriados` (ids que nasceram na tela:
  título do frame e sticky do conector abrem em edição) + `focoInsistente` (puro: repete o foco enquanto o nó não mede);
  `mesclarComTela` em `nosDeBlocos` (a tela só vale sobre o documento enquanto o `mover` dela não chegou).
  Fatia 53 (esquemas, D109): `src/renderer/src/lousa/esquema/`. Ações em `useEsquema`; teclas em `useTeclasEsquema`; o que abre por cima
  da lousa em `PorCimaDaLousa` (quem pede usa os armazéns de `janelas.ts`); PNG do frame em `pintar.ts`; contas puras em `teclado`, `naSeta`,
  `visual`, `listaColada`, `procurar`, `ligar`. A conta de organizar é dos dois lados: `src/shared/blocos/organizar.ts`, `arranjo.ts`, `ramos.ts`.
  Fatia 55 (D118): esconder aos poucos em `shared/blocos/ramos.ts` + `esquema/recolher.ts` e `umOuDois.ts`; `MenuPontaSolta` (seta solta no vazio);
  `BarraLinhas` + `setasDaSelecao` (setas e contorno em massa), `shared/blocos/contorno.ts`, `emLotes` (mais de 200 ops), `vaoDoTitulo`.
- `ambiente/` (Fatia 54, D110): `elementos.ts` lista tudo o que pode sair da tela (botão novo na tela entra aqui); `ambiente.ts` guarda os
  escondidos, a tela limpa e dá `useNaTela()`. A seção dos Ajustes é `config/SecaoAmbiente.tsx`; os botões do mapa, `Minimapa.tsx`.
- `lateral/`, `explorador/` (árvore lida só quando abre), `leitor/` (`Corpo` escolhe pela `visaoDe` de `src/shared/previa.ts`: `Pagina`, `ArvoreJson`, `Tabela`, imagem, markdown-it com `html: false`, ou código por `colorir`; quem entrega página e imagem é `src/main/arquivos/previa.ts`), `paleta/`
  (Ctrl+K na captura), `topo/` (contas, uso, aparência, prontos, atualização), `estilos/` (CSS puro por área).

### scripts, eslint-rules, provas
Ver a tabela de comandos do CLAUDE.md. `provas/rodar.mjs <cenario>` = build + app real com `--smoke --cenario`,
estado novo em `provas/saida/`; cenário é um script na tela que devolve `"ok": true`.

## Fluxos principais

```mermaid
sequenceDiagram
    participant T as Tela (Terminal.tsx)
    participant P as Preload
    participant H as handle()+zod
    participant A as alvo/ambiente
    participant S as ServicoTerminais
    T->>P: lousa.terminais.abrir({quadroId})
    P->>H: invoke terminais:abrir
    H->>A: resolverAlvo (pasta do repo, conta do quadro, comando)
    A->>S: montarAmbiente(perfil) + abrir pty
    S-->>T: terminais:dados (bufferInicial, depois eventos)
    T->>S: terminais:escrever (texto, 150 ms, Enter)
```

```mermaid
sequenceDiagram
    participant C as claude.exe (quadro A)
    participant M as ServidorMcp
    participant U as Usuário (tela)
    participant N as Colegas
    C->>M: criar_colegas (Bearer do quadro)
    M->>U: time:pedidoColegas (pergunta)
    U->>M: time:responderPedido (aceita ou mesmo terminal)
    M->>N: criarColega (cópia, mesma conta) + tarefa na fila
    C->>M: esperar_colegas (até 4 min por chamada)
    M-->>C: estado e última mensagem de cada colega
```

## Convenções

- Isolamento: nunca `process.env` inteiro; variável nova só via `VARIAVEIS_PERMITIDAS`; nada escrito nas
  pastas `~/.claude*`/`~/.codex*` (exceto criar a pasta vazia de conta nova e copiar o `.jsonl` na troca).
- IPC: nome em `shared/ipc.ts` → preload → `handle()` com zod → serviço. A tela é não confiável.
- Serviços recebem `Deps*` (disco, git, relógio, id) e são testados sem Electron; "puro" separado de "real".
- Texto que vira tecla passa por `inerte`/`literalPowerShell`/`limparPapel`.
- Teto de 350 linhas (lint); regra de negócio em função pura com `*.test.ts` ao lado; `log()`, nunca console.

## Armadilhas

1. Texto e Enter separados (150 ms); sem `temClaude` o texto cai no PowerShell.
2. `Tomada.usar()` antes de `ligar()` lança; a ordem de `ordemDoEstado` é regra.
3. Mudou o Claude: `contratoClaude.ts` + prova `contrato-claude`. OSC 7501 parou no 2.1.317 (estado por ganchos, D63).
4. Caminho com `$ \ " % !` quebra o statusLine (`caminhoServe` recusa).
5. Quadro com estado próprio precisa se inscrever no `ciclo` ou vaza memória.
6. Provas dependem de nomes de classe CSS e do texto "Sidi v<versão>" na barra (smoke).
7. WebGL esconde o texto do DOM: provas usam `?desenho=dom`.
8. `soltar-versao.mjs` faz commit, tag e push de verdade (`--sem-push` para testar).

## Para mexer em…

- **Canal IPC novo:** `src/shared/ipc.ts` → `src/main/handlers/<area>.ts` com `handle()` + zod → `src/preload/index.ts`.
- **Variável de ambiente para o terminal:** `src/main/perfis/ambiente.ts` (`VARIAVEIS_PERMITIDAS`) + teste de isolamento.
- **Comando do agente / flag nova do Claude:** `src/main/terminais/alvo.ts` e `comandos.ts` + `shared/contratoClaude.ts`.
- **Estado do agente:** `src/main/agentes/estadoPorGancho.ts` e `ponte.ts`; ouvintes em `ordemDoEstado.ts`.
- **Ferramenta MCP:** `src/main/mcp/ferramentas.ts` (+ `protocolo.ts`), lógica em `src/main/time/`.
- **Ferramenta da lousa para o agente:** `src/main/mcp/blocos/` (esquemas em `definicoes.ts`); aviso na tela em `useLotesDoAgente`.
- **Tela de um quadro:** `src/renderer/src/lousa/QuadroNode.tsx` e as janelas em `lousa/`; terminal em `componentes/Terminal.tsx`.
- **Blocos da lousa:** tipo/op novo em `src/shared/blocos.ts` + `shared/blocos/ops.ts` (puro, com teste) e o zod em
  `src/main/blocos/esquema.ts`; tela em `src/renderer/src/lousa/blocos/`; prova `blocos` (opção `nota`).
- **Prova nova:** `provas/cenarios/<nome>.js` (1ª linha `// estado: <tipo>`) e o estado em `provas/estados.mjs`.
- **Versão:** escrever no `docs/ESTADO.md` e `node scripts/soltar-versao.mjs`.

## Fora do mapa

`docs/` (lidos à parte pelo CLAUDE.md), `node_modules/`, `out/`, `release/`, `build/` (binários), conteúdo
dos CSS e dos testes. ~29 arquivos de `src/main` foram lidos por cabeçalho e assinatura, não linha a linha.
