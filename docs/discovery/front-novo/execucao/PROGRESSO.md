# Progresso do front novo (Proposta C)

Memória entre os pedidos. Cada pedido ("segue a próxima fatia") começa lendo este arquivo e termina
atualizando ele (passo a passo em `roteiro-da-vez.md`).

- **Próximo pedido:** nenhum. Os 13 pedidos estão feitos; falta o aceite do Sidney (itens 162 a 182 de `docs/aceite/roteiro.md`) e soltar a versão com o ok dele.
- **Branch:** `main`, commits locais (sem push). Pedidos 2 a 12 feitos na cópia `lousa/claude-53` e juntados no main por fast-forward.

## Fatias

| Fatia | Estado | Commit | Observação |
|---|---|---|---|
| F0 Fundação | feita | 98632bb | D84–D89, `front-fotos`, `CORRESPONDENCIA.md`, fotos do antes em `antes/` |
| F1 Temas por contrato | feita | 15c6368, 179c211 | F1a tokens e contrato; F1b janela, xterm, React Flow, cor solta → token |
| F2 Cor de destaque | feita | 0eef002 | 6 cores em `temas/destaque.ts`; escolha na tela fica para a F9 |
| F3 Ícones próprios | feita | 40a96b9 | 64 ícones em `componentes/icones.ts` (Lucide ISC + 5 à mão) |
| F4 Dividir o quadro | feita | 00e4656 | `quadro.css` em 4 arquivos; `CabecalhoQuadro.tsx` |
| F5 Quadro no desenho da B | feita | 00854c6, 1c9117f, 3a27ad1 | F5a moldura, aba, cabeçalho, faixa; F5b rodapé, segurar para fechar, dormindo |
| F6 Estados do quadro | feita | 2278234, 9c6a23a | F6a ampliado e vários; F6b ao lado, busca no terminal, papel |
| F7 Ilha no topo | feita | 33ececb | 3 ilhas flutuantes; a paleta abre por `usePaleta().abrir` |
| F8 Barra vertical e gavetas | feita | 753a665, 1fbd4e3 | F8a casca, barra, Arquivos, Histórico; F8b gaveta Quadros (um commit só: `lateral.js` e `GavetaQuadros` são das duas) |
| F8c Decisões do pedido 4 | feita | 32d7cbd | gaveta fechada ao abrir + alfinete (fixa empurra a lousa), vista corrigida ao abrir, ampliado que cresce |
| F9a Configurações (estrutura) | feita | 891ee80 | janela, busca, Aparência, Atalhos, Atualização; Contas, Terminal e Agentes com o conteúdo antigo (F9b redesenha) |
| F9b Configurações (seções e popovers saindo) | feita | ceee982 | Contas em cartões com "Editar", Terminal e Agentes com controles novos; popovers antigos do topo saíram |
| F10 Minimapa, vistas e zoom | feita | 35e7aa3 | cartão "Mapa" com pílulas de vistas e "+"; zoom com porcentagem |
| F11 Leitor | feita | 48af3a8 | |
| F12 Paleta | feita | b8e2973 | grupos Comandos/Quadros/Arquivos na ordem do melhor resultado |
| F13 Lousa vazia e cenas | feita | c689833 | convite "Por onde começamos?"; fundo pontilhado ficou como estava |
| F14 Janelas de criar | feita | `cf16ff8` (F14b), `bc1fd84` (F14a) | molde comum das janelas em `contas.css`; Novo quadro em 3 passos; colegas, Nova conta, Templates; 4 cartões de template na lousa vazia |
| F15 Juntar, celular, conector, barra da seleção | feita | `861297b` (F15a), `ae2c581` (F15b) | o botão do celular abre uma janela com a chave; barra com "T" das fontes; fantasma do clone |
| F16 Avisos e atualização | feita | `4049f72` | lista única atrás do ícone da bandeja; cartões novos à direita (até 3, juntos em 5 s, nunca do quadro em foco, somem em 8 s); cartão da versão nova com "Depois" e "Reiniciar e atualizar" |
| F17 Luvinha e abertura | feita | `292abf9` | luva 3D no topo (porte do `luva3d.js`, SVG por ref), fechada quando todos dormem e no "Acordar"; tela "Abrindo a Mãozinha" (some em até 4 s, nunca pega clique) |
| F18a Cores e contornos dos blocos, o "T" com as 8 fontes | feita | `ed58099` | cores `--b-*`/`--bt-*` do protótipo no contrato de tema (claro e escuro), contorno na forma, frame, amostras, prévia e conectores; teste de contraste e ΔE2000; o "T" já tinha entrado na F15b |
| F18b Fatia 43 (posição do texto, forma antes de desenhar) | feita | `fa9ff58` (T43.1), `b6d8dc6` (T43.2) | grade 3×3 de alinhar (também no MCP); caixa das 7 formas na barra da esquerda; T43.3 (opcional) não entrou. Itens de aceite da Fatia 43 vão para o roteiro na F19 |
| CG-A Selo GRÁTIS / PAGO | feita | `e415ace` | campo `tipoPlano` no perfil (Ajustes e Nova conta); no Claude vem do `subscriptionType`; só o grátis ganha selo: aba e menu do quadro, gaveta Quadros, Novo quadro, cartão nos Ajustes (D90) |
| CG-D1 Quadro de site (main) | feita | `483078f` | `WebContentsView` sem preload, partição `persist:site-<qual>-<apelido>`, lista fechada, nega permissões e downloads, canais `site:*`, gancho `--site-de-prova` (D91). Revisão de segurança: nenhum achado importante; o médio (link para fora sem limite) e um menor (view sem janela) corrigidos antes do commit |
| CG-D2 Quadro de site (tela) | feita | ver histórico | Aba "Chat de IA" no Novo quadro com 9 IAs (ChatGPT, DeepSeek, Gemini, Claude, Copilot, Perplexity, Grok, Le Chat, Qwen) e apelido do login; login Google/Microsoft/Apple liberado só nos hosts de login; nó `site` na lousa que acompanha a vista e esconde a página sob menus e flutuantes (`data-sobre-lousa`); login diz "programa não instalado" com o comando para copiar. Revisão de segurança sem achado |
| CG-B Provedor OpenCode | feita | ver histórico | Lista `PROVEDORES` num lugar só; conta extra com as 4 XDG, padrão sem nenhuma; sem login; extras do Claude desligados; todo terminal OpenCode recebe `OPENCODE_DISABLE_CLAUDE_CODE=1` (o OpenCode lia as regras e skills de `~\.claude`); pastas XDG da conta padrão protegidas; contas padrão do Codex e do OpenCode chamam-se pelo nome da IA (não "Principal") (D92) |
| CG-C Provedor Antigravity | bloqueada | | `agy` não instalado (teste à mão de 08/12); não trava a fila |
| CG-E Provedor Gemini CLI | descartada | | teste à mão de 10/12: o login Google passa, mas o Google desligou o Gemini CLI para conta pessoal em 18/06/2026 ("migrate to Antigravity"); o isolamento por `GEMINI_CLI_HOME` funcionou (login só na pasta de teste). O Gemini grátis fica como quadro de site; CLI desinstalado e pasta de teste apagada |
| F19 Conferência final e roteiro de aceite | feita | ver histórico | `COMPARACAO.md`; roteiro 162 a 182; 7 provas consertadas (cenários, nenhuma conferência afrouxada); teste de `temLogin`/`ehClaude` |

