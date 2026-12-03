# Lousa de planejamento no Mãozinha: discovery e plano técnico (03/12/2026)

Pedido do Sidney: transformar a lousa num espaço de planejamento estilo Miro/Mural (formas, textos, cores, setas,
frames, biblioteca de no mínimo 10 templates editáveis), em que qualquer bloco ou seleção de blocos pode ser ligado
a um agente que lê o que está escrito, e um bloco de texto pode abrir um terminal integrado. Decidir o destino da
nota que envia ao Claude. **Critério de sucesso: só discovery e plano técnico, sem implementar.**

**Status (03/12/2026): plano aprovado pelo Sidney, guardado para implementar.** Os cinco pedidos novos sobre o protótipo e as respostas estão em `05-decisoes-do-sidney.md`.

Este arquivo é a síntese do líder. O detalhe está nos quatro arquivos ao lado:

| Arquivo | Quem fez | O quê |
|---|---|---|
| `01-referencias.md` | Pesquisador (Sonnet, web) | Ferramentas comuns a Miro, Mural, FigJam, tldraw, Excalidraw e Obsidian Canvas; 14 templates candidatos com fontes; como cada ferramenta liga IA a blocos; licenças das bibliotecas de canvas |
| `02-codigo-atual.md` | Mapeador (Sonnet) | O que o código de hoje oferece e o que briga com a ideia, sempre com caminho:linha |
| `03-arquitetura.md` | Arquiteto (Opus, `system-architect`) | Motor do canvas, tipos, onde os dados moram, ponte bloco↔agente, desempenho, segurança, 6 fatias, rascunho D73 a D82 |
| `04-experiencia.md` + `prototipo.html` | Designer (Opus, `ux-ui-designer`) | Barra de ferramentas, interações, gesto de IA, os 12 templates com o texto inicial, destino da nota; protótipo navegável (abra no navegador; `?biblioteca=1` já abre a biblioteca) |

O líder conferiu cada entrega no código ou na tela (seção 7).

## 1. Veredito

**Viável, no motor que o app já usa (React Flow 12.12), em 6 fatias.** A primeira fatia é de medição: sem ela,
nenhum número de desempenho é promessa. Não recomendo trocar de motor:

- **tldraw:** exige chave paga em produção (sem ela, o editor para após 5 s), prevê coleta de dados de uso e não
  documenta Electron.
- **Excalidraw:** é MIT, mas desenha num `<canvas>` e não aceita um terminal xterm dentro dele.
- **React Flow 13:** existe, mas a versão do projeto é fixa, e o plano não precisa dela.

## 2. Furos no pedido (crítica antes do plano)

1. **"Qualquer bloco ligado a um agente" tem duas metades com custos muito diferentes.**
   - **O agente LER os blocos é barato e vale para Claude e Codex.** A seleção vira texto organizado (markdown com as
     posições relativas e as ligações) e é digitada no terminal, do jeito que o Mãozinha já digita hoje. Fatia F4.
   - **O agente ESCREVER na lousa** (criar stickies com a resposta, como no protótipo) exige ferramenta MCP nova, e
     **o Codex não tem MCP** (`alvo.ts:42`). Essa metade é a mais cara e a mais frágil a cada versão do Claude.
     Fatia F6, a última.
   - Até a F6, **a resposta fica no terminal**, não vira bloco. O protótipo mostra o fim da F6, não a V1.
2. **A nota atual não tem sinal de uso:** um commit único e o item 64 do roteiro nunca marcado. Isso vale de alerta
   para a feature inteira. Se o "selecionar e mandar" já existia na nota e não pegou, o que muda agora é o ganho
   visual (cores, setas, templates), não o gesto. Por isso o plano entrega a ponte de leitura (F4) antes da escrita
   (F6), e a F6 só começa se a F4 virar uso real.
3. **Alternativa que não foi pedida, mas existe:** o Miro tem conector MCP. Dava para planejar no Miro e o agente ler
   de lá. Construir aqui vale pelo que o Miro não dá:
   - os blocos ao lado dos terminais, na mesma tela;
   - tudo local e offline;
   - sem assinatura;
   - a seta do bloco até o agente.

   Se esses quatro pontos não pesam para você, integrar com o Miro sai muito mais barato.
4. **Ninguém mediu quantos nós a lousa aguenta.** A prova `desempenho` usa poucos terminais. As metas do arquiteto
   (300 blocos e 6 terminais fluidos) são metas, não números medidos. A F1 mede antes de prometer.
