# Roteiro de aceite da primeira versão (Claude e Claude, lousa livre)

Quem executa: Sidney. Marque cada item e anote o que falhou. O que falhar vira tarefa no `docs/ESTADO.md`.
Item 8 (Claude e ChatGPT) fica para depois: depende de T1.4b e T1.8.

- [ ] 1. Instalar `release/Lousa.ia Setup 0.0.1.exe` e abrir pelo Menu Iniciar. (Windows pode avisar "editor desconhecido": não há assinatura.)
- [ ] 2. A barra de cima mostra um ícone por conta (bolinha verde = logada). Clique no ícone: aparece o cartão com o e-mail. Renomear "Principal" para "Empresa" (duplo clique no nome).
- [ ] 3. "Entrar"/"Trocar login": a janela não mostra terminal; anima "Abrindo o navegador" → "Autorize no navegador" → ✓ com o e-mail e fecha sozinha. Para outro e-mail: "Copiar link", janela anônima e, se pedir, colar o código.
- [ ] 4. "+ Novo quadro" (ou arrastar o cartão "Pessoal" para a lousa) → "Outra pasta…" → uma pasta em `C:\Users\sidne\pessoal\` → "Abrir agente": o cabeçalho mostra 📁 a pasta e o selo da conta.
- [ ] 5. Duplo clique no vazio → marcar "Empresa" → pasta da empresa → Enter.
- [ ] 6. Duas contas, pastas diferentes: `/status` mostra a conta certa em cada quadro; o cabeçalho mostra conta e pasta.
- [ ] 7. Duas contas, mesma pasta: "+ Novo quadro", outra conta, mesma pasta; o segundo vira "<pasta> 2"; `/status` confere.
- [ ] 8. (adiado) Claude e ChatGPT.
- [ ] 9. Num terminal da conta pessoal: `$env:GITHUB_TOKEN`, `$env:HOME` vazios e `$env:CLAUDE_CONFIG_DIR` = pasta pessoal. Na empresa: tudo vazio. (A Lousa já prova isso em teste automático; aqui é conferir com os olhos.)
- [ ] 10. Arrastar a lousa pelo vazio (ou com o botão do meio, até por cima dos quadros), arrastar quadros pelo cabeçalho, redimensionar, mexer no zoom, fechar e abrir: tudo no lugar, cada quadro na sua conta.
- [ ] 11. "Outra pasta…" com uma pasta que já está na lista: não duplica, só marca a existente.
- [ ] 12. Na janela "Novo quadro", "×" numa pasta → "Tirar": fecha os quadros daquela pasta, arquivos intactos.
- [ ] 13. Abrir a Lousa pela primeira vez depois da atualização: os quadros antigos aparecem no mesmo lugar, sem moldura.
- [ ] 14. Num agente com conversa: selo da conta → outra conta → "Trocar": o Claude reinicia na mesma pasta e continua a mesma conversa (pergunte algo que só a conversa sabe).
- [ ] 15. Fechar e abrir a Lousa: cada agente retoma a sua conversa.
- [ ] 16. Uma resposta do Claude com tabela e emoji (❌ 🟡 ✅): nenhuma palavra quebrada ou misturada.
- [ ] 17. Engrenagem (canto de cima, à esquerda): painel com todas as contas. "+ Nova conta" → Claude → "Teste" cria o ícone e o cartão "Teste" (sem login); "Entrar" nele abre o login. (Para apagar depois: a pasta `C:\Users\sidne\.claude-teste`.)
- [ ] 18. Arrastar o ícone de uma conta (no alto) para a lousa abre a janela "Novo quadro" com essa conta.
- [ ] 19. Lateral "Pastas": cada pasta em uso aparece com bolinhas das contas dos quadros dela; clicar abre e fecha em cascata; `.git` não aparece.
- [ ] 20. Peça a um agente para criar um `.md` numa pasta aberta na árvore: ele aparece sozinho. Abra esse `.md` no leitor, feche a pasta na árvore e peça para mudar o arquivo: o leitor recarrega com "atualizado agora". (Não existe mais "Alterados agora" nem marca amarela, D17.)
- [ ] 20b. Com a pasta `C:\Users\sidne` na lateral e um agente trabalhando por alguns minutos, digitar em outro terminal responde na hora, e nenhum erro "A JavaScript error occurred in the main process" aparece.
- [ ] 21. Clicar num `.md` abre o leitor ao lado, formatado ("Ver código" mostra o texto puro); clicar num `.ts`/`.json` mostra o código com número de linha; a borda direita do leitor muda a largura.
- [ ] 22. Clicar num `.pdf`/`.docx`/`.xlsx` abre no programa do Windows; um `.exe` ou `.bat` nunca abre (só "Mostrar na pasta").
- [ ] 23. Num agente, peça algo que precise de permissão (ex.: "crie um arquivo teste.md"). Quando o Claude perguntar, o quadro fica com borda âmbar, o selo diz "pedindo permissão" e aparece "● 1 esperando você" no alto. Com a Lousa minimizada, aparece uma notificação do Windows e a barra de tarefas pisca; clicar na notificação traz a Lousa e mostra o quadro.
- [ ] 24. Quando o Claude termina, o selo diz "terminou" (e o quadro brilha até você clicar nele). Com dois agentes esperando, cada clique em "● 2 esperando você" mostra um deles.
- [ ] 25. No terminal: selecione um texto e aperte Ctrl+C (copia; sem seleção, o Ctrl+C continua interrompendo). Ctrl+V cola. Botão direito: com seleção copia, sem seleção cola.
- [ ] 26. Um link `https://...` que o Claude escrever abre no navegador; um caminho de arquivo da pasta (ex.: `docs/ESTADO.md`) abre no leitor ao lado.
- [ ] 27. O ⤢ de um quadro amplia o quadro na tela; de novo volta (duplo clique no cabeçalho não amplia mais, A2). Ctrl+roda do mouse dentro do terminal aumenta e diminui a letra, e o tamanho fica guardado.
- [ ] 28. Rolar para cima num agente com uma conversa longa mostra bem mais que antes (até 10 mil linhas).
- [ ] 29. Num quadro de terminal, digite `exit`: aparece "Terminal encerrado · Reabrir"; "Reabrir" volta com um terminal novo (num agente, o Claude retoma a conversa).
- [ ] 30. Feche a Lousa maximizada e abra de novo: volta maximizada. Engrenagem → "Abrir pasta de registros" abre a pasta com o arquivo do dia.

## Fatia 10 — cópia separada (git worktree)

- [ ] 31. Com um agente já aberto numa pasta que é repositório git (ex.: `lousa-ia`), "+ Novo quadro" na mesma pasta: a caixa "Cópia separada (branch própria)" já vem marcada, com a frase "Já tem um quadro nesta pasta". "Abrir agente": o quadro novo mostra 📁 `lousa-ia ⑂ claude-N`; passando o mouse no nome aparece a pasta `...\lousa-ia.copias\claude-N` e a branch `lousa/claude-N`. No agente, `git branch --show-current` confirma.
- [ ] 32. Peça ao agente da cópia para mudar um arquivo: o agente da pasta original não vê a mudança (`git status` limpo lá). Feche o quadro da cópia sem commit: aparece "Cópia mantida em …: tem alterações…" e a pasta continua na lista e no disco.
- [ ] 33. Abra um quadro nessa cópia de novo (ela aparece na lista de pastas), peça um commit e feche: aparece "Cópia apagada; os commits ficaram na branch lousa/claude-N". Na pasta original, `git log lousa/claude-N` mostra o commit e `git merge lousa/claude-N` junta o trabalho.
- [ ] 34. Abra uma cópia e feche sem mexer em nada: "Cópia separada apagada: todo o trabalho dela já estava na pasta original." A pasta `...\lousa-ia.copias\claude-N` sumiu e `git branch` não lista a branch.

## Fatia 11 — juntar a cópia

- [ ] 35. Numa cópia separada, peça ao agente para mudar algo e fazer commit. "Juntar" no cabeçalho do quadro: a janela diz quantos commits e arquivos (+/−) e "para juntar em main" (ou a branch em que a pasta original estiver). "Juntar em main" → ✓; o arquivo aparece na pasta original. "Fechar o quadro e apagar a cópia" → a cópia e a branch somem.
- [ ] 36. Conflito: mude a mesma linha do mesmo arquivo na cópia e na original (com commit nos dois). "Juntar" mostra "Conflito: os dois lados mudaram …" e a pasta original fica igual (`git status` limpo). Com alteração sem commit na cópia, a janela avisa e não junta.

