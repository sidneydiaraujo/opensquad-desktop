# Provas na janela real

Cenários que rodam **dentro da Lousa de verdade** (janela escondida), com terminais de
verdade, para provar o que teste de unidade não alcança: aviso do agente, links, copiar e
colar, árvore viva, desempenho da digitação. Nasceram nas provas das Fatias 8 e D17.

Nunca usam o seu estado nem as suas contas. Cada rodada cria, em `provas/saida/` (fora do
git), uma pasta de dados nova e uma cópia nova da `pasta-demo`. Nenhum cenário abre um
Claude de verdade, **salvo o `painel`, o `anel`, o `modelo`, o `time`, o `osc-saida`, o `repasse`, o `juntar-time`, o `contrato-claude`, o `esforco-ao-vivo`, o `colagem-longa` e o `medir-agente`** (conta Pessoal; não mandam mensagem, salvo o `esforco-ao-vivo`, que manda uma curta, o `colagem-longa`, que manda uma colagem no teto, e o `medir-agente`, que pede um fluxo e deixa o agente desenhar. Desde 08/11 rodam sem pedir o ok
do Sidney: acordo de autonomia para testes). O aviso do agente usa o "Claude falso" (`apoio/falso-claude.mjs`).

## Como rodar

```
node provas/rodar.mjs <cenario> [--sem-build] [opções do cenário]
```

- Sem `--sem-build`, monta o app antes (`electron-vite build`). Use `--sem-build` para
  rodar vários cenários seguidos.
- Opção `sem-claude` (`time`, `repasse`, `juntar-time`; 27/10): os agentes abrem só o
  PowerShell, sem o `claude.exe` de verdade, e o cenário usa o Claude falso. Rodada leve: com
  seis Claudes de verdade abertos de uma vez o PC ficou sem memória em 21/10.
- Se o app não sai até 30 s depois de gravar o resultado (ou passa de 12 min), o `rodar.mjs`
  encerra a árvore de processos (`taskkill /T`) e avisa. Às vezes o Electron cai **ao sair**
  (código -1073740791) com os terminais do cenário abertos: o resultado já foi gravado, e o
  `rodar.mjs` avisa para conferir o `ok`.
- Ao final, mostra o `resultado.json`. As fotos ficam em
  `provas/saida/<cenario>-<data>/`. Antes de cada rodada, só as 10 mais novas ficam (R3.14,
  `scripts/limpeza.mjs`); copie para fora a rodada que quiser guardar.
- `Error: AttachConsole failed` no fim do log é ruído do node-pty ao fechar a janela com
  terminais abertos. Não afeta o resultado.
- Só funciona fora do instalador: o `--cenario` do smoke é ignorado no app empacotado.

## Cenários

| Cenário | Estado | O que prova | Fotos |
|---|---|---|---|
| `fatia8` | demo | Aviso do agente pelo OSC 7501, "● 1 esperando você" enquadra o quadro, links de arquivo e de site, Ctrl+V, Ctrl+C, botão direito, ampliar e voltar, Ctrl+roda na letra, terminal encerrado + Reabrir, "terminou" e o brilho apaga, botão de registros | a..i |
| `colar-e-reabrir` | demo | Botão direito sem seleção cola, área de transferência vazia, `exit` mostra "Terminal encerrado" e Reabrir traz um prompt novo | reaberto |
| `vivo` | demo | Árvore mostra arquivo criado e apagado pelo terminal (raiz e subpasta); leitor recarrega com a pasta fechada na árvore; não existe "Alterados agora" (D17) | leitor |
| `desempenho` | casa | Eco da tecla (mediana, p90, pior) e atraso da tela com a pasta do usuário aberta e um terminal soltando 1,3 MB e pingando. Opção `acumular`: 10 mil arquivos mudados chegam antes (30 min da pasta do usuário na versão antiga). Opção `brilho` (T21.2): o estado `casa` ganha t3 a t5, os 5 quadros recebem "trabalhando" pelo `prova.ipc` e a rodada mede **com** as animações (sem "reduzir movimento"): 4 com o brilho girando e o quinto com a borda parada | brilho (com a opção) |
| `blocos-300` | casa | Fatia 37 (T37.5): 300 blocos (200 sticky, 60 forma, 40 texto) criados pelo `window.lousa.blocos`; mede o arraste de 1 e de 20 blocos, pan/zoom, o eco da tecla com o t2 jorrando, a ida e volta do `aplicar` e a memória. Opções `brilho` e `seis` (5 ou 6 quadros trabalhando) e `mil` (1000 blocos, só imprime). A gravação sai no log do main | 1-blocos, 2-panzoom, 3-arraste20 |
| `barra` | casa | Fatia 38 (T38.5): 2 stickies (amarelo e rosa) com Ctrl+clique mostram a barra da seleção (36 px, bolinha mista); o menu de cor abre com 10 bolinhas, a tecla 6 pinta os dois de azul, Esc fecha e o foco volta ao botão; um Ctrl+Z volta os dois; forma sozinha mostra cor, borda, forma e fonte; texto, fonte e tamanho (8 fontes no menu); sem seleção a barra some | 1-dois, 2-menu-cor, 3-forma, 4-menu-fonte |
| `modo` | casa | Fatia 38 (T38.6): começa na mão ("Mover a vista (V)", cursor `grab`); "v" num terminal vai para o terminal e o modo fica; "v" num sticky em edição fica no texto; "v" com foco na lousa troca para a seta ("Selecionar (V)", cursor `default`), outro "v" volta; os dois botões do modo na barra de ferramentas (0.4.19, seta e mão) também trocam | 1-mover, 2-selecionar |
| `nota-vira-bloco` | casa (opção `nota`) | Fatia 38 (T38.7): a nota antiga do estado vira um bloco de texto com o mesmo id, lugar (altura no mínimo 40) e texto, tamanho `m`; o `blocos.json` ganha `notasMigradas`; o `estado.json` continua com a nota; não há nota na tela. Rode com `node provas/rodar.mjs nota-vira-bloco nota` | 1-bloco |

