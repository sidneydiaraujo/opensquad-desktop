# Estado da construção

Só o que vale agora: a próxima tarefa, o que segue aberto e o que travou. O que já foi feito está no
diário, um arquivo por mês (`docs/diario/AAAA-MM.md`), e nas tabelas antigas de tarefas e ajustes
(`docs/diario/tarefas.md`).

**Como atualizar (a cada tarefa, no mesmo commit):** uma linha no diário do mês, no formato
`- **DD/MM/AAAA (id):** o que mudou, o que provou e o que ficou`. Este arquivo só muda quando a
próxima tarefa, um item aberto ou um bloqueio mudam. Teto: ~120 linhas (R4.25).

## Próxima tarefa

**Lousa de planejamento em 3 versões (pedido do Sidney, 06/12): cada uma entrega uma parte que funciona
sozinha; ele usa, passa o aceite, e só então sai a seguinte.** As 6 fatias (F1 a F6) já estão prontas na branch
`lousa/claude-49`; o main avança até o fim de cada parte. Cortes e porquês: `docs/plano/lousa-planejamento.md`, seção "Versões".
- **0.4.18 (release 1, MVP): A34, A35, D76, anel do contexto, F1 a F4.** Lousa de blocos (sticky, forma, texto,
  frame, conectores, barra da seleção, Ctrl+Z, tecla V, fontes embutidas) e bloco → agente ("Mandar ao agente" e
  "Abrir agente"). Aceite: itens 141 a 146 e 150 a 153. Ao abrir, as notas viram blocos de texto uma vez só (o
  `estado.json` guarda as antigas).
- **0.4.19 (release 2): F5 (os 12 templates), a barra de ferramentas vertical à esquerda e o anel com a parte fixa
  (A36).** Pedido do Sidney em 07/12, junto com a 0.4.18 em uso: a barra é a entrada dos blocos e dos templates; o
  anel mostra mais escuro o que o /compact não tira ("compactei e já estou em 52%"). Aceite: 147 a 149, 153 a 155.
- **0.4.20 (release 3): F6, o agente desenha na lousa por MCP, também no frame vazio do usuário (D81), e a
  usabilidade dos blocos (D83)**, pedida pelo Sidney ao usar a 0.4.19: desenhar o bloco com o mouse, 2º clique edita,
  moldura que arrasta, alças maiores, clone pela bolinha, cards ligados como um assunto só e o anel só com o contexto
  atual. Aceite: 156 a 161.

**Versão 0.5.16: esconder aos poucos, seta solta, frame e edição em massa (Fatia 55, D118, 30/12).** Entregue ao app instalado, sem push. Traz: esconder os cards aos poucos, seta solta com menu, título e contorno do frame, setas e contornos em massa (`docs/plano/fatia-55-pedidos-planejamento.md`). Aceite: 237 a 240.

**Versão 0.5.15: nada se mexe sem fim na tela (D117).** Leva junto a 0.5.14, que não chegou a ser instalada. Medido em cópia, com 3 terminais: parado, de 19% para 0% de um núcleo; trabalhando, de 76% para 5%; texto correndo, de 89 a 113% para 18 a 28%. Já instalada (visto em 30/12). Falta medir no app instalado, com agentes de verdade. Aceite: 236. Próximo item de peso: `lousa:salvarLayout` grava de forma síncrona e travou 1,3 s em 28/12.

**Versão 0.5.14: o leitor roda protótipo HTML e mostra JSON, CSV, imagem e código com cor (D116).** Publicada sem entregar: o Sidney instala quando parar os trabalhos (`node scripts/preparar-atualizacao.mjs` ou o exe em `release/`). Peso medido em 27/12 com seis terminais: protótipo real aberto, 487 MB contra 315 MB sem arquivo; ao fechar sobram uns 90 a 100 MB, que quase não crescem em mais dez aberturas. Aceite: 233 a 235.

