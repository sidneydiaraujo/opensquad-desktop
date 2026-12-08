# Plano de execução: o front novo do Mãozinha (Proposta C)

Escrito em 08/12/2026. A referência visual é o protótipo `docs/discovery/front-novo/proposta-c/`, aprovado
pelo Sidney, com as fotos de cada estado em `proposta-c/referencias/*.png` (1440×900, sem animação). A foto
vale mais que a descrição: na dúvida, abra a foto.

Quem executa: o script `scripts/front-novo/rodar.ps1`, num terminal fora do Mãozinha. Ele roda **ondas**.
Cada onda é uma sessão nova do Claude Code: o Opus (esforço médio) planeja, distribui e confere; os
subagentes Sonnet (esforço alto) escrevem o código. Quando a onda acaba, o estado fica em `PROGRESSO.md`, e a
onda seguinte começa do zero lendo esse arquivo. É assim que a execução "compacta e retoma" sem perder o fio:
nada importante fica só na memória de uma sessão.

---

## 1. Como o Mãozinha está hoje (08/12/2026, versão 0.4.20)

| O quê | Número | O que isso pede do plano |
|---|---|---|
| Tela (`src/renderer/src`) | 234 arquivos TS/TSX, ~16,9 mil linhas | Mudar por pedaço, nunca tudo de uma vez |
| CSS (`estilos/`) | 30 arquivos, 4.769 linhas | Cor solta vira variável do contrato de tema (F1) |
| No teto de 350 linhas | `quadro.css` 350; `lousa.css` 329; `QuadroNode.tsx` 269 | Dividir antes de redesenhar (F4) |
| Ícones | `topo/Simbolos.tsx`, `blocos/BarraSelecao.icones.tsx` e emojis soltos | Um conjunto só, próprio (F3) |
| Provas na janela | 59 cenários em `provas/cenarios/`, vários dependem de nome de classe | Quem renomeia a classe conserta o cenário no mesmo commit |
| Tema | um escuro só, com tokens em `tokens.css`; "Aparência do terminal" num popover | Contrato de tema, o claro vira padrão (F1, F2) |
| Pendente no `main` | aceite da 0.4.20 (itens 156–161) e a Fatia 43 | A Fatia 43 entra aqui (F18), junto com o "T" das fontes |
| Dependências da tela | react, xyflow, xterm, markdown-it, zod | **Nenhuma lib nova** neste plano (ícones e luvinha próprios) |

O que já existe e não pode se perder: o menu das 8 fontes na barra da seleção (T38.8, `fontesProntas.ts`,
aceite 151). Hoje ele abre pelo controle "Fonte"; no desenho novo ele abre pelo "T", sempre com as 8 fontes,
cada nome escrito na própria fonte.

## 2. Regras para todas as ondas

1. **Fidelidade:** a foto do protótipo é a especificação (modo FIDELIDADE da skill `ux-ui-designer`). Os
   tokens trocam o *valor* das cores, nunca a *forma*. Quando o app tem um dado que o protótipo não tem (ou o
   contrário), escreva o desvio em `PROGRESSO.md`, em "Desvios", com o motivo. Desvio que ninguém anotou é erro.
2. **O que fica de fora** (decidido pelo Sidney): Galáxia e fundo vivo; desenho novo do "Juntar o time" (fica
   só a chave para desligar, em Ajustes → Agentes); faixa do estado "encerrado"; ícone do app no Windows;
   migrar o `@xyflow/react`; Fatia 32; das contas grátis, o anel, o estado e o MCP da lousa nos provedores novos
   (fatias E e F do estudo).
3. **Comportamento não muda**, salvo onde o protótipo muda de propósito ou uma fatia CG pede (as contas grátis
   mexem no main de propósito, §4b): isolamento de contas, IPC, o que o
   main decide. A tela nova chama as mesmas funções que a velha chamava.
4. **CLAUDE.md do repositório vale inteiro:** teto de 350 linhas, regra de negócio em função pura com teste ao
   lado, `console` só no `log.ts`, canal novo de IPC na ordem `shared/ipc.ts` → `handle()` com zod →
   preload, comandos sempre pelo `npm run` ou pelo `node provas/rodar.mjs`.