Estados possíveis: `a fazer`, `em andamento`, `feita`, `bloqueada`.

## Decisões do Sidney durante a execução

- 08/12: o terminal segue o tema da tela por padrão; a paleta escolhida à mão em Ajustes continua valendo (F1).
- 08/12: os tokens adotam os nomes do protótipo (`--chao`, `--papel`, `--tinta`…) (F1).
- 09/12: a gaveta abre fechada; um alfinete a fixa aberta, como a lateral do VS Code (público: desenvolvedores) (F8c).
- 09/12: o app corrige sozinho a vista que deixa quadros sob o topo ou a barra (F8c).
- 09/12: o ampliado faz o quadro crescer, sem zoom na lousa: a lousa é uma mesa grande, com projetos em pontas distintas (F8c).
- 09/12: com a gaveta fixa, o zoom (+ / −) fica no canto de sempre, sem trocar de lado (ajuste do F8c).
- 09/12: a letra da caixa de texto cresce com a caixa: puxar pelo canto aumenta caixa e letra na mesma proporção (campo `escala`); puxar pela borda só alarga. Um Ctrl+Z desfaz os dois.

## Desvios da referência

(Onde o app ficou diferente da foto em `proposta-c/referencias/` e por quê. Uma linha por desvio, com a fatia.)