| `copias` | git | Fatia 10: "Cópia separada" já marcada numa pasta com quadro, quadro `app ⑂ terminal-N` com pasta e branch próprias, fechar a cópia limpa apaga pasta e branch, fechar com arquivo novo mantém tudo, a cópia mantida aparece na janelinha, quadros novos não ficam um em cima do outro (T24.1) | 1..5 |
| `juntar` | git | Fatia 11: resumo "1 commit… para juntar em main", Juntar leva o arquivo para a original, fechar apaga cópia e branch, conflito desfaz o merge (original limpa), cópia com alteração sem commit avisa e o main recusa | 1..5 |
| `paleta` | git | Fatia 12: Ctrl+K de verdade com o terminal em foco, "api" leva a vista ao quadro fora da tela, "fatia" acha o arquivo da subpasta e não o de `node_modules` e abre no leitor, "novo api" abre a janelinha com api marcada (sem abrir agente sozinho), Ctrl+F conta 11 achados, começa no 11 e Enter sobe para o 10 (T24.2) | 1..5 |
| `envio` | git | Fatia 13: um quadro selecionado não mostra a barra, Ctrl+clique de verdade no segundo mostra "Para 2 quadros", Shift+Enter quebra a linha sem enviar, Enter chega aos dois e o terceiro não recebe | 1..2 |
| `blocos` | casa (opção `nota`) | Fatia 38 (T38.9), substitui `notas`: a nota antiga vira bloco de texto; Ctrl+K "Nova forma" e a barra trocam para losango, rosa e serifa (Lora carregada); Ctrl+D, Delete, Ctrl+Z e Ctrl+Y; com o terminal em foco Delete e Ctrl+Z não mexem em bloco e "v" vai ao terminal; em edição "v" fica no texto e na lousa troca o modo; dois blocos mudam de cor juntos e um Ctrl+Z volta os dois; a tela bate com o documento e nenhum aviso além do "apagado" aparece. Não reabre a janela: o `blocos.json` gravado fica em `saida/<rodada>/dados/`. Rode com `node provas/rodar.mjs blocos nota` | 2-forma, 3-duplicada, 6-duas-cores |
| `conectores` | casa | Fatia 39 (T39.3 e T39.7): dois stickies e dois conectores pelo `aplicar`; A→B (curvo, cheio, seta no fim) sai da direita de A e chega na esquerda de B, 2 px fora da borda; B→t1 é de contexto (classe `conector-contexto`, tracejado, rótulo "contexto"); arrastado A com o mouse, a linha acompanha e continua presa na borda nova | 1-ligados, 2-arrastado, 3-linhas, 4-menu, 5-frame |
| `menu-conector` | casa | Fatia 39 (T39.5): dois stickies e A→B pelo `aplicar`; clique na linha seleciona e abre o menu no ponto do clique; troca estilo, seta, traço, cor e rótulo (cada uma grava no documento) e cinco Ctrl+Z voltam uma a uma; duplo clique abre o campo do rótulo sem quadro novo; Delete com a linha selecionada apaga e Ctrl+Z devolve | 1-menu, 2-trocado, 3-campo, 4-apagada |
| `frames` | casa | Fatia 39 (T39.6): Ctrl+K "Novo frame" nasce 800x500 com o título em edição e as bolinhas escondidas, Enter grava e elas voltam, fica atrás de tudo; num frame com o t1 e 5 stickies dentro, o clique no miolo vazio não o seleciona, o laço (tecla V) pega só os de dentro, o clique no título o seleciona; arrastar pelo título leva os 5 stickies (todos o mesmo tanto, não o t1 nem o de fora) e um Ctrl+Z volta os 6 | 1-novo, 2-frame, 3-arrastado |
| `vistas` | git | Fatia 27: Ctrl+K guarda "foco", o q1 é arrastado com o mouse de verdade, "Vista: foco" devolve o q1 ao mesmo pixel e à mesma câmera (salvo no main), "apagar foco" apaga | 1..3 |
| `selecao` | demo | Correção D37: arrastar o mouse de verdade sobre uma linha com a lousa a 80% e a mais de 100% (⤢) pinta a seleção em cima do texto (desvio ≤ 4 px) e o Ctrl+C copia exatamente a linha arrastada (A1: a letra é redesenhada no zoom); o botão do meio por cima do terminal arrasta a lousa os mesmos 200 px do mouse, a 176% e a 59% | reduzida, ampliada |
| `ampliar` | demo | D38: ⤢ amplia, volta à vista exata, amplia de novo, amplia depois de arrastar a lousa com o botão do meio e passa para o outro quadro | 1..2 |
| `prontas` | git | Fatia 25: clique no terminal e Ctrl+K "Mandar: Rode os testes…" escreve só nele ("Enviado para 1 quadro"); o ★ da barra lista as três padrão, guarda, preenche e apaga | 1..3 |
| `aparencia` | demo | Fatia 15: a Aparência da engrenagem muda os terminais abertos na hora, sem reabrir (paleta Lousa → Abyss, fonte Consolas, letra 15, entrelinha maior); três cliques seguidos não se perdem; fica guardada; "Voltar ao padrão" volta tudo. Opção `webgl`: os terminais desenham em WebGL (sem texto no HTML) e, com o WebGL derrubado de propósito num deles, ele volta sozinho ao desenho normal enquanto o outro segue em WebGL | a-lousa, b-abyss; com `webgl`: c-webgl, d-webgl-abyss, e-caiu |
| `print` | demo | Fatia 16, com o `apoio/eco-print.mjs` no lugar do Claude: Ctrl+V com um print na área de transferência manda o Alt+V (ESC v); com texto, cola o texto marcado; vazia, segue o ^V cru. Arquivo arrastado por cima do terminal mostra a borda tracejada; soltar um arquivo sem caminho no disco não cola nada; arquivo solto na lousa não abre no lugar dela; terminal comum não tem o 📎. Usa a área de transferência (devolve o texto) | arrastando |
| `painel` | agente | Fatia 17, **com Claude de verdade**: o agente abre com `--settings` (arquivo da Lousa em `<dados>\agentes`), a linha de status grava o JSON e o `agentes:painel` chega com modelo, esforço e os limites de 5 h e 7 dias; o `ultimoPainel` devolve o mesmo. Sai com Ctrl+C, sem mandar mensagem. Para as Fatias 18 a 20, sem Claude: `prova.ipc('agentes:painel', { quadroId, painel })` | agente |
| `anel` | agente | Fatia 18: o `claude.exe` abre e o cenário responde "No, exit" na confiança da pasta (o Claude fecha sem mensagem; fica o PowerShell). Com painel e estado pelo `prova.ipc`: sem painel e com 30% no padrão o anel não aparece; "Sempre" na engrenagem vale na hora; 30 normal, 75 âmbar, 95 vermelho, com o balão "30% do contexto usado (60 mil de 200 mil)"; com 58% e a parte fixa (A36, 68.635 de 160 mil) o balão diz "58% do contexto usado (93 mil de 160 mil · 69 mil fixos depois de compactar)" e o trecho escuro é 74% do arco cheio; trabalhando o anel fica cinza, o clique não abre nada e o main recusa o `agentes:compactar`; parado, o clique pergunta "Compactar a conversa agora?" e o cenário cancela | 1-30, 2-75, 3-95, 3b-fixo, 4-trabalhando, 5-pergunta |
| `git-conta` | demo | C1 (D42): engrenagem → Pessoal → "Git e GitHub"; e-mail sem @ recusado sem gravar; salvo, o t2 reaberto recebe nome, e-mail, `GH_CONFIG_DIR` na pasta de dados da rodada e `GCM_NAMESPACE=lousa-pessoal`, e o `gh` dele não vê o login do PC; o t1 (Principal) não recebe nada | 1-formulario, 2-terminais |
| `uso` | demo | Fatia 20 e F44, sem Claude: o uso vem pelo `prova.ipc('perfis:usoMudou')`. Ao abrir, `perfis.uso()` vazio, nenhuma tag no topo, sem letras de conta na ilha nem chip da pasta, e o painel diz "Nenhuma conta PRO em uso"; só quem tem dado ganha tag (Principal antes da Pessoal); a tag fica a 8 px da ilha dos contadores, as duas centradas juntas, e é arrastável; Principal 42%/18% com duas barras (sessão em cima, semana embaixo), a dica ao passar o mouse de verdade ("Sessão 42% · zera em 2h10", "Semana 18% · zera sex 09:00", "visto agora"), o balão ao clicar e o painel da ilha com as duas barras e os números; Pessoal 92%/75% visto há 2 h com vermelha e âmbar, mas em cinza; a opção "Só no clique / À vista" não existe mais nos Ajustes | 1-tag, 2-balao, 3-dica, 4-painel |
| `modelo` | agente | Fatia 19 refeita na D49: trocar modelo ou esforço **reabre** o agente com `--model`/`--effort` na mesma conversa; nunca digita `/model`. Claude de verdade na pergunta de confiança: Sonnet só fica guardado ("Vale quando o agente parar") e nada reabre; "No, exit" e o painel gravado pelo PowerShell em `<dados>\agentes\a1.json` (a primeira linha de status = pronto) reabrem com `--model sonnet`; com o falso `apoio/eco-modelo.mjs` (o node copiado como `claude.exe`) parado, "alto" reabre na hora com `--model sonnet --effort high`; trabalhando, Haiku só guarda e reabre ao parar; nada de `/model` ou `/effort` chega ao agente; "⚠ médio" e o salvo (haiku/high) como antes | 1-painel, 2-reaberto, 3-recusado |
| `contrato-claude` | contrato | R4.21, **com Claude de verdade**, a cada atualização do Claude Code: confere o que `src/shared/contratoClaude.ts` supõe. O agente abre com o `--settings` da Lousa sem reclamar; a linha de status chega; o t1 (mesma conta) vê o `claude.exe`; `/compact` sem Enter mostra "Free up context" e os Backspaces apagam; Ctrl+S tira o rascunho da caixa; uma colagem de 12 000 letras vira o resumo "[Pasted text…]" e o Ctrl+S a tira; depois de sair, o `claude --help` lista as 7 opções da Lousa; grava a versão do Claude. Nenhuma mensagem é mandada. Passou: troque `VERSAO_CONFERIDA` | 1-aberto, 2-menu, 3-guardado, 3b-colado, 4-ajuda |
| `esforco-ao-vivo` | contrato | D70, **com Claude de verdade, manda UMA mensagem curta** (contar de 1 a 400): trabalhando, troca o esforço pelo canal do botão (`agentes:ajustar`) com um rascunho na caixa; a resposta é `aoVivo`, o terminal mostra "(this session only)", o contador continua (não interrompeu nem reabriu), o painel passa ao nível novo, o rascunho volta e o hash do `settings.json` da conta (no t1) não muda | 1-trabalhando, 2-trocado, 3-fim |
| `colagem-longa` | agente | T40.5, **com Claude de verdade, manda UMA mensagem**: 60 stickies (o teto de blocos) com o texto acertado para ficar logo abaixo de 12 000 letras (o envio grande demais só devolve o aviso com as letras, e duas medidas dão a conta), mandados ao a1 pelo `blocos:enviar`. A caixa mostra "[Pasted text…]", a conversa mostra o JSON fechado e a resposta traz INICIO-7319, FIM-7319 e 60. Falhou: baixar `TETO_CONTEXTO.letras` (D78) | 1-colado, 2-resposta |
| `bloco-agente` (opção `sem-claude`) | agente | T40.5: o "Claude falso" `apoio/eco-blocos.mjs` (o node copiado como `claude.exe`) mostra no terminal o que chegou. O frame do teste-ouro + Ctrl+clique no a1 + pedido chega como UMA colagem, sem ESC dentro, com o markdown letra por letra e o JSON com 7 nodes e 2 edges; um ESC no texto de um sticky some ao gravar; "Abrir agente" num sticky cria o agente à direita, na conta do a1, ligado pela linha "contexto", e ele recebe o texto; 61 stickies num frame dão "Grande demais" e nada chega | 1-mandado, 2-sem-esc, 3-aberto, 4-grande |
| `templates` | casa | T41.5 (D80): o botão de templates da barra de ferramentas (0.4.19; antes nos controles) abre o painel com 12 cartões, 12 miniaturas, 5 chips e o foco na busca; "retro" deixa só a Retrospectiva Barco, limpar volta os 12, Esc fecha. Os 12 inseridos um a um, cada um num painel aberto de novo: o aviso "N blocos" bate com os blocos novos, todos com a origem desse template, todos selecionados e nenhum em cima da caixa de t1 ou t2; um Ctrl+Z tira o template inteiro. Por fim, o Kanban de novo e o avião: 2 perguntas em pílula, e clicar na primeira põe o texto na caixa com o foco nela. (O plano pedia um quadro só no centro; o estado `casa` tem dois, o que aperta mais o lugar livre.) | 1-painel, 2-<id> de cada template, 3-perguntas |
| `ferramentas` | casa | 0.4.19 (D82): barra vertical na borda esquerda, centrada, sem encostar no zoom nem no minimapa, 9 botões em 4 grupos e só a mão acesa; os controles do zoom sem o botão do modo e o de templates; sticky, texto, forma e frame criam um bloco cada com o centro no centro da vista; desfazer tira o frame e refazer devolve; templates abre o painel e Esc fecha; a dica aparece à direita no hover | 1-barra, 2-quatro-blocos, 3-dica |
| `mexer-blocos` | casa | 0.4.20 (usabilidade): num sticky, o primeiro clique só seleciona e o segundo (sem arrastar) entra na edição; editando, arrastar pela moldura em volta do campo move o bloco e o foco volta ao campo; clicar no vazio fecha a edição; apertar no texto de um bloco não selecionado e arrastar move sem editar; selecionado, cursor de mão no bloco e de texto no texto, 4 cantos e 4 bordas de redimensionar, e puxar o canto aumenta o bloco | 1-editando, 4-alcas |
| `alinhar-texto` | casa | T43.1 (F18b1): seleciona um texto, abre a grade 3×3 da barra, escolhe embaixo à direita; confere o campo `alinhar` no documento, o estilo e a posição real do texto, a célula marcada ao reabrir, Esc, Ctrl+Z e o título do frame | 1-embaixo-direita, 2-frame |
| `escolher-forma` | casa | T43.2 (F18b2): o botão da forma abre a caixa das 7 formas; escolher a elipse arma, desenhar cria `forma` elipse, o botão mostra a elipse; Esc e clique fora fecham sem armar | 1-caixa, 2-elipse |
| `juntar-time` | juntar-time | Fatia 31 (D44), Claude de verdade fechado na confiança ("No, exit", nenhuma mensagem); três cópias reais (git worktree) ligadas a1 → a2 → a3: menu da linha → "Juntar o time" lista c1, c2, c3; c1 entra, c2 (arquivo não salvo) fica de fora, c3 para no conflito com "Pedir ao agente de c3 para resolver"; a c1 fica sem nada a juntar e a c3 mantém o commit | 1-lista, 2-resultado |
| `zoom-de-cima` | demo | D46: clique no t1 e a lousa se afastando pelo "-": com a letra entre 6 e 9 px o t1 (ativo) redesenha nítido e o t2 fica na imagem; abaixo de 6 px o t2 para de desenhar e mostra a capa (nome grande), o t1 não pausa; de volta perto, ninguém pausado | 1-meio, 2-de-cima |
| `cabecalho` | demo | D47: cabeçalho do quadro com ~31 px a 100% (antes ~28), letra Bahnschrift, ⤢ e × com fundo azul e vermelho, borda do quadro 2 px (4 px em cima) | 1-cabecalho |
| `historico` | demo | D48: aba "Histórico" ao lado de "Pastas" lista t1 e t2; o clique no t2 leva a lousa até ele, ampliado (de novo: continua ampliado); fechar o t1 deixa ele no fim, apagado e sem clique; voltar para "Pastas" mostra a árvore como estava | 1-historico, 2-ampliado, 3-fechado |
| `tamanho` | demo | A14: o terminal cabe no recipiente (nada sob a barra de rolagem nem abaixo da borda) com a lousa a 80%; puxar o canto do quadro aumenta e diminui as colunas e o PowerShell concorda (uma linha de `#` da largura dele cabe numa linha só); o × pergunta "Tem certeza que deseja fechar?", Cancelar e Esc mantêm, Fechar fecha; A23: sem escolher o quadro, os quatro cantos existem, a borda direita responde numa faixa de 12 px para fora do quadro e puxar por ela alarga o quadro | 1-normal, 2-maior, 3-pergunta |
| `kanban` | time | Fatia 33 (D52), com `sem-claude`: abrir agentes cria um `KANBAN.md` em app e api com as sete etapas (Pendente a Concluído, com o bloqueio), fora do git (`git check-ignore` acha, `git status` não lista); a árvore mostra os dois; o leitor abre e acompanha sozinho o card criado e depois trocado pelo PowerShell do a1, com emoji e acento inteiros; o campo de papel aparece num agente fora de time ; A22: a caixa "Kanban do projeto" do Novo quadro vem marcada no projeto com kanban (`repos:temKanban`); desmarcada, o agente novo guarda `kanban: false` e nenhum `KANBAN.md` a mais aparece; A24: o botão "kanban" do cabeçalho mostra a escolha (a1 ligado, o novo desligado) e o clique liga e salva; A33: o botão "📱 celular" do a1 liga, salva `celular: true` e o agente reabre | 1-kanban, 2-movido, 3-novo, 4-cabecalho |
| `escrevendo` | time | A16 (D55), com `sem-claude`: o PowerShell do a1 grava `<dados>\agentes\a1.escrita.json` como o gancho `PostToolUse`; o settings do a1 tem o gancho; salvar em `docs/` põe a bolinha (anel parado) na raiz `app`; num `pacotes/web` com `package.json`, a bolinha vai para `pacotes` (fechada) e, aberta, para `web`; uma só; `node_modules` não muda nada | 1-raiz, 2-fechada, 3-projeto |
| `livre` | livre | D65, com `sem-claude`: a conta Pessoal tem pasta livre (a pasta da rodada, que guarda o app e a api); o Novo quadro mostra "✦ Livre" já marcado e sem cópia separada; "Abrir agente" abre na pasta livre, sem o ⚠; o PowerShell grava o gancho `PostToolUse` de leitura no app: o app entra na lateral aberto e marcado e o cabeçalho diz "✦ app"; ler a api não troca; salvar na api troca (e fica salvo) | 1-novo, 2-app, 3-api |
| `compartilhado` | compartilhado | D68: servidor git `--bare` na pasta da rodada, sem rede. Ao abrir, o Mãozinha baixa sozinho a novidade do servidor (skills/nova.md na seção “Compartilhado · Pessoal”); um arquivo novo na cópia vira “Enviar (1)”; o painel lista o arquivo, a frase vai e o commit chega ao servidor; “Atualizar” fala com o servidor; no cartão da Principal, endereço com token recusado e servidor fora do ar dá “Sem conexão (a VPN está ligada?)”; a pasta recusa quadro da Principal | 1-secao, 2-enviar, 3-enviado, 4-cartao |
| `lateral` | demo | A32: "‹" recolhe a lateral numa faixa de 32 px e a lousa ganha a largura; "›" reabre com a pasta "docs" ainda aberta e a lousa na largura de antes; "⏱" reabre no Histórico; Ctrl+K "lateral" alterna; a escolha fica nas preferências do main (`preferencias.json`) | 1-aberta, 2-recolhida |
| `lousa-vazia` | livre | A35 (D75): sem botão "+ Novo quadro"; a lousa sem terminal mostra "Dê duplo clique na tela para abrir um terminal" dentro do ReactFlow; o duplo clique real em cima do recado abre a janela do Novo quadro (Esc fecha); sem botão "+ Nota" (T38.7); com um bloco de texto por cima o recado continua, por baixo do bloco; aberto um terminal pelo duplo clique, ele some. As provas `copias`, `juntar`, `kanban`, `livre` e `pasta-ampla` abrem o Novo quadro pelo duplo clique | 1-vazia, 2-janela, 3-com-bloco, 4-com-quadro |
| `front-fotos` | demo | F0 do front novo (D84): fotografa o que a Proposta C redesenha, para comparar com `docs/discovery/front-novo/proposta-c/referencias/`. A prova só tira foto da janela inteira, então o "quadro de perto" é o quadro ampliado (por último, porque o zoom não volta com Esc). Opção `escuro`: as mesmas fotos no tema escuro (vale depois da F1). O "antes" (0.4.20) fica em `docs/discovery/front-novo/execucao/antes/` | 1-lousa, 2-lateral, 3-paleta, 4-novo-quadro, 5-leitor, 6-quadro-ampliado |
| `preferencias` | demo | Fatia 46 (T46.1 a T46.3), em **duas fases** (cabeçalho `// depois-de-matar:` do roteiro; o `rodar.mjs` faz o resto): fase 1, a primeira abertura cria o `preferencias.json` no main; Ajustes > Agentes > "Mostrar o anel" > Sempre; o rodapé fixo mostra "Tudo salvo" sozinho (sem clicar), o main já tem a escolha, o botão **Salvar** confirma com a hora ("Tudo salvo · HH:MM"), o `localStorage` não é mais usado e fechar os Ajustes não descarta nada. Aí o roteiro deixa `parcial.json` (`prova.parcial`) e o `rodar.mjs` **mata o app à força** (`taskkill /f`, sem fechar direito). Fase 2 (`apoio/preferencias-depois.js`): o app abre de novo na mesma pasta de dados; o arquivo já existia, o anel segue em "Sempre" e o rodapé abre em "Tudo salvo". O `resultado.json` é o da fase 2 e traz a fase 1 em `fase1` (o `ok` vale pelas duas) | 1-salvo (fase 1), 2-reaberto (fase 2) |
| `quadro-site` | demo | CG-D2b (D91): o rodar.mjs sobe um servidor http de Node puro em 127.0.0.1 (`apoio/site-de-prova.mjs`, porta livre) e passa `--site-de-prova=<origem>` ao app; nenhum site de verdade abre. O Novo quadro tem as abas Terminal de IA e Chat de IA (9 cartões 3×3, apelido: chip `pessoal`, "Outro apelido" vira minúscula, "Abrir chat"; trocar de aba não perde a escolha); o quadro de site nasce na lousa (aba do apelido, monograma, título da página no cabeçalho) e a página só aparece com o corpo inteiro na área, sem encostar em flutuante (`data-sobre-lousa`) e sem menu aberto. A view nativa não entra na foto e não recebe o mouse da prova, então os limites se conferem pelo registro do que a tela mandou ao main (`window.__siteRegistro`, de `lousa/sites/chamadasSite.ts`): o retângulo bate com o corpo e com o zoom (0,8), acompanha a lousa arrastada (+40/+30), nada é reenviado parado, some fora da área ("Arraste o quadro para a área livre"), com Ctrl+K, com as Configurações, com o Novo quadro e com a pergunta de fechar, e com zoom abaixo de 0,5 ("Aproxime para usar"). O link para fora da lista: o cenário tira a foto `6-antes-do-link`, o rodar.mjs vê o arquivo e avisa o servidor, e a página clica no link (a CSP da tela só deixa `'self'`; o mouse da prova não chega à view): o cabeçalho diz "Link aberto no navegador" por 4 s e some. Recarregar, dormir (capa "Dormindo · clique para abrir", `dormindo` salvo, nenhum `mostrar`), acordar (reabre a página) e remover (pergunta, some, nada salvo). O rodar.mjs grava `servidor.json` com o que o servidor viu (página pedida 3 vezes, gatilho entregue 1) | 1-novo-chat-claro, 2-novo-chat-escolhido-claro, 3-site-claro, 4-site-escuro, 5-novo-chat-escuro, 6-antes-do-link, 6-link-fora, 7-dormindo |
| `minimapa` | demo | A34: o minimapa fica translúcido (0,3) sem o mouse e firme (1) com ele; o "–" o recolhe numa bolinha, o mapa sai da tela e o clique no lugar dele chega à lousa; a escolha fica no localStorage; a bolinha o traz de volta com o "–" por cima do mapa | 1-translucido, 2-firme, 3-recolhido |
| `atualizar` | atualizar | D69: um instalador de mentira da 9.9.9 com o `pronta.json` certo na pasta de atualização da rodada. Com um `ping` rodando no t1, a barra mostra "9.9.9 pronta" e nada é instalado; quando o ping termina, o app "instala" (na prova, anota o instalador e `/S --force-run` em `instalou.json` em vez de chamar o exe e fechar). O app só confere depois que o roteiro cria `pode-conferir` | 1-aviso |
| `pedir-colegas` | time | Fatia 34 (D56), com `sem-claude`: o settings do a1 libera `mcp__maozinha__criar_colegas` e o `a1.mcp.json` existe; o PowerShell do a1 chama `criar_colegas` com a url e a chave dele; a tela pergunta "Claude 1 quer criar 1 colega" e nada nasce antes do clique; "Criar o colega" cria o quadro ligado ao a1, na mesma conta, com o papel, e a resposta volta; num segundo pedido o Esc recusa; com `paralelo` (A21) a janela pergunta "Ver em quadros" / "Seguir no mesmo terminal" e o colega nasce na mesma pasta com a linha pausada; o ＋ do quadro (A20) abre um terminal livre na mesma pasta, sem linha | 1-pergunta, 2-criado, 3-paralelo, 4-mais |
| `agente-escreve` | agente-escreve | F6 (T42.6, D81), com `sem-claude`: o PowerShell do a1 chama as ferramentas da lousa com a chave do `a1.mcp.json`; o `ler_blocos` vê só o que está ligado ao a1 (não vê o bloco ligado ao a2); o `atualizar_blocos` num bloco do usuário é recusado e nada muda; o `criar_blocos` cria 5 blocos e 4 conectores (3 pedidos + o "criou") e a tela avisa "Claude 1 criou 5 blocos"; o agente corrige o próprio bloco; "Desfazer" tira o lote e deixa os do usuário; o Ctrl+Z traz de volta sem aviso novo | 1-criado, 2-desfeito |
| `medir-agente` | agente | F6 (T42.7), **com Claude de verdade, manda UMA mensagem** ("monte um fluxo de onboarding de um app de tarefas") com um frame vazio ligado ao a1; mede blocos, frames, blocos fora de frame, sobreposições, chamadas de criar/atualizar e se pediu permissão. Não reprova o desenho: o resultado vai para o diário | 1-pedido, 2-desenhado |
| `prontos` | time | A26 (D59), com `ligados sem-claude` (a1 -> a2 no app, a3 no api): avisos pelo `prova.ipc`; o "terminou" sai do "esperando você" e vira a pílula verde com a mãozinha acenando (mesmo com as animações do Windows reduzidas); membro do time não entra e o líder espera o time parar; um pronto leva direto e sai da fila; dois abrem a lista do mais antigo ao mais novo com o projeto e "líder · 2 agentes"; a linha enquadra o quadro | 1-um-pronto, 2-fila, 3-depois |
| `navegar` | demo | R2.7: tenta levar a janela para outro arquivo local, uma pasta de rede e um site; o main recusa as três (`navegação recusada` no registro), a lousa fica e o `window.lousa` segue respondendo | 1-ficou |
| `pasta-ampla` | casa | R2.10: o main diz que a pasta do usuário é ampla e a do projeto não; o Novo quadro mostra o aviso âmbar só na pasta do usuário, com os botões ligados; o terminal comum aberto ali não ganha o ⚠ | 1-aviso, 2-projeto |
| `atalhos` | demo | R2.11: cria pelo terminal duas junções na pasta-demo da rodada; a que leva para fora é recusada ao ler e listar ("Arquivo fora da pasta"), a que aponta para `docs` lista e lê; adicionar pasta com ficha inventada ou com um caminho no lugar da ficha é recusado e a lista de pastas não muda | — |
| `hibernar` | time | R3.13 (D62), com `sem-claude sono-rapido`: o Claude falso termina no a1, que hiberna em ~3 s (capa "Dormindo", `dormindo` salvo, sem xterm); a2 e a3 seguem acordados; Acordar volta o PowerShell, tira o `dormindo` e não dorme de novo | 1-dormindo, 2-acordado |
| `fantasmas` | fantasmas | R3.16: na abertura, c-sumiu, c-vazia e c-trabalho (sem quadro, pasta sumida ou vazia) saem da lista e a c-viva fica; o git esquece os worktrees e a pasta vazia sai; a faixa oferece só `lousa/c-sumiu` e `lousa/c-vazia` (juntadas); depois do Apagar ficam `lousa/c-trabalho` (commit nunca juntado) e `lousa/c-viva` | 1-faixa, 2-depois |
| `repasse` | repasse | Fatia 30 (D43), Claude de verdade fechado na confiança ("No, exit", nenhuma mensagem) e depois o falso `apoio/eco-repasse.mjs` nos dois agentes já ligados a1 → a2: a1 termina 4 vezes seguidas; o a2 recebe 3 repasses com o que o a1 disse e a linha mostra "→ passou para Claude 2"; no quarto a linha pausa no main e diz "Limite de 3 repasses: Continuar?"; o clique retoma e passa (sem abrir o menu); "perguntar" mostra "▶ Passar para Claude 2" e só passa no clique; a2 encerrado: "Claude 2 está fechado" | 1-passou, 2-limite, 3-perguntar, 4-fechado |
| `time` | time | Fatias 28 e 29, **com Claude de verdade** (ok do Sidney em 21/10; "No, exit" na confiança, nenhuma mensagem), ou com a opção `sem-claude` (sem nenhum): bolinhas só nos agentes; soltar a linha no vazio cria colega; a1→a3 recusado (contas), a1→a2 âmbar, a volta recusada; clique na bolinha cria colega na cópia; menu (perguntar, pausar, tracejada); o rótulo também abre o menu; "Abrir o colega numa cópia"; salvo = tela; fechar quadro tira as linhas; papel "Construtor"; com só o PowerShell nada é digitado, nem com "parado" fingido; com o Claude falso (`apoio/eco-time.mjs`, o node copiado como `claude.exe`) parado e sem trabalho, a apresentação NÃO é digitada (D66: vai junto do próximo trabalho) | 1..5 |
| `osc-saida` | agente | Investigação (T29.1): grava o OSC 7501 cru do `claude.exe` na confiança da pasta e depois do "No, exit". Em 21/10: só a pergunta `?`, nenhum estado | — |