**Versão 0.5.13: dormir na hora, barra que recolhe, uma caixa de escrita e o app mais leve (D112 a D115).** Já instalada (visto em 27/12). O atualizador não trabalha mais com o PC em uso e a borda que gira gasta um terço. A lua no cabeçalho põe o quadro para dormir na hora; a barra da esquerda pode se recolher numa setinha (Ajustes › Meu espaço); o quadro do agente tem uma caixa de escrita só. Aceite: 228 a 232.

**Versão 0.5.12: os cartões do painel da ilha do centro levam ao quadro pelo clique em qualquer parte (D111).** Quem dorme continua dormindo. Aceite: 227.

**Versão 0.5.11: "Meu espaço", cada um escolhe o que aparece na tela (Fatia 54, D110).** Cada botão da tela liga e desliga em Ajustes › Meu espaço; o olho do mapa deixa a tela limpa para apresentar. Plano: `docs/plano/fatia-54-meu-espaco.md`. Aceite: 224 a 226.

**Versão 0.5.10: a lousa de planejamento desenha esquemas (Fatias 49 a 53, D104 a D109).** As 17 melhorias do protótipo entraram: organizar pelas setas, desenhar pelo teclado, lista que vira esquema, pontas, "+" na seta, grupo, trava, etiquetas, trocar tipo, pincel, letra que cabe, recolher, procurar, frame em PNG, apresentar, atalhos e o agente que organiza o que desenha (`docs/plano/fatia-53-esquemas.md`). Aceite: 215 a 223. Vai junto, ainda não instalado: Links do terminal que abrem no primeiro clique e sem travar a janela (Fatia 50), tela "Estamos preparando tudo" com a confiança da pasta aceita sozinha (Fatia 51), setas livres (Fatia 49), letra, 16 formas, alinhar e guias (Fatia 52), compactar o Codex com texto na caixa e menus presos ao botão (D108). Só chegam ao app instalado com uma versão nova. Aceite: itens 206 a 214. Fica aberto: a tela branca não foi reproduzida; se voltar, olhar o registro do dia (`docs/revisao/desempenho-2026-12-20.md`).

**Versão 0.5.9: Codex compacta pelo próprio `/compact` e sem "terminou" falso (Fatia 48, T48.8, D103).** O anel do quadro Codex digita o `/compact` do Codex (só dá Enter se o menu dele aparecer) e a compactação não dispara alarme. A vigia ignora as conversas do revisor `codex-auto-review`, que davam "terminou" a cada aprovação e tomavam o lugar da conversa do quadro (ao reabrir, volta para a conversa certa). Provado com o Codex de verdade (`codex-vivo`). Aceite: 205.

**Versão 0.5.8: o quadro Codex com kanban, modelo e esforço (Fatia 48, T48.7, D102).** A 0.5.7 só mudou o Codex por dentro; a tela escondia dele o kanban e o modelo. Agora o quadro Codex tem o botão e a etiqueta do kanban ao vivo, o chip de modelo e esforço (a lista é a da própria conta, com "ultra"), o anel do contexto e o uso no Novo quadro e nos Ajustes. Trocar o modelo reabre o Codex na mesma conversa quando ele para. Celular, compactar, hibernar e colegas continuam só no Claude. **Ainda sem prova com o Codex de verdade na janela** (a mesma `codex-vivo` da 0.5.7); a troca pela linha de comando foi provada com `codex exec`. Aceite: 204.

**Versão 0.5.7: uso de cada conta logada no topo, Codex incluído (Fatia 48, D101).** Um widget por conta logada (Claude ou Codex, ícone próprio), com barras vazias enquanto nenhum agente dela falou; o uso do Codex vem do arquivo da conversa da conta (só leitura). O quadro Codex abre sem o Command Center e sem o aviso de versão do Codex, e passa a ter estado e reabrir pela mesma leitura, **ainda sem prova com o Codex de verdade** (a prova `codex-vivo` espera o quadro do redacao-ia fechado). Aceite: 203.