- F1: `--marca` claro #0E8F9B → #0D838E (branco sobre ele 3,87 → 4,51); `--marca-hover` claro #0B737D.
- F1: `--tinta-3` claro #7A7D88 → #666972 e escuro #85827B → #9C9A94 (passam 4,5:1); no escuro fica quase igual a `--tinta-2`.
- F1: `--marca` como texto só passa 4,5:1 sobre `--papel`; bordas translúcidas e `--ponto` ficam fora dos pares de contraste.
- F1: paleta ANSI do terminal claro é nossa (cada cor ≥ 4,28:1, `brightBlack` 5,0:1); o protótipo não dá valores.
- F1: ficaram fixas (decidir na F18a/F15): `--bloco-*` pastéis em `blocos.css`, cores dos conectores (`arestasConectores.ts`), `Minimapa.tsx`, `corNoMapa.ts`, fallback em `QuadroNode.tsx`, fundo de modal (`contas.css`, `paleta.css`).
- F3: claude, codex, pasta-aberta, frente e trás desenhados à mão no traço Lucide; a engrenagem do topo virou o ícone "ajustes" (sliders), como no protótipo; tamanhos de 14 e 10 px dos lugares antigos mantidos.
- F5: o chip do modelo mostra a versão ("Opus 5.5"); a foto mostra só "Opus". 5 níveis de esforço em 4 barrinhas (xhigh e max acendem as 4).
- F5: a cor da conta saiu do quadro (fica nos menus); quem paga é dito pela letra e pelo nome da aba.
- F5: o brilho girando de quem trabalha continua (D36); a foto não tem.
- F5: o "+" (abrir ao lado) fica no cabeçalho; na foto ele aparece fora do cartão ao passar o mouse.
- F5: terminal comum ganha faixa só quando um agente dentro dele avisa estado (a prova `fatia8` exige); terminado e não visto tem contorno verde (`--ok`), antes âmbar.
- F5: bolinha da aba cheia = conta pessoal, vazada = trabalho, adivinhado pelo NOME do perfil (empresa, trabalho, cliente...). É chute: falta o perfil guardar quem paga (decisão do Sidney).
- F6a: ~~o ampliado é por zoom da vista~~ (F8c: agora o quadro cresce, como no protótipo); os quadradinhos de redimensionar aparecem; botão ★ a mais na barra de envio; com uma gaveta aberta o ampliado começa depois dela (x = 388); a aba da conta encosta na ilha do topo.
- F6b: a busca começa no achado mais novo; contorno do achado de 1,5 px; o contorno usa `registerDecoration` (API experimental do xterm).
- F7: a versão fica num texto escondido (o smoke a procura); sem o ícone de avisos (fica para a F16); os contadores da ilha somem quando zerados; sem dado de uso a ilha mostra só as letras das contas.
- F8a: sem o botão >_; ~~a gaveta Arquivos abre por padrão~~ (F8c: abre fechada); sem o selo "novo"; bolinha de escrita com anel na cor da conta; raiz do repositório visível; histórico sem Hoje/Ontem e sem Retomar; botão de texto "Recolher" (fecha as pastas) a mais; barra com 2 traços.
- F8b: o destaque de foco só aparece depois de um pedido de foco; o repositório compartilhado é só leitura, sem campo; "1 ramo" fixo; erro com bolinha `--perigo`.
- F7/F8: a lousa agora vai de y=0 e x=0 com o topo e a gaveta por cima: quem tinha a vista salva perto da origem vê os quadros sob as ilhas e a gaveta e precisa arrastar a lousa uma vez. As provas começam com a vista em (380, 74) (`estados.mjs`). F8c: a vista se corrige ao abrir o app (só quadros visíveis que começam sob o topo ou a barra; quadro bem fora fica onde está).
- F8c: a gaveta fixa empurra a lousa (margem 356 px na `.area-lousa`); a barra vertical vira `position: fixed` nesse caso. O alfinete inclina 30° quando ligado (não há foto do alfinete).
- F8c: no ampliado o "+" de abrir ao lado some; a aba da conta continua encostando na ilha do topo.
- F9a: uma seção por vez (a foto mostra tudo numa rolagem; a busca leva à seção); atalhos da foto que o app não tem ficaram fora (Ctrl+T, Shift+1, Ctrl+J, Ctrl+Enter); Atualização sem "Procurar agora" nem "Ver o que muda" (não há canal); Aparência sem Movimento e "Luvinha gira" (não existem); Contas, Terminal e Agentes com o conteúdo antigo até a F9b; a paleta não tem item de Configurações.
- F11: o cabeçalho mostra o caminho embaixo do nome (a foto só o nome; a prova `fatia8` lê); "Abrir fora" e "Mostrar na pasta" viraram ícones; "Ver código / formatado" segue em texto.
- F12: os grupos vêm na ordem do melhor resultado (o Enter continua indo nele), não fixos em Comandos → Quadros → Arquivos como na foto; atalhos em `<kbd>` só no rodapé (nenhum item tem atalho); rodapé com as teclas a mais; véu `color-mix(--chao 55%)` em vez de token próprio.
- F9b: Contas sem "Quadros abertos", sem "Repositórios compartilhados" e sem "Uso na barra de cima" no fim da seção (o uso foi para Agentes e times); "Registros" ficou em Contas; e-mail e plano no lugar do uso na linha de baixo do nome; os detalhes antigos (entrar, Git e GitHub, remover) abrem pelo "Editar". Terminal sem "Copiar ao selecionar" e "Colagem longa" (não há opção no app); cores em dois cartões com prévia. Agentes: o anel continua Sempre / A partir de / Nunca (a foto é um liga-desliga), sem "Compacta com" e sem "Pedido de colegas" (vai para a F15); "Juntar o time" ganhou um liga-desliga.
- F10: o "+" do mapa guarda a vista atual; as pílulas são as vistas salvas (a foto mostra Time e Plano, que são cenas do protótipo). O mapa fica translúcido parado e firme com o mouse, como antes (A34).
- F14: colegas sem Quantos/Conta/Modelo/Esforço (o pedido só traz papel e tarefa) e sem "Sempre perguntar" (opção não existe): lista papel × tarefa; Enter recusa (foco em "Agora não"). Templates com as categorias que existem (Planejar, Fluxos e mapas, Retros, Painéis) e a busca ao lado das pílulas. Nova conta mostra a pasta como `~\.claude-<nome>` (a tela não sabe a pasta do usuário). Novo quadro: um só "Abrir quadro" (o tipo vem do passo 3), "Em um ramo" é um cartão de marcar que soma com Agente/Terminal, o Kanban é um cartão largo; a janela abre no centro, não no ponto do clique.
- F15: Juntar diz "N arquivos mudaram · N commits" (o conflito só aparece ao juntar) e o rodapé diz a verdade sobre a cópia (sai quando fecha o quadro); o diff segue um arquivo por vez. Celular sem QR nem link (é o Remote Control do Claude): ícone, texto e a chave. Menu do conector com a 4ª ponta "Início"; "…" da barra guarda trazer para frente/mandar para trás; "Abrir agente" fica apagado em vez de sumir.
- F13: no lugar dos 4 cartões de modelo da foto, um botão "Templates" que abre a janela que já existe (os cartões cabem na F14); ícone da mão no traço dos ícones, não a luvinha 3D (F17). O convite volta a ter "Novo quadro" (inverte parte da A35: ver D94).
- F5: o cabeçalho e a faixa comem ~60 px: o mesmo quadro mostra menos linhas (380 px: 18 → 16; 300 px: 13 → 9). As provas passaram a usar quadros mais altos (`estados.mjs`).
- F16: sem o "1. Sim" (o aviso não traz as opções do agente; mandar "1" seria chute) nem o "Abrir o arquivo" (o aviso não traz caminho); o cartão da versão não diz "Baixada em segundo plano" (é falso: o instalador chega pela pasta de atualização, D69) e não tem o "Novo: ..." (o app não tem notas da versão); avisos com mais de 30 s não viram cartão (o que já estava antes de abrir o app); o aviso de limite começa nos 70%. Num time, só o líder avisa o "terminou", e só quando o time inteiro parou (como a fila de prontos).
- F17: a luva fechada é uma camada só (parada é igual às 4 do protótipo); a abertura fica no mínimo 600 ms (para a frase ser lida) e não tem a barra de progresso (a `carregando.png` não mostra); o "Acordar" avisa a luva do topo para abrir na hora. Depois do teste do Sidney: com a lousa sem quadro a luva também gira (antes ficava parada, e no dev dele não havia quadro), e o relógio começa no fim do descanso, para a primeira volta sair já na abertura.
- F18a: o `giz` (sem par no protótipo) virou areia (`#D2C7A6` claro, `#574E48` escuro) para ficar a ΔE ≥ 10 das outras; o giz antigo ficava a 4,6 do cinza. Título do frame em `--tinta-2` (como o protótipo), não na cor do frame. Conectores: hex do contorno do tema claro nos dois temas (o id da seta não aceita `var()`).
- F18b: grade de alinhar dentro do grupo do texto (depois do tamanho); editando, o texto só respeita o alinhamento horizontal (textarea); título do frame: "meio" fica em cima da borda e "baixo" abaixo da caixa. A última forma fica só na memória da tela (volta ao retângulo ao reabrir); a prévia do arrasto continua retangular; um bloco desenhado em cima de um terminal fica atrás dele (é a T43.3, que não entrou).