**Desenho do terminal nas provas (T15.2):** o app usa o desenho WebGL, que não deixa o texto
no HTML. Por isso, numa rodada de prova, o main abre a tela com `?desenho=dom` e os terminais
ficam no desenho normal, que os cenários sabem ler (`.xterm-rows`). Só a opção `webgl` liga o
WebGL na rodada. Cada terminal diz o seu desenho em `.terminal[data-desenho="webgl"|"dom"]`.

Todo cenário devolve `"ok": true` quando tudo o que ele prova deu certo; o resto do
`resultado.json` mostra cada valor, para achar o que falhou.

Resultado de referência (19/10/2026, `desempenho acumular`): versão anterior ao D17 = eco
mediana 86 ms, pior 245 ms, tela travada 20,9 s em ~35 s; depois = 20 a 23 ms, nenhuma
travada.

**Estados** (`estados.mjs`):

- `demo`: dois terminais comuns na `pasta-demo`, um com a conta Principal e outro com a
  Pessoal, sem login.
- `casa`: a sua pasta de usuário salva na lateral, só para leitura, mais os dois
  terminais.
- `git`: dois repositórios git novos, `app` e `api`, criados na saída da rodada, com
  identidade própria e `core.autocrlf false`. Há três terminais: `q1` e `q3` em app e
  `q2` em api, longe, fora da tela. O `app` traz `docs/plano/fatia-12.md` e o mesmo nome
  dentro de `node_modules` (ignorado). Os dois nascem limpos, porque o Juntar recusa
  qualquer alteração pendente.