## Fatia 12 — achar rápido

- [ ] 37. Ctrl+K (até com o cursor dentro de um terminal): abre a caixa "Quadro, pasta ou arquivo…". Digite parte do nome de uma pasta: aparecem os quadros dela e "Novo quadro em <pasta>". Enter num quadro leva a lousa até ele; Enter em "Novo quadro em…" abre a janelinha com a pasta já marcada (e não cria nada sozinho).
- [ ] 38. Ctrl+K e digite parte do nome de um arquivo (ex.: `estado`): aparece `ESTADO.md` com a pasta embaixo; Enter abre no leitor. Nada de dentro de `node_modules` aparece.
- [ ] 39. Num terminal com bastante texto, Ctrl+F: digite uma palavra; aparece "N de M" e a palavra fica selecionada; Enter vai para a próxima, Shift+Enter volta, Esc fecha e o cursor volta ao terminal.

## Fatia 13 — a mesma mensagem para vários quadros

- [ ] 40. Com dois ou três agentes abertos, segure Ctrl e clique no cabeçalho de dois deles (ou Shift+arrastar no vazio em volta): aparece no pé da lousa "Para 2 quadros". Escreva "diga oi" e Enter: os dois agentes recebem e respondem; o terceiro não. Shift+Enter quebra a linha sem enviar.

## Fatia 14 — acabamento

- [ ] 41. O instalador se chama `Lousa.ia Setup 0.1.0.exe` e já mostra o ícone novo (lousa escura com quadros azul, verde e âmbar). Depois de instalar, o atalho do Menu Iniciar e a barra de tarefas mostram o mesmo ícone, e o canto de cima da Lousa diz `v0.1.0`.

## Fatia 15 — letra e cores com cara de VSCode

Vale no instalador 0.2.0 (T21.3) ou antes, com `npm run dev`.

- [ ] 42. Com dois terminais abertos, clique na engrenagem e em "Aparência do terminal". Troque as cores de Lousa para Abyss: os dois terminais mudam na hora, sem reabrir, e ficam com o fundo azul-marinho do Abyss do VSCode. Troque a fonte para Consolas e aumente o tamanho e a entrelinha: muda na hora também. Feche e abra a Lousa: volta como você deixou. "Voltar ao padrão" põe Cascadia Code 14, entrelinha 1,2 e cores Lousa. Um quadro onde você usou Ctrl+roda mantém a letra dele.
- [ ] 43. Abra 6 quadros de terminal (ou agentes) e digite rápido em um deles enquanto outro solta bastante texto (ex.: `dir C:\Windows\System32`): as letras aparecem sem atraso, nítidas, e nenhum quadro fica em branco.

## Fatia 16 — colar print no agente

- [ ] 44. Tire um print com Win+Shift+S. Clique dentro de um agente e aperte Ctrl+V: aparece `[Image #1]` na caixa do Claude. Tire outro print e clique no 📎 do cabeçalho do agente: aparece `[Image #2]`. Copie um texto qualquer e clique no 📎 de novo: aparece "Copie um print primeiro (Win+Shift+S)" por 3 segundos. Ctrl+V com texto copiado continua colando o texto.
- [ ] 45. Arraste um `.png` do Explorador do Windows para dentro de um agente: a borda fica tracejada enquanto você arrasta; ao soltar, o caminho aparece e vira `[Image #N]` (leva uns 3 segundos). Arraste outro tipo de arquivo (ex.: um `.md`): o caminho entra entre aspas, sem Enter. Solte um arquivo fora dos quadros: a Lousa continua na tela.

## Fatia 18 — anel de contexto

- [ ] 46. Numa conversa longa com um agente, passando de 50% do contexto, aparece um anel com o número no cabeçalho. Passe o mouse: o balão diz "NN% do contexto usado (X mil de Y mil)". A partir de 70% fica âmbar, e de 90% vermelho. Com o agente trabalhando, o anel fica cinza e o clique não faz nada. Com ele parado, clique: "Compactar a conversa agora?" → "Compactar" faz o Claude resumir a conversa, e o número cai. Na engrenagem, em "Contexto da conversa", troque para "Sempre" e marque "Mostrar o que sobra": todos os anéis mudam na hora.

## Fatia 19 — modelo e esforço no quadro

- [ ] 47. Num agente parado (pode ser um recém-aberto, sem ter mandado nada), clique no rótulo do modelo no cabeçalho (ex.: "Opus 5.5 ▾") e escolha Sonnet: o agente fecha e volta sozinho em poucos segundos, na mesma conversa, e o rótulo passa a dizer Sonnet (D49: o `/model` do Claude mudaria o padrão da conta inteira; agora o VSCode e os outros quadros dessa conta continuam com o modelo deles). Clique no esforço ("alto ▾") e escolha "médio": o rótulo muda. Com o agente trabalhando, troque de novo: o balão diz "Vale quando o agente parar" e a troca acontece sozinha quando ele termina. Escolha "máximo" num modelo que não aceita: depois de uns segundos aparece "⚠" e o balão "Este modelo não aceita esse nível". Feche e abra a Lousa: o quadro volta com Sonnet/médio. Fable também aparece na lista.

## Fatia 20 — uso de cada conta

- [ ] 48. Ao abrir a Lousa, clique no ícone de uma conta Claude: o balão diz "Uso: sem dado ainda". Mande uma mensagem a um agente dessa conta e espere a resposta: sob o ícone aparecem duas barrinhas (sessão de 5 h e semana) e o balão diz "Sessão NN% · zera em XhYY", "Semana NN% · zera <dia> HH:MM" e "visto agora". Os números batem com o "Account & Usage" do VSCode na mesma conta. Passando de 70% a barra fica âmbar, e de 90% vermelha. Sem resposta de agente por mais de 1 h, as barras e o texto ficam cinza. A outra conta não muda.

## Fatia 21 — cara nova (Ardósia e giz)

- [ ] 49. Abra a Lousa instalada (0.2.0): fundo azul-ardósia, texto cor de giz, botões principais em giz (não mais azul). Ponha 4 agentes para trabalhar ao mesmo tempo: a borda de cada um ganha um brilho azulado que gira devagar, a faixa de cima continua na cor da conta, e a pílula no meio da barra de cima diz "● 4 trabalhando". Digitar em outro quadro continua sem atraso. Quando um agente pede algo, o quadro fica com a borda âmbar parada e um halo, e a pílula fica âmbar ("● 1 esperando você · 3 trabalhando"); clicar nela leva ao quadro. Os menus e a barra de cima ficam levemente transparentes por cima da lousa; os quadros não. Com "reduzir movimento" ligado no Windows, o brilho para.

## Fatias 22 e 23 — ver e juntar a cópia

- [ ] 60. Numa cópia separada com um commit, clique em "Juntar" e depois no nome de um arquivo da lista: aparece o que mudou (verde entrou, vermelho saiu). "← Arquivos" volta para a lista. Com um arquivo novo qualquer, fora do git, na pasta original (ex.: `rascunho.txt`), o Juntar funciona e o rascunho continua lá.
- [ ] 61. Com um **agente** numa cópia, provoque um conflito (a mesma linha mudada e com commit na cópia e na original). Juntar → aparece "Conflito…" e o botão "Pedir ao agente para resolver". Clique: a janela fecha e o pedido aparece digitado e enviado no agente. Quando o agente terminar, "Juntar" de novo entra sem conflito. Num quadro de terminal comum o botão não aparece.

## Fatia 24 — pequenos ajustes

- [ ] 62. Clique em "+ Novo quadro" duas vezes seguidas sem mexer na lousa: o segundo quadro nasce ao lado do primeiro, não por cima. No Ctrl+F de um terminal, a busca começa no achado mais de baixo; Enter sobe para o anterior e Shift+Enter desce.

## Fatia 25 — mensagens prontas

- [ ] 63. Clique dentro de um agente, aperte Ctrl+K e digite "commit": aparece "Mandar: Faça commit do que está pronto…". Enter: a frase chega a esse agente, e só a ele, e no alto da lousa aparece "Enviado para 1 quadro". Selecione dois agentes com Ctrl+clique e clique no ★ da barra: aparecem as três frases padrão. Escreva uma frase sua, clique em "★ Guardar a mensagem escrita", feche e abra a Lousa: a frase continua no ★ e no Ctrl+K. O × ao lado da frase apaga.