**Versão 0.5.6: conta Codex reconhece o login e o agente Codex nasce com a regra e as ferramentas (Fatia 48, D100).** O cartão da conta pergunta ao próprio Codex (`codex login status`) em vez de ficar sempre em "sem login" (a 0.5.5 mostrava "sem login" mesmo com o plano já logado). O quadro Codex abre com a regra do kanban, a dos blocos e as ferramentas do Mãozinha. Aceite: 201 e 202.

**Fatia 48, Codex em paralelo (D100), em andamento** (`docs/plano/fatia-48-codex-paralelo.md`). **Provado com o Codex de verdade em 16/12** (prova `codex-vivo`): estado trabalhando → terminou, aviso "Codex 1 terminou", painel com modelo, contexto e limites, uso no topo, e a troca de modelo reabrindo o quadro na mesma conversa ("GPT-6.2-Sol low"). **18/12 (T48.8, D103):** o anel compacta o Codex pelo `/compact` dele (provado: "Context compacted", sem alarme) e a vigia ignora o revisor `codex-auto-review`, que dava "terminou" falso e tomava o lugar da conversa do quadro; na versão 0.5.9. Aceite: 205. Falta T48.5 (colegas Codex) e a decisão L8 (skills). Histórico: T48.1 e T48.2 feitas (status da conta e agente com regra e ferramentas); T48.3 a T48.7 com o plano já logado (conta "Codex pessoal", 15/12) e duas decisões abertas (estado, skills). Aceite: 201 e 202.

**Versão 0.5.5: lembrete do kanban a cada mensagem (D99).** Com o kanban ligado, o agente recebe junto de cada mensagem do usuário o lembrete de criar ou mover o card antes do primeiro passo, e a regra diz que toda tarefa entra (pesquisa, definição, código). Vale depois que o agente reabre. Aceite: item 200. Fica aberto: o login Google nos quadros de site (o Google recusa o navegador embutido; entrar por e-mail e senha do site funciona).

**Versão 0.5.4: atualização que fechava e não instalava (D98).** O fork do `node-pty` ao fechar um terminal abria o Mãozinha de novo (a trava `runAsNode` da D61); agora o main reconhece o ajudante e só responde (`src/main/ajudantePty.ts`), e o instalador espera a pasta do app ficar sem processo (`build/installer.nsh`). De quebra, fechar um terminal volta a matar os programas de dentro dele. Aceite: item 199.

**Versão 0.5.3: Fatia 46 e Fatia 47.** A Fatia 46 (`docs/plano/fatia-46-preferencias-salvas.md`) leva as escolhas da tela para o `preferencias.json` do main e põe o botão Salvar nas configurações (o anel não some mais ao reabrir). A Fatia 47 (`docs/plano/fatia-47-kanban-vivo.md`, D97) é o **kanban ao vivo**: o botão do kanban abre a etiqueta presa ao terminal (proposta B aprovada), com os tickets andando entre as etapas, bloqueio, pedido de permissão e a lista de concluídos com o tempo por etapa. Aceite: itens 192 a 198. Abertos da 47: o alerta de permissão só foi provado em teste de unidade (a prova roda sem Claude); o tempo por etapa só conta a partir de quando o app viu o card; num terminal aberto numa pasta com vários projetos (a home) a etiqueta não acha o kanban do subprojeto.

**Versão 0.5.2: Fatia 45, sai o OpenCode** (`docs/plano/fatia-45-sem-opencode.md`, D96): o provedor, a conta, o cartão da Nova conta, as quatro `XDG_*` e as provas `provedor-novo` saem do código; só ficam Claude e Codex (mais os chats de site, D91, só para pesquisa). Terminal de IA grátis só volta se o modelo não guardar nem treinar com o conteúdo e o programa não ler fora da pasta do quadro sem pedir. Estado antigo com conta de provedor desconhecido abre normal (a conta e os quadros dela somem). Aceite: o item 181 foi retirado.