- `fantasmas`: o `app` do `git` (com `q1`) e quatro cópias git de verdade na lista: `c-sumiu`
  (pasta apagada), `c-vazia` (pasta esvaziada), `c-viva` (normal) e `c-trabalho` (pasta
  apagada, com um commit nunca juntado). R3.16.
- `agente`: **um agente de verdade** (`a1`, `claude.exe` da conta Pessoal) na cópia da
  `pasta-demo`. A pasta é nova, então o Claude pergunta se confia nela, com a seta em "No,
  exit"; o cenário leva a seta ao "Yes".

**Cuidados:**

- `fatia8` e `colar-e-reabrir` usam a área de transferência do PC e devolvem o **texto**
  que estava nela. Uma imagem copiada se perde.
- `desempenho` faz a Lousa vigiar a raiz da sua pasta de usuário, só para leitura.

## Escrever um cenário novo

Um arquivo `cenarios/<nome>.js`:

- **Primeira linha:** `// estado: demo` ou `// estado: casa`.
- **Corpo:** `;(async () => { ...; return resultado })()`.
- **Onde roda:** dentro da tela, com `window.lousa`, `document` e o `prova`, que o smoke
  injeta (`src/main/cenario.ts`).

| `prova.` | Faz |
|---|---|
| `dados.pastaDemo`, `dados.apoio`, `dados.opcoes` | Caminhos desta rodada e as opções da linha de comando |
| `espera(ms)` | Espera |
| `foto(nome)` | O main fotografa a janela em `<saida>/<nome>.png` |
| `eventos([...])` | O main manda teclas e mouse de verdade (`sendInputEvent`): `{ type: 'keyDown', keyCode: 'V', modifiers: ['control'] }`, `{ type: 'mouseDown', x, y, button, clickCount }` |
| `ipc(canal, dados)` | O main manda um evento para a tela, como se viesse dele (ex.: `arquivos:mudou`) |
| `imagemNaArea()` | O main põe um print de 1 ponto na área de transferência (a tela só copia texto) |
| `links-terminal` | demo | Fatia 50 (D104): cliques apressados em nomes de arquivo com a tela redesenhada a cada 50 ms (com pasta, solto, com espaço, acento, de outro projeto) |
| `fluidez` (opções `brilho seis`) | demo | Fatia 50: tempo da troca seta/mão e do arraste com terminais trabalhando; a janela escondida não mede a placa de vídeo |
| `preparo` | preparo | Fatia 51 (D105), **Claude e Codex de verdade**, sem mensagem: tela de preparo, confiança da pasta respondida sozinha, comando fora da tela, rascunho guardado |
| `setas-livres` | casa | Fatia 49 (D106), opção `escuro`: religar a ponta guardando cor e rótulo, Ctrl+Z, Esc no meio do arraste, prender num lado, soltar no vazio, mesmo bloco só avisa, curvar e a curva acompanhar o bloco, "Endireitar", ferramenta Seta solta e grudada, arrastar a seta solta inteira; repete o religar com a lousa afastada e aproximada (alça sempre com 14 px na tela) | 1-escolhida, 2-destino-aceso, 3-dobrada, 4-estilos, 5-afastado, 6-perto |
| `planejar` | casa | Fatia 52 (D107), opção `escuro`: as 16 formas, letra e negrito em blocos diferentes juntos, um Ctrl+Z por mudança, forma sem fundo, alinhar e distribuir, guia que gruda ao arrastar, linha pontilhada e letra do rótulo | 1-formas, 2-letra, 3-arrumar, 4-guia, 5-seta |
| `esquema` | casa | Fatia 53 (D109), opção `escuro`: organizar para a direita e em mapa, Tab/Enter/Esc/Ctrl+seta, letras de ferramenta e "?", o "+" da seta, trocar o tipo, lista copiada que vira esquema | 1-menu-organizar a 9-esquema |
| `esquema-arrumar` | casa | Fatia 53 (D109), opção `escuro`: letra que cabe, etiqueta, grupo, trava, pontas, seta repetida, pincel, ramo recolhido, busca, frame em PNG (copiar e baixar) e apresentar | 1-travado a 9-palco-2, Entrega.png |
| `planejar-massa` | casa | Fatia 55 (D118), opção `escuro`: num fluxo que volta ao começo, um clique esconde o que está à frente, cada clique solta um, dois escondem tudo; seta solta no vazio com o menu; título do frame livre da barra, escrito e apagado; contorno; todas as setas e contornos com Ctrl+A | 1..10 |
| `ambiente` | casa | Fatia 54 (D110), opção `escuro`: Ajustes › Meu espaço, só três de planejamento, tela limpa pelo olho do mapa, esconder tudo e voltar pelo mapa, Ctrl+vírgula e Ctrl+K | 1-tudo a 6-so-a-bolinha |
| `painel-ir` (opções `sem-claude dormindo`, e `escuro`) | time | D111: o clique em qualquer parte do cartão do painel da ilha leva ao quadro, nas três colunas; quem dorme segue dormindo | uma por coluna e a2-chegou |
| `dormir` (opções `sem-claude`, e `escuro`) | time | D112: a lua põe para dormir; agente parado sem pergunta, com pergunta aberta e terminal comum perguntam antes (Cancelar não mexe); o programa do terminal (`apoio/pulso.mjs`) para de escrever; a gaveta sabe na hora; Acordar volta | 1-lua, 2-pergunta-agente, 3-pergunta-terminal, 4-dormindo |
| `dormir-vivo` | preparo | D112, **Claude e Codex de verdade, uma mensagem curta em cada**: dormem no meio da tarefa e voltam na mesma conversa, sem recomeçar | 1-trabalhando, 2-dormindo, 3-acordado |
| `arquivos-ver` (opção `escuro`) | demo | D116: HTML roda no leitor e não alcança a ponte, a tela, o `.env` nem JSON; travado, o app segue; JSON em árvore, CSV em tabela, imagem e código com cor. Usa `apoio/arquivos-ver` e `prova.clique` (o clique que chega à página isolada) | 1-pagina a 7-codigo |
| `uma-caixa` (opção `escuro`) | contrato | D114, **Claude de verdade, nada enviado**: não há segunda caixa; a mensagem pronta vai para a caixa do Claude sem Enter, com o teclado nela | 1-parado, 2-na-caixa |
| `barra-recolhe` (opção `escuro`) | casa | D113: a barra vira setinha, abre com o mouse e com o foco, segura com a caixa da forma ou a gaveta abertas, recolhe ao sair e some na tela limpa | 1-ajustes, 2-setinha, 3-aberta, 4-gaveta |
| `ambiente-custo` (opções `brilho seis`) | casa | Fatia 54: seis pares alternados, tudo na tela contra tela limpa (zoom, avisos chegando, elementos, animações); não mede a placa de vídeo |
| `menu-solto` (opção `sem-claude`) | codex | D108: os menus do cabeçalho abrem junto do botão, fecham ao arrastar a lousa, ao girar a roda e ao mover o quadro, e sobem perto do rodapé |
| `codex-rascunho` | codex | D108, **Codex de verdade**, sem mensagem (só o `/compact`): compactar com texto na caixa e o rascunho voltar, também uma colagem grande |