5. **Três peças do código de hoje brigam com blocos:**
   - `main/lousa/layout.ts:10-11` exige caixa mínima de 50×50 e ignora ids que não são quadro ou nota: um bloco
     nunca salvaria a posição.
   - A `Ligacao` só existe entre quadros (`esquema.ts`, `semPontasSoltas`).
   - Soltar uma linha no vazio cria um colega (`useLigacoes.ts`).

   Por isso os blocos ganham arquivo, conectores e canais próprios, em vez de remendar os de hoje.
6. **Atalhos de uma letra (V, T, S...) roubariam o que se digita no terminal.** Ficam para depois (F7). Quando
   vierem, valem só com o foco na lousa e com prova automática.

## 3. Decisões propostas (viram D73 a D82 quando você aprovar)

| Tema | Proposta | Por quê |
|---|---|---|
| Motor | Blocos são novos tipos de nó e conectores são novos tipos de linha no React Flow 12.12 | O terminal já é um nó; licença MIT; sem dependência nova |
| Onde moram | `blocos.json` próprio, com o main dono e gravação assíncrona agrupada | O armazém relê e regrava o `estado.json` inteiro, de forma síncrona, a cada operação; subir a versão dele faria um app antigo abrir a lousa vazia (`esquema.ts:130`) |
| Tipos | Bloco = sticky, forma (7), texto, frame; Conector separado da Ligacao, com ponta em bloco ou quadro | Seta com ponta solta e desenho à mão livre ficam fora da V1 |
| Frame | Por geometria (o que está dentro do retângulo), não por `parentId`; mover leva os blocos, nunca os terminais | Mover um terminal sem querer é pior que não mover |
| Desfazer | Operações inversas numa pilha da tela; o que o agente cria é um lote que se desfaz num passo | Hoje não há desfazer nenhum |
| Nota (D34) | **Vira bloco de texto**, sem perder as notas existentes; o "➤ Mandar" e o "+ Nota" saem | Os dois colegas concordaram: o defeito é mandar para um alvo invisível, e isso vira a seta até o terminal |
| Ponte V1 | Mandar a seleção por digitação (Claude e Codex): contexto = seleção + frame + um salto de seta; teto de 60 blocos e 12 mil letras | Funciona com as duas contas e não muda o contrato com o Claude |
| Abrir terminal do bloco | Cria um quadro de agente ligado ao bloco por seta, já com o texto como primeira tarefa; a janela de novo quadro abre com conta e pasta sugeridas para você confirmar | O main continua decidindo a conta e a pasta |
| Escrita do agente | F6: MCP só para Claude, só nos blocos ligados ao quadro dele, só criando, num lote desfazível | Isolamento: um agente não vê blocos que não estão ligados a ele |

## 4. Biblioteca: 12 templates

São os 12 do designer, cada um com o texto inicial em português e duas perguntas prontas para o agente (detalhe e
desenho de cada um em `04-experiencia.md`, seção 4):

1. Kanban
2. Fluxo (mapeamento)
3. Brainstorm
4. Mapa de jornada
5. Retrospectiva Barco
6. Roadmap
7. Matriz esforço × impacto
8. Mapa de histórias
9. Arquitetura simples
10. Mapa mental
11. Plano de feature
12. Painel de status

O arquiteto trocava o painel de status por "decisão rápida". Fiquei com o painel, porque você pediu painéis.

## 5. Fatias e o time de cada uma

No máximo 4 colegas por fatia. A ordem é a do time de skills. Uma fatia por conversa.

| Fatia | O que você vê funcionando | Time | Gate |
|---|---|---|---|
| **F1 · Espinha e medição** | Criar sticky, forma e texto pelo Ctrl+K, arrastar, redimensionar, editar, fechar e reabrir: tudo volta. Prova `blocos-300` mede 300 e 1000 blocos com 6 terminais | system-architect → dev-product-builder → qa-engineer | Se a medição reprovar, o plano B (desenhar só o que está na tela) entra antes da F2 |
| **F2 · Edição estilo Miro + fim da nota** | 7 formas, paleta de cores, barra da seleção, copiar/colar, Ctrl+Z/Y; notas antigas viram blocos de texto | ux-ui-designer → dev-product-builder → qa-engineer | Seu "sim" na pergunta 1 |
| **F3 · Conectores e frames** | Seta de bloco a bloco e de bloco a qualquer quadro, com rótulo e cor; frame que leva o que está dentro | dev-product-builder → qa-engineer | A prova `juntar-time` continua verde (ligar agentes segue criando time) |
| **F4 · Bloco → agente** | Selecionar blocos e clicar em "Mandar para agente"; "Abrir agente" num bloco nasce ligado e já com a tarefa; Claude e Codex | dev-product-builder → security-reviewer (agent) → qa-engineer | A prova real `contrato-claude` mostra que uma colagem longa chega inteira |
| **F5 · Biblioteca de 12 templates** | Painel "Templates"; clicar insere no centro da vista, tudo editável; Ctrl+Z desfaz o template inteiro | ux-ui-designer → dev-product-builder → qa-engineer | Seu ok no visual (o protótipo já é a base) |
| **F6 · Agente escreve na lousa** | O agente ligado a um frame responde criando stickies ligados a ele; aviso "criou N blocos · Desfazer" | system-architect → dev-product-builder → security-reviewer (agent) → test-coverage-auditor | Só se a F4 virar uso real (pergunta 4) |