5. **Movimento:** tudo que se mexe (luvinha, spinner, ilha) para com `prefers-reduced-motion`. As fotos das
   provas já saem com o movimento reduzido.
6. **Cor:** nada de coral perto de `#D97757`. A cor de destaque é a turquesa (`#0E8F9B` no claro, `#2CC5D2`
   no escuro). As cores de estado são fixas: trabalhando, esperando e pronto.
7. **Contraste é teste** (D86): todo par de texto do contrato ≥ 4,5:1; contorno de forma e anel ≥ 3:1; cores
   de bloco com ΔE2000 ≥ 10 entre si (as duas exceções medidas estão na `MATRIZ.md` §3.1).
8. **Git:** só na branch `front/novo`. Um commit por fatia, em inglês (`feat:`, `fix:`, `refactor:`,
   `test:`, `docs:`), com o rodapé `Co-Authored-By` que a sessão mandar. **Nunca** push, merge, tag,
   `soltar-versao` nem `dist`.
9. **Sem dependência nova.** Se uma fatia provar que precisa de uma, ela para em BLOQUEIO e pergunta.

## 3. Tamanho de uma fatia (35% do contexto)

Um subagente Sonnet recebe uma fatia e não pode passar de ~35% da janela dele. Na prática:

- lê no máximo ~1.200 linhas de código (ele recebe o caminho e o trecho, não o repositório);
- toca no máximo ~6 arquivos e escreve até ~400 linhas novas;
- olha no máximo 4 fotos de referência.

Se a fatia não couber, o Opus a divide (F9a, F9b...) e escreve a divisão em `PROGRESSO.md` **antes** de
mandar. O Opus da onda também se limita a 35%: ele não lê código grande (manda um Sonnet ler e resumir), e o
script liga `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=35` como rede de segurança: se a sessão passar disso, ela
compacta sozinha e segue, com o `PROGRESSO.md` como memória.

## 4. As fatias

Formato de cada cartão: **Referência** (fotos em `proposta-c/referencias/`), **Toca** (arquivos esperados),
**Não toca**, **Pronto quando**, **Prova** (cenário da janela). Arquivos marcados com "novo" não existem hoje.

### F0 · Fundação (Opus, sem subagente)
- Cria a branch `front/novo` (o script já faz isso), registra as decisões D84 a D89 em `docs/DECISOES.md`
  (texto na seção 7) e escreve o cenário `provas/cenarios/front-fotos.js` (estado `demo`), que fotografa:
  lousa inteira, um quadro de perto, o topo, a lateral, a paleta (Ctrl+K), o "Novo quadro" e o leitor. Opção
  `escuro`: mesmas fotos no tema escuro (só passa a valer depois da F1).
- Escreve `execucao/CORRESPONDENCIA.md`: para cada parte do protótipo, o componente do app que a desenha hoje
  (um Sonnet lê o código e devolve a tabela; o Opus confere).
- **Pronto quando:** `npm run check` verde; `node provas/rodar.mjs front-fotos` tira as fotos do app de hoje
  (é o "antes"); as decisões estão escritas.

### F1 · Temas por contrato, claro como padrão
- **Referência:** `inicio.png`, `tema-escuro.png`, `tema-escuro_ajustes.png`.
- **Toca:** `temas/contrato.ts`, `temas/claro.ts`, `temas/escuro.ts`, `temas/contraste.ts` + teste,
  `temas/aplicar.ts`, `temas/preferencias.ts` + teste (migra a `lousa.aparencia` de hoje), todos novos;
  `estilos/tokens.css` (encolhe para o contrato); `componentes/tema.ts` (xterm com
  `minimumContrastRatio: 4.5` e `brightBlack` corrigido); `Lousa.tsx` (`colorMode` do React Flow); canal
  `app:aparenciaJanela` (ipc → handler com zod → preload) para a janela abrir sem piscar na cor do tema.