O que já ensinou a escrever cenário:

- **Linha quebrada:** o terminal quebra linhas longas, e o espaço no fim de uma linha
  quebrada some do texto da tela. Compare sem espaços.
- **Depois de Reabrir ou remontar:** o prompt antigo continua na tela. Espere a barra
  sumir **e** um prompt novo.
- **Botão direito:** o clique injetado pelo main não gera `contextmenu`. Dispare o evento
  na `.xterm-screen`.
- **Fotos:** saem sem animação (o smoke liga "reduzir movimento"), e cada foto é tirada
  duas vezes, porque a primeira às vezes vem com a tela anterior.
- **Conferir o disco ou o git:** a tela não lê arquivos. Pergunte a um terminal do
  cenário com `perguntar(id, expressão)` (ver `copias.js`): a resposta vem entre marcas
  `<R1>…</R1>`, montadas com concatenação para não casar com o eco do comando. Depois de
  mandar um comando, pergunte `'pronto'` **no mesmo terminal** antes de conferir em outro:
  é isso que garante que o comando terminou.
- **Campo de texto do React:** mude o valor pelo setter nativo e dispare `input` (ver
  `preencher`). Tecla injetada sem `{ type: 'char' }` não escreve nada: Shift+Enter só
  quebra a linha com o `char`.