Depois (F7, sem plano agora): atalhos de uma letra, seta solta, salvar seleção como template, imagem, mão livre,
várias lousas.

Cada fatia vira um arquivo em `docs/plano/` quando for a vez dela, com arquivos, testes e "pronto quando" (o rascunho
está em `03-arquitetura.md`, seção 6).

## 6. Segurança

- **Falha que já existe hoje, independente da lousa:** `src/shared/digitar.ts` (`montarEnvio`) não tira caracteres
  de controle.
  - **O que acontece:** um texto com `ESC[201~` fecha a colagem antes da hora, e o resto chega ao Claude como teclas
    soltas, inclusive um Enter, que pode até responder a uma pergunta de permissão.
  - **Quem passa por esse caminho:** o repasse entre agentes. Então um texto que um agente leu de um repositório
    pode virar teclas no terminal de outro.
  - **Correção:** pequena, tirar os caracteres de controle e manter `\n` e `\t`, com teste.
  - **Recomendação:** corrigir já, separado desta frente (pergunta 2).
- **O conteúdo de um bloco vira prompt.**
  - Templates não podem trazer texto dirigido ao agente; o teste da F5 barra isso.
  - O markdown segue com `html: false`.
- **Isolamento entre contas:** o agente só lê o que está ligado a ele por seta, e na F6 a ferramenta MCP devolve
  apenas esses blocos. Um agente de outra conta, na mesma lousa, não vê o resto.

## 7. O que o líder conferiu (e o que ficou fraco)

**Conferido no código:**
- Caixa mínima de 50×50 em `layout.ts`.
- Ligação descartada quando a ponta não é quadro (`esquema.ts`).
- Permissões das ferramentas MCP em `FERRAMENTAS_NO_CLAUDE`.
- Versão fixa 2 no `lerTolerante`.
- A falha do `digitar.ts`.

**Conferido na tela:** o protótipo, no Chrome sem janela. A primeira versão tinha os blocos desenhados por cima do
painel de templates; o designer corrigiu, e os dois prints novos estão limpos.

**Ficou fraco:**
- Nenhum número de desempenho foi medido (a F1 existe por isso).
- Ninguém verificou como Claude e Codex recebem uma colagem de 12 mil letras.
- Os tetos (2000 blocos, 60 por envio, 12 mil letras) são escolha, não medição.
- Os cliques do protótipo (laço, conectar, arrastar no frame) não foram testados com clique de verdade, só os prints.
- Na pesquisa, não foram confirmados os atalhos do Excalidraw e do FigJam nem a condição da licença hobby do tldraw.
- A escolha "arrastar no vazio move a vista" é palpite, sem teste com usuário.

**Custo aproximado do discovery:** 4 colegas, cerca de 600 mil tokens de subagente: pesquisa 96 mil, mapa 183 mil,
arquitetura 123 mil, experiência 194 mil, já com a correção do protótipo.

## 8. Perguntas para o Sidney (respondidas em 03/12/2026: sim, sim, construir aqui, sim, adorou; ver `05-decisoes-do-sidney.md`)

1. **Aposentar a nota e transformá-la em bloco de texto** (as suas notas continuam, com o mesmo texto e lugar)?
   Recomendo sim.
2. **Corrigir já a falha do `digitar.ts`**, numa tarefa pequena separada desta frente? Recomendo sim: ela vale para o
   repasse entre agentes hoje.
3. **Construir aqui ou integrar com o Miro?** Recomendo construir só se pesar ter os blocos ao lado dos terminais,
   local e sem assinatura. Senão, o conector do Miro sai mais barato.
4. **O agente escrever na lousa (F6, só Claude) fica para depois da F4 ser usada de verdade?** Recomendo sim: é a
   parte mais cara e a que mais quebra com atualização do Claude.
5. **A lista dos 12 templates serve, e o protótipo agrada?** Recomendo abrir o `prototipo.html` e mexer antes de
   responder. Se faltar algum do seu dia a dia, ele entra no lugar do menos usado.