- **Não toca:** a forma de nenhum componente; os outros CSS, salvo trocar cor solta por `var(--…)`.
- **Pronto quando:** o app abre no claro com o pontilhado do protótipo; o escuro troca na hora; o teste de
  contraste cobre todos os pares; a preferência antiga continua valendo.
- **Prova:** `aparencia`, `front-fotos` e `front-fotos escuro`. Divida em F1a (contrato, tokens e
  testes) e F1b (janela, xterm e React Flow) se passar do tamanho.

### F2 · Cor de destaque
- **Referência:** `inicio.png`, `cor-roxo.png`. **Toca:** `temas/destaque.ts` + teste (turquesa, azul, roxo,
  rosa, verde e grafite; o texto branco no botão ≥ 4,5:1 em cada uma, no claro e no escuro), `aplicar.ts`,
  `preferencias.ts`. **Pronto quando:** a troca muda botões, a ferramenta ativa e o foco, e nada de estado.
  A escolha na tela fica para a F9. **Prova:** teste puro + `front-fotos`.

### F3 · Ícones próprios
- **Referência:** o sprite `<svg><symbol>` do `proposta-c/index.html` (traço do Lucide, desenhado à mão).
- **Toca:** `componentes/Icone.tsx` e `componentes/icones.ts` (mapa nome → caminhos, com o aviso da licença
  ISC do Lucide no topo), um teste que diz que todo nome usado existe no mapa. Depois troca os usos de
  `topo/Simbolos.tsx` e `blocos/BarraSelecao.icones.tsx` e apaga os dois.
- **Não toca:** o layout. Os emojis da interface viram ícone; emoji escrito pelo usuário fica.
- **Pronto quando:** um conjunto só, 18–20 px, traço 1,75. **Prova:** `cabecalho`, `ferramentas`, `selecao`.

### F4 · Dividir o quadro (sem mudar o visual)
- **Toca:** `estilos/quadro.css` vira `quadro-moldura.css`, `quadro-cabecalho.css` e `quadro-estados.css`;
  extrai `lousa/CabecalhoQuadro.tsx` (novo) de `QuadroNode.tsx`. **Pronto quando:** o "antes" e o "depois"
  da `front-fotos` são iguais. **Prova:** `cabecalho`, `fatia8`, `hibernar`.

### F5 · O quadro no desenho da B
- **Referência:** `inicio.png` (Claude 51, Designer B, Arquiteto, Revisor), `dormindo.png`, `fechar.png`.
- **Toca:** `CabecalhoQuadro.tsx`, `QuadroNode.tsx`, os três CSS da F4, `lousa/Dormindo.tsx`,
  `lousa/BotaoFechar.tsx`, `lousa/MensagensProntas.tsx`.
- **O que se vê:** a aba da conta em cima do quadro (P/E e "Claude"/"Codex"); título, subtítulo, pasta ou
  ramo; a faixa de estado (Trabalhando, Esperando você, Pronto, Dormindo) com modelo, esforço e o anel do
  contexto; respostas rápidas embaixo; segurar para fechar; dormindo com o terminal borrado e o botão
  "Acordar". **Pergunta pendente some enquanto dorme e volta ao acordar** (decisão do ponto 6). Encerrado
  não tem faixa (ponto 2).
- **Prova:** `cabecalho`, `hibernar`, `fatia8`, `prontas`, `anel`, `modelo`, `escrevendo`. Divida em F5a
  (moldura, aba, faixa) e F5b (respostas, fechar, dormindo) se passar do tamanho.

### F6 · Estados do quadro
- **Referência:** `ampliado.png`, `varios.png`, `aolado.png`, `buscaterm.png`, `papel.png`.
- **Toca:** os componentes de ampliar, seleção de vários, abrir ao lado, busca no terminal (Ctrl+F) e papel
  (o que o `CODEBASE_MAP` apontar). **Prova:** `ampliar`, `selecao`, `copias`, `tamanho`.