- CG-A: só o grátis ganha etiqueta (pago e não informado não mostram nada); o informado vence o detectado do Claude; na gaveta o selo fica ao lado do nome do quadro. Não há referência do selo no protótipo: tom cinza-esverdeado (`#E3EAE5`/`#38483E` claro, `#2F3A33`/`#B7CABD` escuro, ≥ 4,5:1).
- CG-D1: quadro de site é uma lista própria (`sites`), não um `Quadro`, e a conta dele é um apelido (sem perfil). Na revisão ficaram como estão: subdomínios inteiros de `openai.com`, `chatgpt.com` e `deepseek.com` (lista explícita de hosts só depois de testar o login de verdade); iframes de terceiros carregam (sem preload, na sandbox). Login com Google, Apple ou Microsoft no ChatGPT e no DeepSeek abre fora e não conclui (só e-mail e senha); botões "copiar" dos sites podem falhar (permissão negada). Downloads cancelados.

- CG-D2: a página do site é nativa e fica por cima de todo o HTML; por isso ela some (e o corpo mostra um aviso) com menu aberto, quadro encostando num flutuante ou fora da área, e zoom abaixo de 50%. Outro quadro ou bloco arrastado por cima de um site fica por baixo da página; dica (`role=tooltip`) não esconde. A prova não clica na página (o clique da prova vai ao HTML): a página de teste clica no próprio link. A foto não mostra a página nativa. O site conta para a lousa não estar vazia (senão o convite ficava por baixo). Templates podem nascer em cima de um site. Login federado de empresa (ADFS) e "Entrar com X" no Grok ficam barrados pela lista fechada. O login Google dentro do quadro não foi testado de verdade.