## Fatia 26 — nota na lousa

- [ ] 64. Clique em "+ Nota" (ao lado de "+ Novo quadro"): aparece uma nota cor de papel, fora de cima dos quadros, já pronta para escrever. Escreva `# Plano` e `- [ ] testar` e clique em "Pronto": aparece o título e a caixinha ☐. Feche e abra a Lousa: a nota volta igual, no mesmo lugar e tamanho. Clique dentro de um agente e depois em "➤ Mandar" na nota: o texto chega ao agente. "×" numa nota com texto pergunta antes de apagar. Ctrl+K "nota" também cria uma.

## Fatia 27 — vistas salvas

- [ ] 65. Arrume a lousa do seu jeito, aperte Ctrl+K e digite "revisão": escolha "Guardar vista atual como "revisão"". Mexa em quadros e na câmera à vontade. Ctrl+K "revisão" → "Vista: revisão": tudo volta ao lugar, inclusive a câmera; um quadro aberto depois de guardar fica onde está. Feche e abra a Lousa: a vista continua no Ctrl+K. "Apagar vista: revisão" apaga só a vista.

## Correção — seleção com a lousa fora de 100%

- [ ] 66. Diminua a lousa (Ctrl+roda fora dos quadros ou o "−" do canto) e, num terminal com bastante texto, arraste o mouse sobre uma frase lá embaixo: a faixa azul pinta exatamente a frase. Ctrl+C e cole em outro lugar: vem a frase certa. Faça o mesmo com a lousa ampliada (⤢ no quadro) e com duplo clique numa palavra. Um link de arquivo no terminal abre ao clicar em cima dele, com qualquer zoom.

## Correção — ⤢ do quadro

- [ ] 67. Clique no ⤢ de um quadro: ele ocupa a lousa. ⤢ de novo: volta para a vista de antes. Agora amplie, arraste a lousa com o botão do meio (ou a roda) e aperte ⤢ outra vez: o quadro volta a ocupar a lousa, em vez de pular para uma vista antiga. Com a lousa longe de um quadro, Ctrl+K com o nome da pasta dele e Enter: a lousa vai até o quadro e o deixa no centro, sem passar do tamanho normal (100%). O mesmo vale ao clicar na notificação do Windows de um agente.

## Ajustes do aceite 0.2.0 (A1 a A4)

- [ ] 68. Diminua a lousa (Ctrl+roda fora dos quadros) e depois amplie um quadro com o ⤢: em todos os zooms, depois de meio segundo parado, a letra do terminal fica nítida (sem borrão), do mesmo jeito que a 100%. Selecione e copie uma frase: vem a frase certa.
- [ ] 69. Clique duas vezes seguidas no cabeçalho de um quadro: ele **não** amplia. Só o ⤢ amplia e volta.
- [ ] 70. Clique na engrenagem: o painel "Contas" abre com fundo inteiro, sem a lateral "Pastas" aparecendo por trás, e vai até "Abrir pasta de registros".
- [ ] 71. (Trocado pela tag das contas PRO na 0.5.1: ver o item 186.)


## Fatia 28 — time de agentes por linhas (D39)

- [ ] 72. Abra um agente Claude numa pasta git. Ele tem uma bolinha de cada lado (terminal comum e Codex não têm). Clique na bolinha da direita: nasce um colega à direita, na mesma conta, numa cópia separada (o cabeçalho diz "app ⑂ claude-N"), com uma linha colorida e uma seta do primeiro para ele. Arraste a bolinha da direita e solte no vazio: outro colega nasce onde soltou.
- [ ] 73. Puxe uma linha de um agente até a bolinha da esquerda de outro: a linha fica. Tente a volta (do segundo para o primeiro) e um círculo (C → A num time A → B → C): a linha não fica e aparece o motivo no alto da lousa. Ligue dois agentes da mesma pasta (sem cópia): a linha fica âmbar com "⚠ mesma pasta". Feche e abra a Lousa: as linhas continuam no lugar, cada time com a sua cor.
- [ ] 74. Clique numa linha: o menu tem "recebe sozinho (automático)" marcado, "perguntar", "Pausar" e "Remover a linha". "Perguntar" põe o rótulo "perguntar" na linha; "Pausar" deixa a linha tracejada e apagada; "Remover" tira só a linha (os dois agentes seguem abertos). Numa linha âmbar, "⑂ Abrir o colega numa cópia" cria um colega numa cópia, a linha passa para ele e o quadro antigo continua aberto. Fechar um quadro tira as linhas dele.

## Fatia 29 — o time se conhece (D39)

- [ ] 75. Num time de dois agentes (linha entre eles), clique em "+ papel" no cabeçalho de cada um e escreva "Construtor" e "Revisor" (Enter guarda). Uns 2 segundos depois, com o agente parado, cada um recebe uma mensagem que começa com "[Lousa] Você é…", com a pasta e a branch dele, os colegas e para quem entrega; o Claude responde "ok". Agente trabalhando só recebe quando para. Tire a linha: os dois recebem "Você não faz mais parte do time".

## C1 — git e GitHub de cada conta (D42)

- [ ] 76. Engrenagem → cartão da conta Pessoal → "Git e GitHub": escreva o seu nome e o e-mail que devem aparecer nos commits pessoais e salve. Feche e abra o terminal de um quadro da Pessoal e rode `git var GIT_AUTHOR_IDENT`: aparece o nome e o e-mail que você escreveu. Num quadro da Principal, o mesmo comando mostra o do PC. Um e-mail sem @ mostra "E-mail inválido" e não grava.
- [ ] 77. (Só se quiser GitHub separado.) Marque "GitHub só desta conta" numa conta e salve. Num terminal novo dessa conta, `gh auth status` diz que não há login; `gh auth login` entra (escolha a conta GitHub certa no navegador). O primeiro `git push` dessa conta pede o login do GitHub no navegador. Nos terminais das outras contas, o `gh` e o push continuam com o login de antes.

## Fatia 30 — o trabalho passa adiante (D39, D43)

- [ ] 78. Num time Construtor → Revisor (linha entre dois agentes Claude, cada um na sua cópia), peça uma tarefa pequena ao Construtor. Quando ele terminar, a linha mostra "→ passou para Revisor" e o Revisor recebe sozinho uma mensagem que começa com "[Lousa] Seu colega Construtor terminou", com o que ele disse e a branch dele. Se o Revisor estiver trabalhando, a mensagem espera ele parar. Com a linha em "perguntar", ela mostra "▶ Passar para Revisor" e só passa quando você clica. Depois de 3 repasses seguidos sem você digitar em nenhum quadro do time, a linha pausa e mostra "Limite de 3 repasses: Continuar?"; o clique passa e retoma. A resposta "ok" à apresentação do time não é repassada.

## Fatia 31 — juntar o time (D39, D44)

- [ ] 79. Num time de agentes em cópias separadas (ex.: Construtor → Revisor), depois que os dois fizeram commit, clique na linha → "⇢ Juntar o time". A janela lista as cópias na ordem de entrega. "Juntar N cópias" junta uma por vez na pasta original e diz o resultado de cada uma: "✓ … juntada em main", "Ficou de fora (tem alteração não salva)" para a cópia com mudança sem commit, e "Parou em …: Conflito" no primeiro conflito, com "Pedir ao agente de … para resolver". As cópias continuam abertas; feche os quadros para apagá-las.

## Versão 0.4.6 — ajustes de 29 e 30/10 (A15, A16, A17, A19)

- [ ] 80. (A15) Crie 3 colegas perto de um agente e troque o modelo de um deles logo que ele abrir. Parado, ele reabre na hora com o modelo novo; a apresentação do time chega **depois** de reabrir (não some).
- [ ] 81. (A17) Engrenagem → Contexto da conversa → marque "Compactar sozinho ao fim da tarefa" (40%). Num agente acima de 40%, peça uma tarefa: ele **não** compacta no meio; quando termina, o Mãozinha digita `/compact` sozinho. Num time, o resumo do `/compact` não é passado ao colega. Desmarcado, nada acontece sozinho.
- [ ] 82. (A16) Abra um agente numa pasta grande (ex.: a sua home) e peça para ele salvar um arquivo num projeto lá dentro. Na lateral aparece uma bolinha **piscando devagar** na pasta desse projeto (ou na pasta fechada que a contém); uma só por agente. Num agente aberto direto no projeto, a bolinha fica na raiz.
- [ ] 83. (A16) No mesmo agente da home, o `KANBAN.md` **não** nasce na home: nasce na pasta do projeto quando ele salva o primeiro arquivo lá, e o agente usa esse.
- [ ] 84. (A19) Num agente Claude, peça: "crie dois colegas, um Testador e um Revisor, e passe para cada um a tarefa X". Aparece "Claude N quer criar 2 colegas" com o papel e a tarefa de cada um. "Criar os 2 colegas": nascem ligados a ele, cada um com o papel, e cada um recebe a tarefa depois da apresentação. O agente fica sabendo quem nasceu.
- [ ] 85. (A19) Repita e clique "Recusar" (ou Esc): nada nasce e o agente fica sabendo que você recusou.
## Versão 0.4.7 — ajustes de 31/10 (A19, A20, A21, D57)