**Versão 0.5.1: Fatia 44, melhorias pedidas ao ver a 0.5.0** (`docs/plano/fatia-44-melhorias-0-5.md`): ícone da luvinha (D95), tag das contas PRO no topo com sessão e semana, painel só com as PRO, sem o chip da pasta, "Novo quadro" na barra da esquerda, alfinete no leitor e × para apagar vista no minimapa. Aceite: itens 185 a 191. A 0.4.20 fica guardada na branch `versao/0.4.20` e em `C:\Users\sidne\pessoal\lousa-ia-versoes\0.4.20`.

**Versão 0.5.0: front novo (Proposta C, D84 a D89), Fatia 43 e contas grátis (D90 a D92).** Os 13 pedidos do front novo (`docs/discovery/front-novo/execucao/PROGRESSO.md`): tema claro e escuro com cor de destaque, topo em três ilhas, barra vertical e gavetas com alfinete, quadro novo (aba da conta, segurar para fechar, ampliar com véu, busca no terminal), configurações, minimapa, paleta Ctrl+K, lousa vazia, janelas de criar, avisos à direita, cores novas dos blocos; a Fatia 43 (posição do texto e forma antes de desenhar); o selo GRÁTIS, o quadro de site ("Chat de IA" com 9 sites) e o OpenCode como terceiro provedor. Depois da F19: o bloco criado pelo Ctrl+K ou desenhado em cima de um terminal vai para o lugar livre mais perto (antes ficava escondido atrás dele) e o aviso da lousa desce para baixo das ilhas. O Sidney testou no dev em 10/12 e mandou subir; o aceite formal (itens 162 a 184) fica para o uso do dia a dia. **Próxima tarefa:** ajustes que ele trouxer do uso da 0.5.0. Abertos: (1) lacunas de teste na ligação com o Electron: `src/main/sites/view.ts` (navegação, permissões, `webPreferences`) e o hook `useViewDoSite.ts`, que pedem extrair a decisão para função pura; (2) a prova `aparencia` segue falhando pela A14 (letra 11 px); (3) `blocos-300` instável (o Ctrl do clique às vezes não chega: 1 selecionado em vez de 20). CG-C (`agy`) segue bloqueada e a CG-E (Gemini CLI) foi descartada: o Google desligou o CLI para conta pessoal.
A 0.4.18 leva também a D76 (o "Compactar sozinho" não compacta de novo depois de um /compact de fora). Até ela
ser instalada, deixar essa caixa desmarcada na engrenagem (em 05/12 estava marcada com 40%: com a janela de 160 mil,
isso compacta a 64 mil e, somado ao automático do Claude, deu compactação a cada 4–14 min). O anel já mostra os tokens
sobre a janela de verdade (160 mil), não mais % × 1 milhão.

**Próxima versão (0.4.18): a primeira pelo `node scripts/soltar-versao.mjs` de verdade** (D72). A lógica
tem teste, mas o fluxo inteiro (check, dist, hash, commit, tag, push) nunca rodou: acompanhar cada passo e
anotar no diário o que falhou.

**Versão 0.4.17** (`release/Maozinha Setup 0.4.17.exe`, hash em `release/SHA256.txt`): D70 (esforço troca
ao vivo, até trabalhando) e A33/D71 (botão "📱 celular": mandar prompt pelo app do Claude). É a primeira que
chega pelo atualizador: o `npm run dist` já a deixou em `%APPDATA%\lousa-ia\atualizacao`, e a 0.4.16
instalada a aplica com o PC parado 10 min (ou "Instalar agora"). Aceite: itens 136 a 140 do roteiro.

**Instalador 0.4.16** (`release/Maozinha Setup 0.4.16.exe`, hash em `release/SHA256.txt`): Fatia 35
(D68, repositório compartilhado), Fatia 36 (D69, atualizar sozinho) e A32 (lateral recolhível). Instalar
à mão uma vez (a 0.4.15 não tem o atualizador) e reabrir os agentes; da 0.4.17 em diante o `npm run dist`
entrega a versão e o app instala sozinho quando o PC fica parado. Aceite: itens 128 a 138 do
`docs/aceite/roteiro.md` (128 a 133 na conta Empresa com a VPN ligada).