- CG-B: o `provedor-novo` suja o ambiente do processo do `rodar.mjs` antes do build (o build herda o HOME falso; não toca o HOME real) e usa a pasta fixa `~\.opencode-prova-oc` (duas cópias rodando a prova juntas podem tropeçar; pasta vazia, apagada no fim). Mandar ao agente no OpenCode usa a mesma digitação do Codex, provada só com o falso. A conta padrão do OpenCode aparece sozinha quando o `opencode` está no PATH.

## Bloqueios

- Provas que já falham no código anterior (não são do front): `escrevendo` e `kanban`
  (precisam do Claude de verdade fora da pergunta de confiança), `aparencia` (letra 11px em vez de 14px: a
  nitidez por zoom, A14). A `hibernar` passa: ela pede `sem-claude sono-rapido` (a nota antiga dizia que falhava
  porque rodava sem as opções).
- Pedido 6: `aparencia`, `kanban` e `painel` seguem falhando pelos mesmos motivos de antes; `atualizar` passou de 10 minutos uma vez e passou ao repetir; `fatia8` deu erro no "copiar e colar" uma vez (o ponto da linha colada não achado) e passou ao repetir.
- Pedido 7: `livre` e `pedir-colegas` pedem a opção `sem-claude` (sem ela falham em `semClaude`). Esc na Nova conta fecha também as Configurações (já era assim; o `JanelaConfig` pega o Esc antes).
- `painel` precisa do Claude de verdade e para na pergunta de confiança (mesmo caso da `escrevendo` e `kanban`).
- `blocos` e `barra` falham desde F7/F8: criam os blocos no centro da vista, que agora cai atrás do terminal, e o clique não os seleciona. Basta descer os blocos no cenário; ficou para a próxima rodada de provas.
- `bloco-agente` (`sem-claude`) falha já no código antes do pedido 9 (rodado numa cópia do `6acf31c`): o título do frame do teste-ouro fica atrás do terminal e o clique pega o terminal; os passos 2 e 3 caem em cascata. Falta mover os blocos do cenário para a parte livre (como no `mexer-blocos` e no `alinhar-texto`).
- Pedido 10: a `lateral` falhava de vez em quando também no código antigo (1 em 4 no `f1fea1e`): o ResizeObserver não roda na janela escondida da prova e a vista não compensava ao fixar a gaveta. Corrigido (`584b225`, MutationObserver na marca `data-gaveta-fixa`): 6 de 6 depois.
- Primeira abertura com tema escuro salvo só na tela (sem `aparencia.json`): a janela pisca clara uma vez.
- F19: o código de saída das provas não vale mais (o app sai com 127 depois de gravar o resultado, em todas); julgue pelo JSON depois de "--- resultado". A `blocos-300` oscila na seleção com Ctrl (1 ou 20 selecionados, o Ctrl às vezes não chega à lousa) e nas metas de tempo `eco` e `idaVolta` com a máquina ocupada; a grade agora cabe na tela (93 a 107 visíveis, antes 15). A `aparencia` segue falhando pela A14. Arraste sintético de 6 movimentos sem pausa não move mais o quadro: arraste nas provas com um movimento a cada 30 ms.
- F19, achado na conferência: num `git bisect run` as variáveis `GIT_*` chegam às provas, e o `git init`/`git config` do estado `git` escreveram na config do repositório de verdade (`bare = true`, identidade "prova"). Restaurado no mesmo dia (cópia da config estragada no scratchpad da sessão). Nunca rode prova sob `git bisect run`; para achar commit, extraia a versão com `git archive` numa pasta solta.