Antes: feche e reabra os agentes (a regra nova só entra num Claude aberto pela 0.4.7).

- [ ] 86. (A19) Num agente reaberto, peça "crie dois colegas no Mãozinha...": ele usa a janela do Mãozinha, **não** os subagentes escondidos.
- [ ] 87. (A21) Rode um squad do Opensquad com passo `execution: subagent`. Antes do passo aparece "Claude N vai dividir o trabalho em N agentes". "Ver em quadros": nasce um quadro na **mesma pasta** (linha tracejada), ele faz o passo e o agente principal segue o pipeline quando ele termina.
- [ ] 88. (A21) Repita e escolha "Seguir no mesmo terminal": nada nasce e o passo roda escondido no terminal, como antes.
- [ ] 89. (A20) Com o time trabalhando, clique no ＋ de um quadro → Agente (e depois Terminal): nasce embaixo, na mesma pasta e conta, sem linha; o trabalho do time não é interrompido.

## Versão 0.4.8 — ajustes de 01/11 (A22, A23, D58)

- [ ] 90. (A22) "+ Novo quadro" numa pasta **sem** `KANBAN.md`: a caixa "Kanban do projeto (só agente)" vem desmarcada. Abra um agente assim: nenhum `KANBAN.md` nasce e o agente não fala de kanban. Abra outro com a caixa marcada: o `KANBAN.md` nasce na raiz do repositório e o agente o atualiza.
- [ ] 91. (A22) De novo nessa pasta: a caixa já vem marcada com "Este projeto já tem um KANBAN.md: o agente usa o mesmo". Abra um agente numa **subpasta** do mesmo repositório (Outra pasta…): ele usa o kanban da raiz, sem criar outro.
- [ ] 92. (A22) Colegas de um agente com kanban (bolinha, pedido do agente, ＋) também seguem o kanban; de um agente sem kanban, não.
- [ ] 93. (A23) Passe o mouse num quadro **sem clicar nele**: os quatro cantos aparecem na cor da conta. Encoste o mouse na borda (um pouco para fora): o cursor vira a seta de redimensionar e aparece uma linha colorida; puxe e o quadro muda de tamanho. As bolinhas do time continuam ligando agentes.

## Versão 0.4.9 — kanban no cabeçalho (A24)

- [ ] 94. (A24) No cabeçalho de um agente Claude, o botão "▦ kanban" mostra se ele segue o kanban (colorido = ligado). Com o agente parado, clique: ele reabre na mesma conversa já com a mudança (ligado num projeto sem kanban, o `KANBAN.md` nasce na raiz). Trabalhando, a mudança vale quando ele parar. O ＋ desse quadro segue a escolha nova.

## Versão 0.4.10 — ajustes de 02 e 03/11 (A25 a A28)

Instale por cima da 0.4.9 e reabra os agentes (a regra nova só entra num Claude aberto pela versão nova).

### Correção de 02/11 (A25)

- [ ] 95. (A25) Abra um agente com kanban ligado (e reinicie um que já existia): ele abre parado, esperando você, sem "**Claude" digitado nem resposta de "mensagem cortada".

### Fila de prontos (A26, D59)

- [ ] 96. (A26) Deixe um agente terminar uma tarefa sem clicar nele: aparece no alto a pílula verde "1 pronto" com a mãozinha acenando (a âmbar "esperando você" não conta o que terminou). Clique: a lousa vai até o agente e a pílula some.
- [ ] 97. (A26) Deixe dois agentes de projetos diferentes terminarem: "2 prontos". Clique: abre a lista do mais antigo ao mais novo, com o projeto de cada um; clicar numa linha leva até o agente e ele sai da lista. Num time ligado, só o líder aparece, e só depois que todos pararam.

### Compactar sem mandar o rascunho (A28)

- [ ] 99. (A28) Com um agente parado, escreva algo na caixa dele sem enviar e clique em compactar no medidor (anel). O agente compacta e o seu texto volta para a caixa ("Draft restored"), sem ter sido enviado.

### Colegas que recebem a tarefa (A27)

- [ ] 98. (A27, com A25) Peça a um agente "crie 2 colegas para ..." e espere mais de 1 minuto antes de clicar em "Criar". O agente não diz "tempo esgotado" nem pede de novo; depois do clique, cada colega abre sem "**..." digitado, recebe a apresentação do time e logo depois a tarefa "Tarefa pedida por ...", e começa sozinho. O `esperar_colegas` do agente espera até eles terminarem.

## Versão 0.4.11 — ajustes de 04/11 (A29 a A31)

A 0.4.11 traz também tudo da 0.4.10 (itens 95 a 99). Instale por cima e reabra os agentes.

### Barras de uso que não voltam (A29)

- [ ] 100. (A29) Com dois agentes da mesma conta, um trabalhando e outro parado há horas: mude o tamanho do quadro parado. As barras de uso daquela conta no alto não voltam para um número menor; elas só sobem, ou zeram quando passa a hora de zerar.

### Menu do ＋ legível (A30)

- [ ] 101. (A30) Clique no ＋ do cabeçalho de um agente: o menu diz "Abrir nesta pasta" e explica que o quadro novo fica à parte, fora do time; "Agente avulso" e "Terminal" aparecem com a explicação na linha de baixo, sem texto grudado.

### Rolar sem disparar para cima (A31)

- [ ] 102. (A31) Reabra um agente com uma conversa longa. Gire a roda do mouse para cima, devagar e depois rápido: a conversa sobe aos poucos (cerca de 3 linhas por giro), sem pular para longe; girando para baixo volta ao fim sem precisar de Page Down.

## Versão 0.4.12 — revisão de 07/11 (R1 a R4)

Traz a revisão inteira (`docs/revisao/2026-11-07.md`). Instale por cima da 0.4.11 e reabra os agentes.

### Ao abrir pela primeira vez

- [ ] 103. (R3.16) As cópias `claude-2` e `claude-4` saíram da lista de pastas. Embaixo da lousa aparece "2 branches de cópias antigas já juntadas…": "Apagar" tira `lousa/claude-2` e `lousa/claude-4` do git; "Agora não" esconde a faixa.
- [ ] 104. (R1.2) A lousa abre com todos os quadros de antes.

### Criar quadros e colegas

- [ ] 105. (R1.5) "Novo quadro" numa pasta sem git: a caixa "Cópia separada" vem desligada e diz por quê.
- [ ] 106. (R2.10) Novo agente em `C:\Users\sidne`: aparece o aviso de que o agente vai enxergar a pasta inteira do usuário (só avisa; dá para criar assim mesmo). O quadro mostra o sinal de pasta ampla.
- [ ] 107. (R2.12) Quando um agente pede colegas, a janela diz a pasta e a conta de quem pede, e "Mostrar na lousa" leva até ele.
- [ ] 108. (R1.4) Se o git recusar uma cópia, a mensagem mostra o erro de verdade do git (a linha com `fatal:`), não "Preparing worktree".

### No dia a dia

- [ ] 109. (R1.6) No terminal, só fica sublinhado o caminho de arquivo que existe; um nome solto acha o arquivo no projeto.
- [ ] 110. (R3.13) Deixe um agente parado por mais de 2 horas, fora de um time: ele vira "💤 Dormindo · Acordar". "Acordar" volta na mesma conversa. Um agente trabalhando, esperando você ou ligado a outro nunca dorme.
- [ ] 111. (R3.17) Feche um quadro que tinha notificação na Central de Avisos do Windows: a notificação some junto.
- [ ] 112. (R2.7) Arrastar um link de um `.md` para cima da janela não abre outra página.