### F7 · Ilha no topo
- **Referência:** `inicio.png`, `ilha.png`, `tema-escuro_ilha.png`, `prontos.png`.
- **Toca:** `topo/Ilha.tsx` e `topo/ilha.ts` + teste (`resumoDaIlha`: contagem, prioridade esperando >
  trabalhando > pronto), ambos novos; `topo/BarraTopo.tsx`, `topo/FilaProntos.tsx`, `topo/UsoConta.tsx`,
  `estilos/topo.css`. Logo e pasta à esquerda; busca (Ctrl K), avisos e ajustes à direita.
- **Prova:** `prontos`, `uso`, `barra`, `atalhos`.

### F8 · Barra vertical e gavetas
- **Referência:** `inicio.png` (barra da esquerda), `gaveta-quadros.png`, `gaveta-historico.png`,
  `gaveta-arquivos.png` (com a bolinha piscando onde o agente escreve), `tema-escuro_gaveta-quadros.png`.
- **Toca:** `lateral/*`, `explorador/*` (só a casca), `estilos/barra-ferramentas.css`, `historico.css`,
  `explorador.css`. **Prova:** `lateral`, `historico`, `navegar`, `escrevendo`, `ferramentas`.

### F9 · Menu de configurações
- **Referência:** `ajustes.png` (Aparência), `ajustes-contas.png`, `ajustes-terminal.png`,
  `ajustes-agentes.png`, `ajustes-atalhos.png`, `ajustes-atualizacao.png`, `tema-escuro_ajustes.png`.
- **Toca:** pasta nova `config/` (cada arquivo bem abaixo de 350 linhas): a janela, a navegação, a busca nas
  configurações (`secoes.ts` + teste), uma seção por arquivo. `Ctrl+,` abre. Os popovers da barra de cima
  (`Aparencia`, `PainelContas`, `ContextoConfig`, `UsoConfig`) saem e o conteúdo deles vai para as seções.
- **Ajustes → Agentes** ganha a chave **"Juntar o time"** (ligada por padrão). Desligada, a tela não oferece o
  "Juntar o time". Se a decisão de oferecer estiver no main, a preferência segue a regra de IPC do CLAUDE.md.
- **Divisão obrigatória:** F9a (janela, busca, Aparência com tema e destaque, Atalhos, Atualização) e F9b
  (Contas, Terminal, Agentes). **Prova:** `aparencia`, `painel`, `uso`, `juntar-time`, `atualizar`, `atalhos`.

### F10 · Minimapa, vistas e zoom
- **Referência:** canto direito de baixo do `inicio.png`; `cena-plano.png`. **Toca:** `lousa/Minimapa.tsx` e o
  CSS dele, o controle de zoom (canto esquerdo de baixo). **Prova:** `minimapa`, `vistas`, `zoom-de-cima`.

### F11 · Leitor
- **Referência:** `leitor.png`. **Toca:** `leitor/*`, `estilos/leitor.css`. **Prova:** a que o
  `provas/README.md` indicar para o leitor (hoje: `navegar`).

### F12 · Paleta (Ctrl+K)
- **Referência:** `paleta.png`. **Toca:** `paleta/*`, `estilos/paleta.css`. **Prova:** `paleta`.

### F13 · Lousa vazia e cenas
- **Referência:** `cena-vazia.png`, `cena-time.png`, `cena-plano.png`. **Toca:** a lousa vazia
  (`lousa-vazia`), o fundo pontilhado. **Prova:** `lousa-vazia`, `frames`, `kanban`.

### F14 · Janelas de criar
- **Referência:** `novo.png`, `novo_pastaampla.png`, `colegas.png`, `conta.png`, `templates.png`.
- **Toca:** `lousa/NovoQuadro.tsx` (conta, pasta com os atalhos e o "✦ Livre · rascunho da conta", aviso de
  pasta ampla, tipo), `lousa/PastaAmpla.tsx`, a janela de colegas, a de conta e a de templates.
- **Prova:** `livre`, `pasta-ampla`, `pedir-colegas`, `templates`, `time`.

### F15 · Juntar, celular, conector e barra da seleção
- **Referência:** `juntar.png`, `celular.png`, `conector.png`, `cena-plano.png` (barra da seleção, fantasma
  do clone vazado).