- **Ctrl+clique para selecionar:** o React Flow só soma a seleção se receber um `keyDown`
  de `Control` antes do clique.
- **Classes que mudam:** quando a tela muda um nome de classe (`.selo-agente`,
  `.quadro-encerrado`, `.topo-chamadas`...), o cenário que usa esse nome precisa ser
  atualizado junto.

## Apoio

| Arquivo | Para quê |
|---|---|
| `apoio/falso-claude.mjs` | "Claude falso": fala o OSC 7501 igual ao `claude.exe` 2.1.295+ (pergunta, trabalhando, pedindo permissão, terminou) e espera um `s` para seguir. Sem conta nem rede |
| `apoio/abrir-e-fechar.mjs` | App de verdade (sem smoke): abre, fecha como o X e mostra `janela.json` e o registro do dia (T8.6, T8.7). Rode 2 ou 3 vezes com a mesma pasta |
| `apoio/medir-vigia.mjs` | Quanto um vigia recursivo de uma pasta receberia: avisos por segundo, caminhos diferentes, erros EPERM (D17) |
| `apoio/medir-historico.mjs` | Custo de guardar o histórico do terminal: copiar sempre × em pedaços (D17) |
| `apoio/conpty-osc/pai.mjs` + `filho.mjs` | Prova do ConPTY (D16): a resposta crua ao OSC 7501 some e a resposta em teclas `win32-input-mode` chega. Roda com `ELECTRON_RUN_AS_NODE=1` e `node_modules\electron\dist\electron.exe` (o node-pty do projeto é o do Electron) |
| `apoio/print-claude.mjs <pasta-vazia> <imagem.png>` | Prova da T16.0, **com Claude de verdade** (conta Pessoal; pede o ok do Sidney). Abre o `claude.exe` num ConPTY, escolhe "Yes" na confiança da pasta e tenta quatro jeitos de anexar um print, sem mandar mensagem. Usa a área de transferência e devolve o texto que estava nela. `SAIDA_TEXTO=<arquivo>` guarda a tela, com e-mail mascarado. Roda como o `conpty-osc` |
| `apoio/esforco-claude.mjs <pasta-confiada> <modo>` | Engenharia reversa da D70, **com Claude de verdade** (conta Pessoal; os modos que mandam mensagem mandam uma curta). Modos: `arquivo` (reescrever o `--settings` não muda o esforço), `comando` (`/effort high` vale e grava `modelSettings` na conta), `trabalhando`, `seletor` (as teclas do seletor), `sessao` (`s` = só nesta sessão, trabalhando), `modelo` (o seletor do `/model`, sem escolher) e `rascunho` (a sequência da Lousa com rascunho na caixa). Devolve o `settings.json` da conta se ele mudar. Roda como o `status-claude` |
| `apoio/celular-claude.mjs <pasta-confiada> <modo>` | Engenharia reversa da D71 (A33), **com Claude de verdade** (conta Pessoal) e o log de depuração dele: `abrir` (`--remote-control <nome>` conecta sozinho, sem mensagem), `comando` (`/remote-control` digitado pergunta antes de ligar, sem mensagem) e `retomar` (a linha do Mãozinha, `--remote-control <nome> --resume <id>`; manda UMA mensagem curta para a conversa existir). Roda como o `esforco-claude` |
| `apoio/eco-print.mjs` | No lugar do Claude, no cenário `print`: diz o que o terminal recebeu (`IMAGEM OK` para ESC v, `CTRL-V CRU`, `COLADO=...` para o colar marcado). Sai com `q` |

A `pasta-demo` guarda o `.git` e o `node_modules` como `_git` e `_node_modules`, porque o
git não aceita guardar os dois. O `rodar.mjs` devolve os nomes certos na cópia de cada
rodada.