**Aceite do Sidney com o instalador 0.4.13** (`release/Maozinha Setup 0.4.13.exe`): reabrir todos os
agentes depois de instalar e seguir os itens 113 a 118 do `docs/aceite/roteiro.md` (estado dos agentes
pelos ganchos do Claude, D63). A 0.4.13 traz também tudo da 0.4.12.

**Instalador 0.4.14** (`release/Maozinha Setup 0.4.14.exe`) traz a D64 (o líder reaproveita colegas
livres e "✕ excluir" na linha): itens 119 a 121 do roteiro, além dos 113 a 118.

**Instalador 0.4.15** (`release/Maozinha Setup 0.4.15.exe`): D65 (quadro livre e projeto identificado
sozinho) e D66 (apresentação do time só junto do trabalho). Na engrenagem, escolher a pasta livre de
cada conta e reabrir os agentes. Aceite: itens 122 a 127 do roteiro.

**Aceite do Sidney com o instalador 0.4.12**, que traz a revisão de 07/11 inteira (`docs/revisao/2026-11-07.md`, blocos 1 a 4).

1. **Aceite do instalador 0.4.12** (`release/Maozinha Setup 0.4.12.exe`, hash em `release/SHA256.txt`):
   itens 103 a 112 do `docs/aceite/roteiro.md` (a revisão) e, ainda sem aceite, 80 a 102 (0.4.10 e 0.4.11). A16, A19, A21 e A27 ainda não foram testados com o
   Claude de verdade: se o agente não perguntar antes de paralelizar, o plano B é o gancho na
   Agent/Task (D57). Reabrir os agentes depois de instalar. Seguem valendo os itens 17 a 49 e 60 a 79.

Na 0.4.12, o primeiro abrir vai tirar da lista as cópias `claude-2` e `claude-4` e oferecer apagar as
branches `lousa/claude-2` e `lousa/claude-4`, que já foram juntadas (R3.16).

## Em aberto

**Aceites que esperam o Sidney** (roteiro em `docs/aceite/roteiro.md`):

| Id | O quê | Situação |
|---|---|---|
| T7.6, T8.8, T10.5, T11.3, T12.3, T13.2, T14.2 | Aceites das Fatias 7 a 14 | ⬜ |
| T15.3, T16.3, T18.3, T19.3, T20.3 | Aceites das Fatias 15 a 20 | ⬜ itens 42 a 48 escritos no roteiro |
| T21.3 | Aceite e instalador 0.2.0 | ⬜ instalador de 20/10; item 49 |
| T4.2, T5.4 | Aceites da jornada e da lousa livre | 🟡 parciais; o que faltou foi para a T6.6 (✅) |
| itens 17 a 49 e 60 a 79 | Aceite dos itens da 0.4.4 | ⬜ |

**Lousa de planejamento (blocos, templates, bloco → agente): sai em 3 versões.** A34, A35 (D75) e F1 a F6 feitas na
branch `lousa/claude-49`; F1 a F4 na 0.4.18, F5 na 0.4.19, F6 na 0.4.20. Plano em `docs/plano/lousa-planejamento.md`; discovery em
`docs/discovery/espaco-planejamento/` (`00-plano.md`, `05-decisoes-do-sidney.md`). Aceite: itens 141 a 146.
Furo da T38.7 fechado em parte pela F4: um bloco vai de novo a um **agente** (Claude ou Codex) pelo
"Mandar ao agente"; para um terminal comum (PowerShell) não há caminho, como a nota tinha.

**Lousa, o que sobrou da Fatia 52 (parte 2):** as propostas saíram na Fatia 53; nada espera escolha.

**Adiados ou guardados:**