(Comando, saída e o que foi tentado. O mesmo erro duas vezes na mesma fatia vira bloqueio.)

## Histórico dos pedidos

| Pedido | Data | Fatias | Resultado |
|---|---|---|---|
| 1 | 08/12/2026 | F0 | feita; fotos do antes em `antes/`; 5 dúvidas no fim de `CORRESPONDENCIA.md` para a F1 |
| 2 | 08/12/2026 | F4, F3, F1a, F1b | feitas; fotos claro e escuro conferidas com `inicio.png` e `tema-escuro.png` (paleta; o layout é das próximas fatias) |
| 3 | 08–09/12/2026 | F2, F5a, F5b | feitas; fotos conferidas com `inicio.png`, `cor-roxo.png`, `dormindo.png`; provas `modelo`, `time`, `conectores` ajustadas à altura nova do quadro |
| 13 | 10/12/2026 | F19 | feita; `npm run check` (2072 testes) e `npm run smoke` verdes; 62 provas rodadas (todas as sem Claude, mais `contrato-claude` e `esforco-ao-vivo`): 54 verdes de primeira; `vistas`, `frames`, `repasse`, `barra`, `blocos nota` e `bloco-agente` consertadas no cenário (quadro mais alto do F5, vista nova do F7/F8 e arraste sintético) e verdes; `blocos-300` instável (ver Bloqueios); `aparencia` falha pela A14. Revisão de segurança do main sem achado importante ou médio (2 menores: lista de sites por domínio, link http abre fora). Auditoria de testes: lacunas na ligação com o Electron (`sites/view.ts`, `useViewDoSite.ts`), viraram item aberto do ESTADO; `temLogin` ganhou teste. CG-E (Gemini CLI) descartada |
| 12 | 10/12/2026 | CG-B | feita; fotos conferidas (Nova conta com OpenCode, Novo quadro com a conta OpenCode); provas verdes: `provedor-novo` (nova, com OpenCode falso e ambiente sujo), `git-conta`, `fantasmas`, `cabecalho`, `front-fotos` (claro e escuro), `templates`, `quadro-site`, `lateral`; revisão de segurança sem achado importante: os 3 menores viraram a proteção das pastas XDG (feita) e 2 notas da prova (ver Bloqueios); o Opus achou no `opencode.exe` que ele lê `~\.claude` e ligou o `OPENCODE_DISABLE_CLAUDE_CODE` |
| 11 | 10/12/2026 | CG-D2a, CG-D2b, CG-D2c | feitas; CG-D2c depois do teste à mão do Sidney com 6 sites: o main lia o `estado.json` inteiro a cada `site:mostrar` (a cada quadro do pan, por site) e travava, e a página nativa chegava atrasada e "vazava" do quadro; agora o disco só é lido ao criar ou acordar, e a página some durante o movimento e volta 150 ms depois de parar (prova: um pan = um esconder + um mostrar). Le Chat recusa o navegador embutido (403 do anti-robô da Mistral), DeepSeek e Grok pedem conta, Qwen é lento por raciocinar; fotos conferidas (Novo quadro na aba Chat, claro e escuro; quadro de site na lousa); provas verdes: `quadro-site` (nova), `cabecalho`, `lateral`, `templates`, `front-fotos` (claro e escuro), `lousa-vazia`, `minimapa`, `paleta`; revisão de segurança sem achado; o Codex foi instalado no PC (0.175.0) |
| 10 | 10/12/2026 | CG-A, CG-D1 | feitas; fotos do selo conferidas (aba e menu do quadro, gaveta, Novo quadro, Ajustes) com uma prova temporária que marca as contas como grátis; provas verdes: `cabecalho`, `lateral` (6/6 com a correção da gaveta), `templates`, `front-fotos` (claro e escuro); revisão de segurança da CG-D1 sem achado importante; o quadro de site ainda não aparece na tela (CG-D2) |
| 9 | 10/12/2026 | F18a, F18b1, F18b2 | feitas; fotos conferidas (`alinhar-texto`, `escolher-forma`, cores em `bloco-agente`); provas verdes: `alinhar-texto` e `escolher-forma` (novas), `ferramentas`, `mexer-blocos`, `conectores`, `menu-conector`, `selecao`, `agente-escreve sem-claude`; `blocos nota` e `bloco-agente` falham como antes (ver Bloqueios); antes, correção da luva (`6acf31c`): gira com a lousa vazia e já na abertura |
| 8 | 10/12/2026 | F16, F17 | feitas; fotos conferidas com `avisos.png`, `atualizacao.png`, `marca.png` (luva do topo ampliada) e `dormindo.png`; provas verdes: `front-fotos`, `atualizar` (ganhou o passo 2, o cartão aberto), `prontos` (`ligados sem-claude`), `hibernar` (`sem-claude sono-rapido`), `desempenho` (eco 30 ms de mediana, nenhuma travada), `lousa-vazia`, `selecao`, `mexer-blocos`, `livre`; `avisos.ts` virou `listaDeAvisos.ts` (no Windows colidia com `Avisos.tsx`) |
| 7 | 10/12/2026 | F14a, F14b, F15a, F15b | feitas; fotos conferidas com `novo.png`, `colegas.png`, `cena-vazia.png`, `conector.png`, `cena-plano.png`; 14 provas verdes (`livre`, `pasta-ampla`, `pedir-colegas`, `templates`, `juntar`, `juntar-time`, `copias`, `lousa-vazia`, `conectores`, `menu-conector`, `selecao`, `mexer-blocos`, `ferramentas`, `time`) mais `front-fotos`; provas ajustadas aos textos novos; `mexer-blocos` ganhou o passo 7 (letra pelos cantos da esquerda) |
| 6 | 09/12/2026 | F9b, F10, F13 | feitas; fotos conferidas com `ajustes-contas.png`, `ajustes-terminal.png`, `ajustes-agentes.png`, `cena-vazia.png` e `inicio.png` (mapa e zoom); a `front-fotos` ganhou 3 fotos das seções; provas ajustadas: `aparencia`, `anel`, `fatia8`, `git-conta`, `compartilhado`, `minimapa`, `lousa-vazia` (refeita para o convite novo) |
| 5 | 09/12/2026 | F8c, F9a, F11, F12 | feitas; decisões do Sidney sobre o pedido 4 (F8c); provas ajustadas à janela de Configurações (`uso`, `anel`, `aparencia`, `compartilhado`, `git-conta`, `fatia8`, `front-fotos`), à gaveta fechada (`lateral`, `historico`) e ao ampliado que cresce (`selecao`, `fatia8`); `lateral` ganhou o passo do alfinete |
| 4 | 09/12/2026 | F6a, F6b, F7, F8a, F8b | feitas; fotos conferidas com `ampliado.png`, `varios.png`, `inicio.png`, `gaveta-*.png`; 18 provas verdes (a `selecao` voltou a passar com a vista nova); `ampliar`, `historico`, `envio`, `ferramentas`, `fatia8`, `atualizar` ajustadas ao topo e à gaveta flutuantes, sem afrouxar |