## Versão 0.4.13 — estado dos agentes pelos ganchos do Claude (D63)

Instale por cima da 0.4.12 e **reabra todos os agentes** (os abertos antes não têm os ganchos).

- [ ] 113. Mande uma tarefa a um agente: o selo vira "trabalhando" e o cabeçalho conta "1 trabalhando"; no fim, "terminou" (e o agente entra na fila de prontos).
- [ ] 114. Agente pedindo permissão ou fazendo uma pergunta: "esperando você"; depois de responder, volta a "trabalhando".
- [ ] 115. Interrompa um agente com Esc ou Ctrl+C: em até ~40 s ele sai do "trabalhando" e da contagem do cabeçalho.
- [ ] 116. Saia do Claude num quadro (`/exit`): o selo some e ele não conta mais como trabalhando.
- [ ] 117. Um agente que dormiu e foi acordado não fica com o selo de antes.
- [ ] 118. Time: quando um agente termina a vez, o colega recebe o repasse (estava parado sem o estado).

## Versão 0.4.14 — líder reaproveita colegas e "excluir" na linha (D64)

Reabra o líder depois de instalar (a regra nova vai no início do agente).

- [ ] 119. Peça ao líder uma tarefa com colegas; depois que eles terminarem, peça outra: o líder usa os mesmos quadros (o papel muda) em vez de abrir novos.
- [ ] 120. Colega pedido pelo agente que terminou mostra "✕ excluir" no meio da linha; um clique fecha o quadro dele. Enquanto trabalha, não mostra.
- [ ] 121. Linhas que você mesmo puxou entre agentes nunca mostram "excluir".

## Versão 0.4.15 — quadro livre e projeto identificado sozinho (D65) e apresentação do time (D66)

- [ ] 122. Na engrenagem, no cartão de cada conta, "Pasta livre": Empresa em `C:\Users\sidne`, Pessoal em `C:\Users\sidne\pessoal`.
- [ ] 123. "+ Novo quadro": "✦ Livre, sem projeto" vem primeiro e já marcado; "Abrir agente" abre na pasta livre da conta escolhida, sem o ⚠.
- [ ] 124. Peça ao agente livre algo num projeto (ex.: "leia o README do lousa-ia"): o projeto aparece na lateral como pasta própria, aberta e marcada, e o cabeçalho do quadro mostra "✦ lousa-ia".
- [ ] 125. Um agente aberto em "sidne" que salva num projeto lá dentro: o mesmo (o projeto vira pasta própria).
- [ ] 126. Ler outro projeto só para consultar não troca; salvar noutro projeto troca.
- [ ] 127. (D66) Com um time aberto, feche um colega ou crie outro: os agentes parados do time não recebem mensagem nenhuma. A apresentação chega junto da próxima tarefa ou repasse, numa mensagem só.

## Versão 0.4.16 — Fatia 35 — repositório compartilhado da conta (D68)

Na conta Empresa, com a VPN ligada. Antes, em Git, marque “Login do git só desta conta” e salve.

- [ ] 128. Engrenagem → cartão da Empresa → “Repositório compartilhado”: cole o endereço https do repositório no Azure DevOps e clique em “Ligar e baixar”. Na primeira vez, o Windows abre o login da Microsoft; depois a cópia aparece na lateral em “Compartilhado · Empresa”.
- [ ] 129. Com a VPN desligada, “Atualizar” mostra “Sem conexão (a VPN está ligada?)”; ligando a VPN, volta a “Atualizado agora”.
- [ ] 130. Um agente da conta Empresa num projeto qualquer consegue ler uma skill da pasta compartilhada; pedindo para editar um arquivo dela, o Claude recusa pela permissão.
- [ ] 131. Agentes da conta Pessoal não enxergam a pasta (não recebem `--add-dir`), e a lousa não deixa abrir quadro da Pessoal nela.
- [ ] 132. Edite um arquivo da pasta (à mão ou num quadro da Empresa aberto nela): a lateral mostra “Enviar (1)”; clique, escreva o que mudou e envie. O commit aparece no Azure DevOps com o seu nome e e-mail da conta Empresa.
- [ ] 133. Se a branch for protegida (exige PR), o envio mostra a recusa do servidor e o commit fica guardado na cópia, sem perder nada.

## Ajuste A32 — lateral recolhível

- [ ] 134. O "‹" no alto da lateral recolhe Pastas e Histórico numa faixa fina e a lousa ganha a largura; "›" reabre com as pastas abertas como estavam; "▤" e "⏱" na faixa reabrem direto em Pastas ou no Histórico; Ctrl+K "lateral" alterna; fechando e abrindo o app, a lateral volta como você deixou.

## Fatia 36 — atualizar sozinho quando parado (D69)

A 0.4.15 instalada não tem o atualizador: a 0.4.16 é instalada à mão uma vez. Da 0.4.17 em diante:

- [ ] 135. Depois de um `npm run dist` da versão nova, a barra de cima mostra "X pronta · instala quando o PC ficar parado" e o botão "Instalar agora".
- [ ] 136. Com um agente trabalhando, ou um `npm run dev` aberto num terminal, nada é instalado.
- [ ] 137. Deixe o PC parado 10 min (sem mexer no mouse nem no teclado), com os agentes parados: o Mãozinha fecha, instala e abre de novo na versão nova, com a lousa e os quadros; os agentes voltam à mesma conversa.
- [ ] 138. "Instalar agora" faz o mesmo na hora.

## Versão 0.4.17 — esforço ao vivo (D70) e celular (A33, D71)

Chega sozinha: com a 0.4.16 instalada, deixe o PC parado 10 min com os agentes parados (ou "Instalar agora" no aviso da barra de cima). Este é também o aceite dos itens 136 a 138.

- [ ] 139. Com um agente Claude trabalhando, troque o esforço no cabeçalho (ex.: médio → alto): ele não para nem reabre, o terminal mostra "Set effort level to high (this session only)", o botão fica "alto" sem ⚠, o que estava escrito na caixa volta e o VSCode e os outros quadros da conta continuam com o padrão deles.

- [ ] 140. Num agente Claude, clique em "📱 celular" (ele acende). Parado, o agente reabre na mesma conversa (trabalhando, reabre quando parar) e o cabeçalho do Claude mostra "/rc". No celular, abra o app do Claude, aba Code: aparece "<pasta> · <nome do agente>"; mande um prompt de lá e veja o agente trabalhar no quadro. Clique de novo para desligar: depois de reabrir, some do celular.

## Versão 0.4.18 — lousa de planejamento, release 1 de 3 (A34, A35, D76, F1 a F4)

Na primeira abertura, as notas que você tinha viram blocos de texto (uma vez só; o `estado.json` guarda as antigas).

- [ ] 141. Com dois ou mais quadros na lousa, o minimapa (canto de baixo, à direita) fica apagadinho e só firma com o mouse em cima; o "–" no canto dele o recolhe numa bolinha "▦" e o terminal que estava por baixo recebe o clique. Feche e abra o Mãozinha: continua recolhido. Clique na bolinha: o minimapa volta.
- [ ] 142. Feche todos os terminais: no meio da lousa aparece "Dê duplo clique na tela para abrir um terminal" e não há mais o botão "+ Novo quadro" nem o "+ Nota". Crie um sticky (Ctrl+K "Novo sticky"): o recado continua, por baixo dele. Dê duplo clique numa parte vazia: abre a janela do Novo quadro; abra um terminal e o recado some.