- **Toca:** `lousa/JanelaJuntar.tsx`, `lousa/CelularDoQuadro.tsx`, `blocos/MenuConector.tsx`,
  `blocos/BarraSelecao.tsx` e os CSS deles. **A barra da seleção guarda o menu das 8 fontes** (agora pelo
  "T"). **Prova:** `juntar`, `conectores`, `menu-conector`, `selecao`, `blocos nota`, `mexer-blocos`.
  Divida em F15a (juntar e celular) e F15b (conector e barra) se passar do tamanho.

### F16 · Avisos e atualização
- **Referência:** `avisos.png`, `atualizacao.png`. **Toca:** `topo/Avisos.tsx` e `topo/avisos.ts` + teste
  (`deveAvisar`: não avisa quem está em foco, junta avisos em sequência de até 5 s, no máximo 3 na tela),
  `topo/AvisoAtualizacao.tsx`. **Prova:** `atualizar`, `prontos`.

### F17 · Luvinha e abertura
- **Referência:** `marca.png`, `carregando.png`, `dormindo.png` (luva fechada), `inicio.png` (aberta no topo).
- **Toca:** `componentes/Luvinha.tsx` e `componentes/luva3d.ts` (novos: porta do `proposta-c/luva3d.js`, SVG
  redesenhado, sem lib), a abertura do app. Aberta e girando enquanto algum terminal está acordado (uma volta
  a cada 7 s), fechada quando todos dormem, parada com `prefers-reduced-motion`, sem giro em 16 px. O cálculo
  da pose fica em função pura com teste. **Não toca:** o ícone do Windows (fora do plano).
- **Prova:** `front-fotos`, `hibernar`, `desempenho` (a luva não pode pesar com 12 terminais).

### F18 · Acabamento dos blocos (a Fatia 43 com o "T" e as cores medidas)
- **Siga `docs/plano/fatia-43-acabamento-blocos.md` à risca**: T43.1 (grade 3×3 para alinhar o texto), T43.2
  (escolher a forma antes de desenhar), T43.3 se couber.
- **Junto:** o "T" da barra da seleção abre as 8 fontes (as de `fontesProntas.ts`, nome escrito na própria
  fonte), e as cores de bloco passam a ser as medidas do protótipo: tokens `--b-*` (fundo) e `--bt-*`
  (contorno, ≥ 3:1) no claro e no escuro, valores em `proposta-c/estilo.css` e conta em `MATRIZ.md` §3.1. O
  teste de contraste da F1 ganha esses pares.
- **Prova:** `ferramentas`, `mexer-blocos`, `blocos nota`, `agente-escreve sem-claude`, `bloco-agente sem-claude`.
- **Divisão obrigatória:** F18a (cores, contornos e o "T") e F18b (T43.1 e T43.2). A Fatia 43 tem itens de
  aceite próprios: o Opus copia esses itens para o roteiro da F19.

### F19 · Conferência final e roteiro de aceite (Opus)
- Roda `npm run check`, `npm run smoke` e **todos** os cenários que não usam Claude de verdade (lista no
  `provas/README.md`), mais `contrato-claude` e `esforco-ao-vivo` (com Claude de verdade, permitidos pelo
  acordo de 08/11).
- Tira `front-fotos` e `front-fotos escuro` e compara cada foto com a referência. Escreve
  `execucao/COMPARACAO.md` (foto do app × foto do protótipo, o que bate e o que desviou).
- Escreve no roteiro os itens de aceite das CG (selo nos três lugares, quadro de site do ChatGPT e do DeepSeek
  logando com e-mail, URL de fora abrindo no navegador, OpenCode e Antigravity se entraram).
- Pede ao subagente `security-reviewer` uma revisão do diff de `src/main`, `src/preload` e `src/shared`
  (canais novos de IPC) e ao `test-coverage-auditor` as lacunas de teste das funções puras novas.
- Escreve os itens novos no `docs/aceite/roteiro.md` (o roteiro que o Sidney segue no fim), uma linha no
  diário do mês e o `docs/ESTADO.md`. Põe `STATUS: FIM` no `PROGRESSO.md`.