| Id | O quê | Por quê |
|---|---|---|
| T1.4b, Fatia 9 | Ler o login do Codex/ChatGPT | ⏸ espera o Sidney começar a usar o ChatGPT |
| A18 | Renomear "lousa" para "mãozinha" no código e nas pastas | ⏸ guardado em 30/10 (D54: só o nome do app mudou) |
| R3.13+ | Hibernação sem clique: ao abrir o programa, os agentes dormindo acordam sozinhos na mesma conversa; com o programa aberto, talvez acordar ao pôr o quadro em foco (hoje: clique em "Acordar", e quem dorme segue dormindo ao reabrir o app) | ⏸ guardado pelo Sidney em 08/11: deixar como está e avisar se incomodar |
| Fatia 32 | Recado no meio do trabalho | ⏸ guardada; plano em `docs/plano/fatia-28-a-32-time.md` (D39) |
| ideias V1 | Do `docs/FUNCIONALIDADES.md` | ⏸ fora do pedido atual |

**Decisão em aberto (R2.12):** a chave do servidor dos agentes segue em texto no `<id>.mcp.json` da
pasta de dados. Passá-la por variável de ambiente iria contra a regra "nunca chaves no ambiente do
terminal"; o Sidney mandou seguir assim em 07/11.

## Bloqueios

Nenhum.

## Pontos de atenção

- `blocos-300` com 250 conectores (T39.7): a ida e volta (meta p95 < 20 ms) oscila entre rodadas iguais,
  de 10 a 61 ms (2 ok em 5), e já oscilava antes da F3 (50,7 ms em 2cc4894). Investigar o `aplicar` com
  muitos conectores antes da F6; as outras metas da D77 ficaram dentro. A `vistas` falha às vezes (moveu 0)
  com e sem a F3 (3 em 6 e 3 em 7).

- Uma rodada do `npm run check` teve um teste falhando uma vez, sem nome, e não repetiu (07/11). Voltou em
  05/12, depois da T40.4: "Errors 1 error" com 1145 testes passando, e a rodada seguinte passou. Sem nome de
  novo: na próxima vez, rodar `npx vitest run --reporter=verbose` e anotar o arquivo.
- A prova `selecao` falhou uma vez logo depois da `desempenho`, na cópia com a lousa a 80%, e passou nas
  3 rodadas seguintes (08/11, R4.23). Se voltar, olhar o zoom reduzido.
- Provas com Claude de verdade (conta Pessoal, nenhuma mensagem) rodam sem pedir o ok do Sidney desde
  08/11 (acordo de autonomia para testes): `painel`, `anel`, `modelo`, `time`, `osc-saida`, `repasse`,
  `juntar-time` e `contrato-claude`. Push, versão e publicação seguem pedindo o ok.
- A `pasta-demo` das provas fica dentro do repositório lousa-ia, então o git dela enxerga as branches de
  verdade: a faixa "branches já juntadas" (R3.16) aparece na prova com `lousa/claude-2` e `lousa/claude-4`.
  Nenhuma prova clica nela; não clicar à mão numa prova aberta.

## Bom saber antes de testar com contas reais

- Em 13/10/2026 as duas pastas de configuração (`~/.claude` e `~/.claude-pessoal`) estavam logadas no
  mesmo gmail pessoal. A conta da empresa só aparece depois de logar nela.
- O `claude.exe` fica em `C:\Users\sidne\.local\bin`, fora do PATH do Windows.
- A cada atualização do Claude Code, rode a prova `contrato-claude` (R4.21): tudo que o Mãozinha supõe
  sobre ele está em `src/shared/contratoClaude.ts`.

## Onde está o resto

| O quê | Onde |
|---|---|
| Diário de outubro e de novembro de 2026 | `docs/diario/2026-10.md`, `docs/diario/2026-11.md` |
| Tabelas completas de tarefas (T0 a T33), ajustes (A1 a A31), pendências de 27/10 e o C1 | `docs/diario/tarefas.md` |
| Revisão de 07/11 e os blocos 1 a 4 | `docs/revisao/2026-11-07.md` |
| Plano de cada fatia | `docs/plano/` |
| Por que cada escolha | `docs/DECISOES.md` |