- [ ] 143. Na lousa de blocos, arraste da bolinha de um sticky até outro: nasce a linha, presa na borda dos dois, e acompanha quando você move um deles. Solte a linha no vazio: a seta fica solta e um menu oferece forma ou bloco de notas (D118). Clique na linha: abre o menu (estilo, seta, traço, cor, rótulo, apagar); cada troca vale e o Ctrl+Z desfaz uma por uma.
- [ ] 144. Ctrl+K "Novo frame": nasce uma moldura cinza com o título já em edição; escreva e dê Enter. Ponha alguns stickies dentro e arraste o frame pelo título: eles vão junto, o que está fora não. Clicar no miolo vazio não seleciona o frame; um Ctrl+Z devolve tudo de uma vez.
- [ ] 145. Mandar ao agente, nas duas contas: selecione alguns stickies (ou um frame) e, com Ctrl+clique, um agente Claude e um Codex abertos. Na barra, o avião abre "Mandar ao agente" com "Para: Claude N, Codex N"; escreva um pedido e dê Enter. Cada agente recebe UMA mensagem colada (no Claude, "[Pasted text …]"), com o seu pedido e o conteúdo dos blocos, e responde na conta marcada no cabeçalho dele. Com o Codex fechado, a lousa avisa e nada vai para ele.
- [ ] 146. Abrir agente de um bloco, nas duas contas: selecione um sticky só e clique no botão ">_" da barra. A janela vem com o título "Abrir agente com este bloco" e a conta do último agente; confirme. Nasce um agente à direita do bloco, ligado a ele pela linha "contexto"; no Claude, quando ele fica pronto, chega o texto do sticky como tarefa. Repita escolhendo a conta Codex: a linha nasce e a lousa diz para mandar quando ele abrir.
- [ ] 150. Notas viram blocos: as notas que você tinha antes da 0.4.18 aparecem no mesmo lugar, como blocos de texto, com o mesmo conteúdo. Feche e abra o Mãozinha: não duplicam.
- [ ] 151. Criar e editar: Ctrl+K "Novo sticky", "Nova forma" e "Novo texto" (este em markdown). Escreva em cada um, mova, redimensione pelos cantos. Selecione um: na barra de cima, troque cor (teclas 1 a 9 e 0 com o menu aberto), borda, forma (na forma), fonte e tamanho do texto. Feche e abra o Mãozinha: tudo volta igual.
- [ ] 152. Desfazer e atalhos: Ctrl+Z desfaz cada mudança do 151, uma por vez, e Ctrl+Y (ou Ctrl+Shift+Z) refaz. Ctrl+C / Ctrl+V cola uma cópia ao lado, Ctrl+D duplica, Delete apaga só blocos (com um terminal na seleção, avisa que terminais não fecham pelo Delete). Frente e Trás na barra trocam quem fica por cima.
- [ ] 153. Tecla V: com o mouse na lousa (fora de terminal e de texto em edição), V troca entre mover a vista (mãozinha) e selecionar (seta, arrastar no vazio faz um retângulo de seleção); na 0.4.19, quem mostra o modo é a barra vertical da esquerda (seta e mãozinha; clicar também troca). V dentro de um terminal ou de um sticky em edição escreve "v" e não troca.

## Versão 0.4.19 — lousa de planejamento, release 2 de 3 (F5, barra de ferramentas, anel)

- [ ] 147. Templates: clique no botão de Templates na barra vertical da esquerda (ou Ctrl+K "Inserir template"). O painel abre com 12 miniaturas, a busca já com o cursor e os chips Todos / Planejar / Fluxos e mapas / Retros / Painéis. Escreva "retro": sobra a Retrospectiva Barco. Esc fecha e o foco volta ao botão.
- [ ] 148. Clique no Kanban: ele nasce no meio da vista, sem cobrir nenhum terminal, já selecionado, e a lousa diz "Kanban inserido, N blocos". Arraste o conjunto e solte; um Ctrl+Z desfaz o arraste e outro tira o Kanban inteiro. Repita com o Fluxo: as setas vêm ligadas, com "sim" e "não".
- [ ] 149. Com o Kanban selecionado e um agente marcado com Ctrl+clique, clique no avião: embaixo da caixa aparecem as 2 perguntas do Kanban. Clicar numa põe o texto na caixa (nada vai ainda); Enter manda. Selecione blocos de dois templates diferentes: as perguntas somem.
- [ ] 154. Barra de ferramentas: na borda esquerda da lousa, centrada na altura, há 9 botões em 4 grupos (seta e mãozinha; sticky, texto, forma e frame; templates; desfazer e refazer), sem encostar no zoom nem no minimapa. Passe o mouse: a dica aparece à direita. Clique em sticky, texto, forma e frame: cada um cria o bloco no centro da vista. Desfazer tira o último; refazer o devolve. Os controles do zoom, embaixo, não têm mais o botão do modo nem o de templates.
- [ ] 155. Anel com a parte fixa: num agente com conversa longa, compacte (clique no anel) e mande uma mensagem curta. O anel volta a um número que não é zero (ex.: 43%): o começo do arco fica num tom mais escuro, e o balão diz "X% do contexto usado (Y mil de 160 mil · Z mil fixos depois de compactar)". Esse trecho escuro é o que o /compact não consegue tirar (instruções, ferramentas, conectores, skills, CLAUDE.md e o resumo). Converse mais: o arco cresce além dele no tom normal, e o trecho escuro fica do mesmo tamanho até o próximo compactar. **Superado na 0.4.20 (item 161):** o trecho escuro saiu; o anel mostra só o contexto atual.

## Versão 0.4.20 — lousa de planejamento, release 3 de 3 (F6, usabilidade dos blocos)

- [ ] 156. Desenhar: clique no sticky da barra da esquerda; o ponteiro vira cruz. Arraste na lousa: uma caixa tracejada acompanha e, ao soltar, nasce o sticky daquele tamanho, já com o cursor piscando. Repita com forma, frame e texto (num clique só, o texto começa no ponto do clique). Esc ou clicar de novo no botão desarma.
- [ ] 157. Mexer: clique num sticky (seleciona, mãozinha de arrastar); clique de novo no texto (entra na edição). Editando, arraste pela borda em volta do texto: o sticky anda e você continua escrevendo. Clique fora: a edição fecha e o texto fica. Sem selecionar, aperte no texto e arraste: move, sem entrar na edição. Puxe um canto: muda o tamanho.
- [ ] 158. Clone: com o mouse sobre um sticky, clique (sem arrastar) na bolinha da direita: nasce um sticky igual ao lado, vazio, já escrevendo, ligado por uma seta. Faça o mesmo com uma forma (losango azul, por exemplo): o clone tem a mesma forma, cor e fonte. Ctrl+Z tira o clone e a seta juntos. Puxar a bolinha continua ligando.
- [ ] 159. Assunto só: ligue três stickies em corrente (A → B → C) e ligue só o A a um agente Claude. Peça "o que tem nos cards ligados a você?": ele lê os três, na ordem das setas, como uma coisa só.
- [ ] 160. Agente desenha: ligue um frame vazio a um agente Claude e peça "monte um fluxo de cadastro aqui". Ele desenha dentro do frame; embaixo aparece "Claude N criou X blocos · Desfazer". O Codex não lê nem desenha na lousa.
- [ ] 161. Anel: num agente com conversa longa, compacte e mande uma mensagem curta. O anel mostra só o contexto atual (um arco só, sem trecho escuro).

## Front novo (Proposta C, D84 a D89) e contas grátis (D90 a D92)

Rode no app instalado da versão que trouxer o front novo. Compare com as fotos de
`docs/discovery/front-novo/proposta-c/referencias/` e com `docs/discovery/front-novo/execucao/COMPARACAO.md`.