## 4b. Contas grátis (CG), pedido do Sidney em 08/12/2026

Entram junto com o front, depois da F18 e antes da F19. A fonte é `docs/discovery/contas-gratuitas/viabilidade.md`
(leia a seção da fatia antes do brief). Estas fatias **mexem no main de propósito**, sempre na ordem do CLAUDE.md
(`shared/ipc.ts` → `handle()` com zod → preload), com `montarAmbiente()` montando o ambiente do zero e a tela
mandando só o id do quadro. Nenhuma lê `auth.json` de ninguém nem escreve em pasta de configuração de CLI.

### CG-A · Selo GRÁTIS / PAGO em todas as contas
- Campo **Plano: Grátis / Pago** no perfil (opcional, salvo no estado com zod; perfil antigo sem o campo = não
  informado, nada aparece). Na conta Claude vem preenchido pelo `subscriptionType` que `perfis/conta.ts` já lê
  (regra pura `planoDaConta(subscriptionType)` com teste: `free` → grátis, `pro`/`max`/`team`/`enterprise` → pago,
  o resto → não informado). Codex e as outras: o usuário informa na janela de nova conta e na edição da conta.
- Etiqueta "GRÁTIS" em tom neutro (cinza-esverdeado, contraste ≥ 4,5:1 nos dois temas, nunca coral) no cabeçalho
  do quadro, na lista de contas da lateral e na janela "novo quadro". Dica: "Conta grátis: limite curto, e o que
  você manda pode treinar o modelo. Não use com dado de cliente."
- **Prova:** `cabecalho`, `lateral`, `templates` e a `front-fotos`. Teste da regra pura e do esquema.
- Registra a **D90** em `docs/DECISOES.md` (selo informado; automático só no Claude; nunca ler o `auth.json`).

### CG-D · Quadro de site (ChatGPT e DeepSeek; Gemini só se o login passar)
- Tipo novo de quadro: o **main** cria uma `WebContentsView` com `sandbox: true`, sem preload, sem Node,
  `partition: 'persist:site-<id da conta>'`, e abre uma URL de uma **lista fechada** no main (`chatgpt.com`,
  `chat.deepseek.com`, `gemini.google.com`). A tela manda só o id do quadro; nunca uma URL. Navegação para fora
  dos domínios da lista abre no navegador do sistema (`setWindowOpenHandler` + `will-navigate`), e nenhuma
  permissão (câmera, microfone, notificação) é dada.
- A view acompanha a posição e o zoom do quadro na lousa (o main recebe o retângulo em pixels da tela, validado
  com zod) e some quando o quadro sai da vista, minimiza ou hiberna. Sem automação: o Mãozinha não manda texto ao
  site nem lê a página; o quadro de site fica fora do "mandar ao agente", do time e do MCP.
- Regra pura com teste: `urlPermitida(url)` e `retanguloValido(r)`.
- **Prova:** cenário novo `quadro-site` com uma página local servida pelo próprio cenário (sem internet): abre,
  acompanha o arraste, bloqueia URL de fora da lista. **Revisão obrigatória** do `security-reviewer` no diff de
  `src/main`, `src/preload` e `src/shared` antes do commit; achado importante não corrigido = BLOQUEIO.
- Registra a **D91** (por que `WebContentsView` e não `<webview>`; lista fechada; sem automação).
- **Divisão obrigatória:** CG-D1 (main: view, lista, partição, canais, testes) e CG-D2 (tela: tipo de quadro,
  janela de criar, retângulo, prova).

### CG-B · Provedor OpenCode e CG-C · Provedor Antigravity (`agy`)
- **Só rodam se existir `docs/discovery/contas-gratuitas/teste-a-mao.md`** com o resultado do teste à mão do
  Sidney (onde cada CLI guarda o login e se aceita trocar a pasta por variável). Sem esse arquivo, a onda marca
  as duas como `bloqueada: falta o teste à mão` **sem** pôr `STATUS: BLOQUEIO` e segue para a F19.