- [ ] 162. Tema: Ajustes (ícone de controles no topo) → Aparência. Troque claro ↔ escuro: a lousa, os quadros, os menus e o terminal trocam juntos, sem reabrir. Troque a cor de destaque (turquesa, azul, roxo, rosa, verde, grafite): botões e seleção mudam; as cores de estado (trabalhando, esperando, erro) não mudam. Feche e abra: fica a escolha.
- [ ] 163. Topo em três ilhas: à esquerda a luvinha e o nome; no meio os contadores (somem quando zerados); à direita os avisos e os ajustes. Com algum terminal acordado a luva fica aberta e gira (uma volta a cada ~7 s); com todos dormindo ela fecha. A tela "Abrindo a Mãozinha" some sozinha em até 4 s.
- [ ] 164. Barra vertical da esquerda e gavetas: Arquivos, Histórico e Quadros abrem como gaveta por cima da lousa e começam fechadas. O alfinete fixa a gaveta aberta e empurra a lousa (os quadros não ficam por baixo); o zoom fica no canto de sempre.
- [ ] 165. Quadro: aba da conta em cima, cabeçalho com pasta, modelo e esforço, faixa de estado quando o agente avisa algo. O "×" precisa ser segurado para fechar (um clique só não fecha). Quadro dormindo mostra a capa com "Acordar".
- [ ] 166. Ampliar um quadro: ele cresce (a lousa não dá zoom), com véu em volta; vários selecionados ampliam lado a lado. Busca no terminal (lupa do cabeçalho) acha o texto e marca o achado.
- [ ] 167. Configurações: a busca leva à seção certa; Contas em cartões com "Editar"; Terminal e Agentes com os controles novos. Nenhum popover antigo sobra no topo.
- [ ] 168. Minimapa: cartão "Mapa" com as vistas salvas em pílulas e o "+" que guarda a vista atual; zoom com a porcentagem.
- [ ] 169. Ctrl+K: a paleta mostra Comandos, Quadros e Arquivos agrupados; Enter vai no melhor resultado.
- [ ] 170. Lousa vazia: aparece o convite "Por onde começamos?" com "Novo quadro" e os cartões de template.
- [ ] 171. Janelas de criar: Novo quadro em 3 passos (conta, pasta, tipo); Nova conta; pedido de colegas lista papel × tarefa e o Enter não aceita sozinho (foco em "Agora não").
- [ ] 172. Juntar diz quantos arquivos e commits; o botão do celular abre a janela com a chave; o menu do conector e a barra da seleção (com o "T" das 8 fontes, cada nome escrito na própria fonte) estão no desenho novo.
- [ ] 173. Avisos: a lista fica atrás do ícone da bandeja; os cartões novos entram à direita (no máximo 3), somem em ~8 s e nunca aparecem do quadro em foco. Versão nova: cartão com "Depois" e "Reiniciar e atualizar".
- [ ] 174. Cores dos blocos: sticky, forma e frame com as cores novas, com contorno visível nos dois temas; as 10 cores se distinguem bem entre si.
- [ ] 175. Posição do texto (Fatia 43): selecione um sticky, abra a grade 3×3 ao lado do tamanho e da fonte e escolha "direita · baixo": o texto vai para o canto na hora. Com vários blocos selecionados, todos mudam; um Ctrl+Z volta todos.
- [ ] 176. Forma antes de desenhar (Fatia 43): clique em "forma" na barra da esquerda: abre a caixinha com as 7 formas. Escolha o losango e arraste na lousa: nasce um losango. O botão passa a mostrar o losango; Esc ou clicar fora fecha a caixinha sem armar.
- [ ] 177. Selo GRÁTIS (D90): em Ajustes → Contas → Editar, marque uma conta como "Grátis". O selo cinza-esverdeado "GRÁTIS" aparece na aba e no menu do quadro dessa conta, na gaveta Quadros, no Novo quadro e no cartão da conta. Conta paga não mostra selo.
- [ ] 178. Chat de IA (D91): Novo quadro → aba "Chat de IA" → ChatGPT, com um apelido. O site abre dentro do quadro; entre com e-mail e senha e mande um "oi". Repita com o DeepSeek e com o Gemini (login Google). Feche e abra o Mãozinha: os dois continuam logados.
- [ ] 179. Link para fora: dentro do quadro do ChatGPT, clique num link de outro site (ex.: uma fonte citada): ele abre no seu navegador, não dentro do quadro.
- [ ] 180. Site na lousa: arraste a lousa com 3 ou mais sites abertos: o app não trava, e a página some durante o movimento e volta ~150 ms depois de parar, sem vazar do quadro. Abra um menu por cima do site: a página some enquanto o menu está aberto. Zoom abaixo de 50%: a página vira o aviso.
- [x] 181. **Retirado na Fatia 45 (D96): o OpenCode saiu do Mãozinha, nada a testar.** ~~OpenCode (D92): Ajustes → Contas → Nova conta → OpenCode → Criar conta: nasce sem janela de login. Abra um agente nessa conta e outro na conta "OpenCode" padrão; os dois respondem a um "oi". Nenhum dos dois deve citar as suas regras ou skills do Claude.~~
- [ ] 182. Programa não instalado: numa conta de uma IA cujo programa não está no PC, "Entrar" mostra "programa não instalado" com o comando de instalar e o botão de copiar.
- [ ] 183. Bloco em cima de terminal: com um terminal no meio da tela, Ctrl+K → "Nova forma" (ou desenhe um sticky em cima do terminal): o bloco nasce no espaço livre mais perto, visível, com o aviso "O bloco foi para um espaço livre". Um frame desenhado em volta de um terminal fica onde foi desenhado.
- [ ] 184. Aviso da lousa: guarde uma vista no cartão "Mapa" (+): o aviso "Vista guardada" aparece inteiro abaixo das ilhas do topo, sem ficar coberto.

## Melhorias do uso da 0.5.0 (Fatia 44)

- [ ] 185. Ícone: depois de instalar, o atalho da área de trabalho, a barra de tarefas e o instalador mostram a luvinha branca, não o monitor. Se o atalho continuar com o desenho velho, é o cache de ícones do Windows: reinicie o Explorer ou o PC.
- [ ] 186. Tag das contas PRO: ao lado da ilha do meio, uma tag com o logo do Claude e duas barras finas (sessão em cima, semana embaixo), sem texto. O mouse em cima mostra a conta e "Sessão N% · zera em …" e "Semana N% · zera …". O clique abre o balão da conta; arrastar a tag para a lousa abre um quadro nela.
- [ ] 187. Só as PRO: a Empresa sem uso ainda e o Codex não aparecem na tag nem na coluna "Uso das contas" do painel da ilha. A coluna mostra as duas barras de cada PRO.
- [ ] 188. Novo quadro pela barra: o primeiro botão da barra da esquerda (quadrado com +) abre a mesma janela do duplo clique, no centro da tela. A dica diz "Novo quadro (ou dois cliques na lousa)".
- [ ] 189. Alfinete do leitor: abra um .md; clique no alfinete ao lado de "Ver código". A lousa passa a começar depois do leitor, sem quadro por baixo; arrastar a borda do leitor empurra a lousa junto. Abra outro arquivo: continua fixo. Clique de novo: ele volta a flutuar.
- [ ] 190. Apagar vista: no cartão "Mapa", passe o mouse numa vista salva: aparece um ×. O clique apaga a vista (aviso "Vista "X" apagada") sem pular para ela.
- [ ] 191. Topo sem a pasta: a ilha da esquerda mostra só a luvinha e "Mãozinha".

## Kanban ao vivo (Fatia 47, D97)

- [ ] 192. Num agente Claude com kanban, clique no botão do kanban do cabeçalho: abre a etiqueta presa ao terminal, com a régua das sete etapas e um ticket por card deste agente. Clique de novo: fecha.
- [ ] 193. Peça uma tarefa ao agente: o ticket nasce e anda de etapa em etapa sozinho; ao andar ele levanta um pouco e, ao chegar, a sigla do canhoto troca (FILA, DEF., EXEC., TESTE, BLOQ., COMMIT, FEITO). O cronômetro do ticket corre.
- [ ] 194. Quando o agente pedir permissão, o ticket fica âmbar com "PEDE" e a mensagem; o botão do kanban ganha o selo, mesmo com a etiqueta fechada. "Ver no terminal" leva ao terminal.
- [ ] 195. Ao concluir, o ticket mostra o tempo total e vai para a pilha. O selo "N concluídos" abre a lista com o tempo de cada etapa e a hora; Esc ou "Voltar ao quadro" fecha.
- [ ] 196. Os botões de mínimo, normal e máximo trocam o tamanho sem perder a cara; feche e reabra o Mãozinha: a etiqueta volta aberta e no mesmo modo.
- [ ] 197. "Projeto todo" mostra os cards dos outros agentes do mesmo projeto; ligue dois terminais por linha do time: a etiqueta de um mostra os dois, agrupados.
- [ ] 198. O interruptor da etiqueta desliga e liga o kanban do agente, com o aviso de quando passa a valer.

## Atualização que instala (D98, 0.5.4)

- [ ] 199. Com a 0.5.4 pronta na barra, clique em "Instalar agora" (com agentes abertos): o Mãozinha fecha, **não** reabre na versão antiga, e abre sozinho na 0.5.4 em até ~40 s. Em Configurações › Contas › Registros, o arquivo do dia mostra a linha "abriu" diz 0.5.4 com `--force-run`. Depois, feche um terminal comum com um `ping -t` rodando: o ping some junto.
- [ ] 200. Com o kanban ligado num agente (depois de ele reabrir), peça uma pesquisa simples: o card aparece na etiqueta antes do resultado, e anda de etapa conforme ele trabalha.

## Codex em paralelo (Fatia 48, D100)

- [ ] 201. Crie a conta Codex (Nova conta › Codex) e entre com o plano do ChatGPT: a janela termina em "deu certo" e o cartão mostra Logado · ChatGPT.
- [ ] 202. Abra um agente na conta Codex num projeto com kanban: peça uma tarefa curta; o card dele aparece no KANBAN.md. Ligue um frame ao quadro e peça para ler: ele usa o `ler_blocos` do Mãozinha.
- [ ] 203. Com a conta Codex logada, o topo mostra um widget para ela (ícone ">_") ao lado do Claude, com Sessão e Semana iguais ao `/status` do Codex; conta logada sem uso ainda aparece com as barras vazias.
- [ ] 204. Num quadro Codex aberto: o botão do kanban aparece no cabeçalho e abre a etiqueta ao vivo; a faixa mostra o modelo e as barrinhas do esforço; a lista de modelos é a da conta (GPT-6.3-Astra, ...), e o esforço tem "ultra". Trocar o modelo com o Codex parado reabre o quadro na mesma conversa com o modelo novo (o `/status` do Codex confirma). O Novo quadro e os Ajustes da conta Codex mostram o uso em vez de "O uso do Codex ainda não aparece".
- [ ] 205. Num quadro Codex parado, clicar no anel e em "Compactar": o próprio Codex resume a conversa (a tela dele mostra a compactação) e nenhum aviso de "terminou" aparece por isso. Com texto escrito na caixa, ver o item 213. Com o "codex-auto-review" ligado, pedir uma tarefa que precise de aprovações: o aviso de "terminou" só chega no fim da tarefa, não a cada revisão. Depois de fechar e reabrir o quadro, ele volta na conversa dele (não numa conversa vazia do revisor).

## Leva de 23/12/2026 (Fatias 49 a 52, D104 a D108)

- [ ] 206. **Links do terminal:** clique em nomes de arquivo que o agente citou, inclusive com ele trabalhando: `.md`, nome com espaço ou acento, nome sem a pasta. Todos abrem no primeiro clique.
- [ ] 207. **Lentidão:** com vários agentes abertos, troque entre a seta e a mão, arraste a lousa e clique várias vezes seguidas. A janela não fica branca. Se ficar, anote a hora: o registro do dia guarda o que segurou o app.
- [ ] 208. **Tela de preparo:** abra um agente Claude e um Codex numa pasta nova: aparece "Estamos preparando tudo", o texto azul não aparece e a pergunta de confiança da pasta é aceita sozinha.
- [ ] 209. **Setas:** puxe a ponta de uma seta pronta até outro bloco; prenda num lado; puxe o meio para curvar; solte no vazio; use a ferramenta Seta da barra.
- [ ] 210. **Letra:** escolha um sticky e uma forma juntos e use A−, o número, A+ e o B. Ctrl+Z volta uma mudança por vez.
- [ ] 211. **Formas e linhas:** desenhe as novas (estrela, seta, nuvem, balão...), use "Sem fundo", a linha pontilhada e o rótulo grande.
- [ ] 212. **Arrumar:** arraste um bloco perto do alinhamento de outro (a linha aparece e ele gruda; com Alt, não). Escolha três ou mais e use "Alinhar e distribuir".
- [ ] 213. **Codex:** com texto escrito na caixa, compacte pelo anel: a conversa compacta e o texto volta para a caixa, sem ser enviado.
- [ ] 214. **Menu do modelo:** abra o menu de modelo de um quadro e arraste a lousa: ele fecha. Com o quadro perto do rodapé, ele abre para cima.
- [ ] 215. **Organizar:** escolha um bloco ligado a outros e use "Organizar e alinhar": para a direita, para baixo e mapa mental. Um Ctrl+Z devolve tudo.
- [ ] 216. **Teclado:** com um bloco escolhido, Tab cria o próximo já ligado e Enter outro no mesmo nível; escreva sem pegar o mouse. Ctrl+seta anda entre eles.
- [ ] 217. **Lista:** copie uma lista com recuo de outro programa e dê Ctrl+V na lousa: escolha entre esquema, stickies ou um bloco.
- [ ] 218. **Setas:** troque as pontas no "Começo" e no "Fim"; passe o mouse no meio da seta e use o "+"; puxe uma seta que já existe ao contrário e veja o aviso.
- [ ] 219. **Grupo e trava:** Ctrl+G junta (dois cliques entram no grupo); Ctrl+Shift+L trava, e o bloco não move nem apaga.
- [ ] 220. **Visual:** troque o tipo de um bloco pronto, use o pincel, as etiquetas e o botão que encolhe a letra até caber.
- [ ] 221. **Recolher e procurar:** passe o mouse num bloco com outros depois dele e clique no "−"; Ctrl+F acha até o que está recolhido.
- [ ] 222. **Frame:** copie como imagem e cole no WhatsApp ou no Word; baixe o PNG; apresente e ande com as setas do teclado.
- [ ] 223. **Atalhos:** aperte "?" na lousa.

## Meu espaço (Fatia 54, D110)

- [ ] 224. **Escolher:** em Ajustes › Meu espaço, deixe só 3 ferramentas de planejamento e tire a marca do Mãozinha. A tela muda na hora; feche e reabra o app: continua igual.
- [ ] 225. **Apresentar:** clique no olho do mapa: sobra só a lousa e o mapa. Outro clique devolve exatamente o que você tinha escolhido.
- [ ] 226. **Voltar:** esconda tudo, inclusive a engrenagem: ela aparece no mapa. Ctrl+vírgula e Ctrl+K também funcionam.
- [ ] 227. **Painel de cima (D111):** abra o painel pela seta ao lado de "trabalhando" e clique em qualquer cartão: a lousa vai até aquele terminal e o painel fecha. Um agente dormindo continua dormindo.
- [ ] 228. **Pôr para dormir (D112):** clique na lua de um agente parado: ele dorme na hora. Num agente trabalhando, o app pergunta antes. "Acordar" traz a mesma conversa, e a tarefa só segue se você pedir.
- [ ] 229. **Terminal comum dormindo:** clique na lua de um terminal comum: ele avisa que o que estiver rodando para e que volta vazio.
- [ ] 230. **Barra que recolhe (D113):** em Ajustes › Meu espaço, escolha "Recolhe sozinha". Fica só a setinha na borda esquerda; encoste o mouse e a barra abre; tire e ela recolhe. Feche e reabra o app: continua assim.
- [ ] 231. **Uma caixa só (D114):** o quadro do agente não tem mais o campo "Escrever para ...". Clique numa mensagem pronta embaixo do terminal: ela aparece na caixa do agente, e o Enter envia.
- [ ] 232. **Mais leve (D115):** com quatro agentes trabalhando, a borda continua girando (em passos curtos) e a lousa responde melhor. Com "versão pronta" na barra de cima, a janela não trava mais de 2 em 2 minutos.
- [ ] 233. **HTML no leitor (D116):** abra um protótipo `.html` pela gaveta de arquivos ou pelo link do terminal: ele aparece na tela toda, com cores, imagens e botões funcionando. Troque para "Celular", volte ao painel com o botão das setas e reabra: ele lembra.
- [ ] 234. **JSON, CSV e imagem:** abra um de cada: árvore que abre e fecha, tabela e a imagem, sem sair do Mãozinha. "Ver código" mostra o texto com cores.
- [ ] 235. **Página ao vivo:** com um protótipo aberto, peça ao agente uma mudança nele: a página recarrega sozinha.
- [ ] 236. **Sem movimento sem fim (D117):** agente trabalhando mostra contorno e ícone azuis parados; a luva do topo fica parada; "pronto" e alerta do kanban piscam 3 vezes e param. O PC responde melhor com o Mãozinha à vista.
- [ ] 237. **Esconder aos poucos (D118):** no fluxo que volta ao começo, passe o mouse no "Backlog" e clique uma vez no "−": some só o que está à frente. Clique de novo, uma vez por vez: aparece uma seta com o card dela a cada clique. Dois cliques escondem tudo.
- [ ] 238. **Seta solta:** puxe a bolinha de um frame, e depois de um texto, até o vazio: a seta fica, e o menu pergunta Forma ou Bloco de notas. Esc deixa a seta solta.
- [ ] 239. **Frame:** clique na borda de um frame sem nome: a barra não cobre o "Dar um título"; clique nele e escreva. Apague tudo: o título some. No botão de contorno, escolha cheio e grosso.
- [ ] 240. **Em massa:** Ctrl+A e o botão das duas setas: troque tipo, espessura, pontas e cor de todas. No botão de contorno, mude as bordas. Um Ctrl+Z desfaz cada troca.