- Com o arquivo: `Provedor` ganha o valor novo (`src/shared/model.ts`, zod de `estado/esquema.ts` e de
  `handlers/perfis.ts`), comando em `terminais/comandos.ts`, variáveis da pasta em `perfis/ambiente.ts` (as que o
  teste à mão provou; OpenCode = as **quatro** `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `XDG_CACHE_HOME` e
  `XDG_STATE_HOME`, cada uma numa subpasta da pasta da conta: com só duas, o histórico vaza para a pasta padrão), detectar
  instalado como o `codex` em `detectar.ts`, login dentro do terminal. Os extras que só o Claude tem (anel,
  estado, compactar, hibernar, colegas, MCP) ficam desligados com aviso, como no Codex.
- Se o teste à mão disser que o `agy` não troca de pasta: só a conta padrão do Antigravity, e a janela de nova
  conta explica por quê.
- Teste do `montarAmbiente()` para cada provedor novo (só as variáveis da lista, nunca `HOME`, nunca chave).
- **Prova:** `git-conta`, `fantasmas` e um cenário novo `provedor-novo` com um executável falso (como as provas
  de Codex fazem), sem conta real.
- Resultado do teste (08/12/2026): OpenCode isola e roda sem login; `agy` não instalado, então a CG-C fica
  `bloqueada: agy não instalado` e só a CG-B roda.
- Registra a **D92** (quatro variáveis XDG por conta no OpenCode, por que isso não enfraquece o isolamento).

## 5. Ondas e paralelismo

Duas fatias só rodam juntas se as listas de arquivos não se cruzam. Na dúvida, o Opus põe na onda seguinte.
Os subagentes da mesma onda escrevem na mesma pasta (sem worktree), por isso **nenhum deles roda o
`npm run check` inteiro nem faz commit**: cada um roda só o teste do que escreveu (`npx vitest run <arquivo>`)
e devolve a lista de arquivos tocados. Quando todos terminam, o Opus roda o check, as provas e faz **um commit
por fatia** com `git add <arquivos daquela fatia>`.

| Onda | Fatias (∥ = em paralelo) | Por que nesta ordem |
|---|---|---|
| 1 | F0 | Tudo depende das fotos do "antes" e das decisões |
| 2 | F1 ∥ F3 ∥ F4 | Base: cor, ícone e quadro dividido, em arquivos diferentes |
| 3 | F2 ∥ F5 | Destaque sobre o contrato; quadro novo sobre a F4 |
| 4 | F6 ∥ F7 ∥ F8 | Estados do quadro, topo e lateral não se cruzam |
| 5 | F9a ∥ F11 ∥ F12 | Configurações precisa do topo (F7) para tirar os popovers |
| 6 | F9b ∥ F10 ∥ F13 | |
| 7 | F14 ∥ F15 | Janelas e blocos |
| 8 | F16 ∥ F17 | Avisos e luvinha |
| 9 | F18a ∥ F18b | Fatia 43 por último: a barra da seleção já está no desenho novo |
| 10 | CG-A ∥ CG-D1 | Selo depois das janelas novas (F14); o main do quadro de site não cruza com o selo |
| 11 | CG-D2 | A tela do quadro de site sobre o main da onda 10 |
| 12 | CG-B ∥ CG-C | Só com o `teste-a-mao.md`; sem ele, as duas ficam `bloqueada` e a onda segue para a F19 |
| 13 | F19 | Conferência e roteiro (inclui os itens de aceite das CG) |

Treze ondas, de 1 a 3 subagentes em cada. Se uma onda acabar com sobra (fatias pequenas), o Opus pode puxar a
próxima fatia da fila na mesma onda, desde que continue abaixo dos 35%.

## 6. Mecânica de uma onda

1. O script abre `claude -p` com o roteiro `execucao/onda.md` (Opus, esforço médio).
2. O Opus lê este plano, o `PROGRESSO.md` e o cartão das fatias da vez. Carrega o `gestor-de-times-ia` (para
   orquestrar) e o `dev-product-builder` (para o padrão do repositório).
3. Para cada fatia, um Sonnet leitor ou o próprio Opus localiza o código; o Opus escreve o **brief**: objetivo,
   fotos de referência (caminho), arquivos que pode tocar, o que não pode, critério de pronto, provas e o
   formato da devolução. O brief fica em `execucao/briefs/Fxx.md` (sobrevive à compactação).
4. Manda os subagentes juntos (ferramenta Agent, `model: "sonnet"`, `effort: "high"`), um por fatia.
5. Confere cada devolução: lê o diff, roda `npm run check`, roda as provas do cartão e **abre as fotos** (a do
   app e a da referência) antes de aceitar. Divergência visual → manda o mesmo Sonnet corrigir (até 2 vezes).
6. Um commit por fatia. Atualiza o `PROGRESSO.md` (fatia feita, desvios, próxima onda) e sai.

**Parada:** o `PROGRESSO.md` começa com `STATUS: CONTINUAR`, `FIM` ou `BLOQUEIO`. O script para em `FIM`, em
`BLOQUEIO`, quando uma onda termina sem mudar o `PROGRESSO.md` duas vezes seguidas, ou depois de 20 ondas.
O mesmo erro duas vezes na mesma fatia vira `BLOQUEIO` com o comando e a saída (regra do CLAUDE.md).

## 7. Decisões que a F0 registra (D84 a D89; as CG registram D90 a D92)

| # | Decisão | Por quê |
|---|---|---|
| D84 | **Front novo = Proposta C.** Tema claro como padrão, escuro como opção; Galáxia e fundo vivo fora | Escolha do Sidney em 08/12/2026 |
| D85 | **Ícones próprios** no traço do Lucide, desenhados à mão, sem lib (licença ISC citada no arquivo) | Sem dependência nova e sem +37 MB no instalador |
| D86 | **Contraste é teste:** texto ≥ 4,5:1, contorno ≥ 3:1, cores de bloco ΔE2000 ≥ 10; xterm com `minimumContrastRatio: 4.5` | Tema bonito que ninguém lê é regressão silenciosa |
| D87 | **Cor de destaque** turquesa, com mais 5 à escolha (azul, roxo, rosa, verde, grafite); estados com cor fixa | Destaque é gosto; estado é informação |
| D88 | **CSP fica como está** (`worker-src 'none'`); a luvinha é SVG redesenhado por quadro, sem canvas e sem WebGL | Não abrir a segurança por enfeite |
| D89 | **Execução em ondas:** Opus médio planeja e confere, Sonnet alto escreve, branch `front/novo`, commits locais por fatia, sem push; o Sidney testa no fim | Pedido do Sidney em 08/12/2026 |

## 8. Riscos (e o que o plano faz com cada um)

- **Provas que dependem de nome de classe.** Quem renomeia conserta o cenário no mesmo commit e roda a prova.
- **A 0.4.20 já está instalada e há melhorias em andamento que vão no mesmo pacote** (resposta do Sidney,
  08/12/2026). Não se espera aceite antes. As melhorias que forem para o `main` durante a execução entram na
  `front/novo` por merge no fim (o Opus não faz; fica para o Sidney). **Mesma pasta:** o script troca a pasta
  inteira para a branch `front/novo`; outra sessão que edite `src/` ao mesmo tempo nesta pasta escreve dentro
  da branch do front. Melhoria paralela roda em outra cópia (worktree) ou depois das ondas.
- **`claude -p` não tem ninguém para responder.** Toda ferramenta fora da lista permitida é negada; o Opus
  trata a negação como BLOQUEIO, e não tenta outro caminho.
- **Foto não é olho humano.** A comparação por foto pega estrutura, cor e alinhamento; animação, sensação do
  arrastar e desempenho real ficam para o aceite do Sidney.
- **Quadro de site é a parte mais arriscada** (Electron mostrando site de fora). Por isso a revisão de
  segurança é obrigatória na própria onda, e o login do Google provavelmente não passa (o Gemini pode ficar de fora).
- **Custo.** Treze ondas com Opus e até 3 Sonnet cada são uma execução longa. O script aceita
  `-MaxBudgetUsd` por onda como trava.
