# Espaço de planejamento no Mãozinha: referências de mercado

Data da pesquisa: 03/12/2026. Escopo: só leitura de fontes públicas; nada foi alterado no código.

Legenda de confiança: **[F]** confirmado numa página oficial lida agora; **[S]** vindo de resumo de busca, não lido na página; **[M]** conhecimento prévio meu, não confirmado nesta pesquisa; **[?]** não encontrei.

---

## 1. Conjunto mínimo de ferramentas e atalhos

### 1.1 Atalhos confirmados

| Ferramenta | Miro | FigJam | tldraw | Excalidraw |
|---|---|---|---|---|
| Selecionar | V [F] | [?] | V [F] | V ou 1 [M] |
| Mão (pan) | H [F] | [?] | H [F] | H [M] |
| Sticky / nota | N [F] | S [S] | N [F] | não tem sticky nativo [M] |
| Forma | S [F] | R (quadrado), O (elipse) [S] | R (retângulo), O (elipse) [F] | R, D (losango), O [M] |
| Conector / seta | L [F] (C é comentário) | X (em cotovelo), L (reto) [S] | A (seta), L (linha) [F] | A, L [M] |
| Texto | T [F] | [?] | T [F] | T [M] |
| Caneta | P [F] | [?] | D (também B, X) [F] | P [M] |
| Frame / seção | F [F] | Shift+S [S] | F [F] | não tem frame equivalente a seção com nome [M] |
| Borracha | [?] | [?] | E [F] | E [M] |

Notas:
- Miro: https://miro.com/shortcuts/ [F]. Atenção: a busca sugeriu "C = conector", o que está **errado** para o Miro; C é comentário.
- FigJam: a página oficial de atalhos (https://help.figma.com/hc/en-us/articles/360040328653-Keyboard-shortcuts-for-FigJam) não lista atalhos de ferramenta no texto que consegui ler; os valores acima vêm de resumos de busca de artigos da central de ajuda. Também: Ctrl/Cmd+Enter cria forma já conectada com texto ativo [S]; Ctrl+Shift+? abre o painel de atalhos [F].
- tldraw: lido do código-fonte em https://github.com/tldraw/tldraw/blob/main/packages/tldraw/src/lib/ui/hooks/useTools.tsx [F].
- Excalidraw: **não confirmei** em fonte nesta sessão. A coluna é memória minha. O README confirma só que Ctrl/Cmd+setas criam o próximo nó num fluxograma e que existe paleta de comandos: https://github.com/excalidraw/excalidraw/blob/master/README.md [F].
- Obsidian Canvas: não pesquisei atalhos de ferramenta. O modelo dele é mais enxuto: cartão de texto, nota/arquivo, link web, grupo e aresta; formato aberto em https://jsoncanvas.org/spec/1.0/ [F].

### 1.2 O que é comum a todos (o núcleo)

Convergência real entre Miro, FigJam, tldraw e Excalidraw, e parcial no Obsidian Canvas:

| # | Ferramenta | Em todos? | V1? |
|---|---|---|---|
| 1 | Selecionar (clique, seleção por caixa, shift) | sim | essencial |
| 2 | Mão / pan + zoom (espaço+arrastar, roda) | sim | essencial (React Flow já dá) |
| 3 | Texto solto | sim | essencial |
| 4 | Sticky note com cor | Miro, FigJam, tldraw sim; Excalidraw não; Obsidian usa "cartão" colorido | essencial |
| 5 | Formas básicas (retângulo, elipse, losango) com texto dentro | sim | essencial |
| 6 | Conector/seta presa a blocos, com rótulo | sim | essencial |
| 7 | Frame / seção / grupo nomeado que carrega os filhos | Miro, FigJam, tldraw sim; Obsidian "group" | essencial (é a base dos templates) |
| 8 | Cor de preenchimento e de borda por paleta | sim | essencial |
| 9 | Desfazer/refazer, copiar/colar/duplicar, apagar, alinhar | sim | essencial |
| 10 | Caneta livre | sim | **luxo** na V1 |
| 11 | Borracha, laser, carimbos, votação, comentários, cursores multiusuário, timer | variam | **luxo** |
| 12 | Imagem/mídia, embed, tabela | quase todos | luxo (imagem talvez V1.5) |
| 13 | Biblioteca de templates e inserção por clique | Miro, Mural, FigJam sim | essencial para o pedido do dono |

Crítica: para o Mãozinha, caneta livre custa muito (pontos, suavização, hit-test) e pouco agrega a quem planeja software. Colaboração em tempo real, cursores e votação são irrelevantes (app local, um dono). O que importa é: sticky, forma, texto, conector, frame, cor, e a ligação com agente.

### 1.3 Fontes desta seção
- https://miro.com/shortcuts/
- https://github.com/tldraw/tldraw/blob/main/packages/tldraw/src/lib/ui/hooks/useTools.tsx
- https://help.figma.com/hc/en-us/articles/360040328653-Keyboard-shortcuts-for-FigJam
- https://jsoncanvas.org/spec/1.0/
- https://github.com/excalidraw/excalidraw/blob/master/README.md

---

## 2. Templates mais usados e candidatos para a biblioteca

### 2.1 O que a evidência diz de "mais usados"

Miro (única galeria com contagem de usos): https://miro.com/templates/popular/ [F], primeira página de 152, lida em 03/12/2026. Topo e itens relevantes:

| Template (Miro) | Usos | Likes |
|---|---|---|
| Sailboat Retrospective | 49 mil | 2,2 mil |
| Fishbone Diagram | 13 mil | 74 |
| Lightning Decision Jam | 12 mil | 1,2 mil |
| Design Sprint (Jake Knapp) | 11 mil | 926 |
| Lean Inception Workshop | 11 mil | 940 |
| Project - Timeline & Key Infos | 8,8 mil | 873 |
| Hot Air Balloon / Festival / Retro Man Retrospective | 8,2 a 8,7 mil cada | 369 a 701 |
| Timeline Design | 8,2 mil | 936 |
| Strategic Planning Board | 8,1 mil | 1,6 mil |
| Customer Journey Map | 8 mil | 386 |
| Product Vision Canvas | 7,3 mil | 1,1 mil |
| Starfish Retrospective | 6,6 mil | 289 |
| Empathy Map Canvas | 6,1 mil | 261 |
| Service Blueprint | 5,8 mil | 1,3 mil |

Leitura crítica: o ranking do Miro é inflado por quebra-gelo, jogos e workshops de facilitação (Emotions Wheel, Finding Waldo, Stinky Fish, bracket da Copa 2026). **Retrospectiva domina** (6 das 36 primeiras linhas), seguida de jornada, timeline e fluxo de decisão. Kanban, matriz 2x2 e user story map **não aparecem** no topo; estão no catálogo por categoria (resumo de busca, [S]), ou seja, a escolha deles para o Mãozinha vem de utilidade, não de popularidade.

Mural: não achei ranking de "mais usados" com números [?]. A categoria Agile (https://www.mural.co/template-categories/agile [F]) lista: Start/Stop/Continue, Sprint planning, Kanban board, Sprint review, Daily standup, Retrospective, Sailboat retrospective, Backlog refinement, Async retrospective, Intro to agile and scrum, Retrospective radar, Sprint retrospective. Existe também User Story Map no Mural (resumo de busca [S]).

FigJam: não achei ranking com contagem [?]. A página "favoritos" (https://www.figma.com/templates/favorites/) deu 403; só vi, por resumo de busca [S], wireframe kits, planejamento trimestral, mind maps, swimlanes, start-stop-continue e kickoff. Listas de terceiros (SnackNation, Innovation Training) são curadoria editorial, não uso.

### 2.2 Candidatos para a biblioteca (14)

"Blocos" = o que o template instancia com as primitivas da seção 1. Utilidade vem de raciocínio meu, não de fonte, salvo onde indicado.

| # | Template | Para quê | Blocos que o compõem | Por que serve a quem desenvolve com IA |
|---|---|---|---|---|
| 1 | **Kanban** (A fazer / Fazendo / Feito) | Acompanhar trabalho | 3 frames-coluna com cabeçalho + 6 stickies de exemplo | Mapeia direto a colunas da imagem de referência (Tasks). Selecionar a coluna "A fazer" e mandar o agente executar um por vez |
| 2 | **Mapa de jornada** | Etapas, ações, dores e oportunidades do usuário | Linha de 5 frames-etapa, 3 faixas horizontais (ação, emoção, ideia), stickies, conectores | Agente pesquisa dores e propõe oportunidades a partir das células preenchidas. Popular: Customer Journey Map, 8 mil usos no Miro |
| 3 | **Fluxo / Mapping** (cartões ligados por curvas) | Processo e dependências | 6 a 8 formas (início, processo, decisão, fim) + conectores com rótulo | É a outra metade da imagem de referência. Agente lê o grafo e aponta etapa sem saída ou sem dono |
| 4 | **Brainstorm** | Gerar e agrupar ideias | 1 sticky central de pergunta + frame "ideias" com 8 stickies coloridos + frame "agrupar" | O caso de ouro de IA: agrupar por tema, completar ideias (padrão do Miro e FigJam, seção 3) |
| 5 | **Retrospectiva Sailboat** | Vento, âncora, rochas, ilha | 4 frames nomeados + stickies | Mais usada do Miro (49 mil). Agente resume padrões e transforma "âncoras" em tarefas |
| 6 | **Retrospectiva Start/Stop/Continue** | Retro simples | 3 frames-coluna | Versão mínima da retro; no Mural e FigJam |
| 7 | **Roadmap / linha do tempo** | Entregas por trimestre ou sprint | Eixo horizontal + 4 frames-período + 2 raias (produto, técnico) + cartões | Agente estima e reordena; ligação a tarefas do kanban |
| 8 | **Matriz 2x2 (esforço x impacto)** | Priorizar | Frame grande com 2 linhas guia, 4 rótulos de quadrante, eixos nomeados, 6 stickies soltos | Agente lê a **posição** dos stickies (quadrante) para ordenar o backlog. Só faz sentido se a IA enxergar coordenadas, ver 3.4 |
| 9 | **User story map** | Backbone de atividades e fatias de release | Linha de epics (topo), colunas de stories embaixo, 2 a 3 linhas de release separadas por faixa | Agente gera stories por epic e recorta a primeira release |
| 10 | **Diagrama de arquitetura simples** | Caixas e setas de serviços | Formas retângulo/cilindro/nuvem, conectores rotulados, 1 frame "fronteira do sistema" | O agente lê componentes e ligações e confere com o código do repo (diferencial do Mãozinha) |
| 11 | **Mapa mental** | Expandir um tema | Elipse central + 5 ramos de 2 níveis, conectores curvos | Agente expande um ramo selecionado (AFFiNE e Obsidian fazem, seção 3) |
| 12 | **Painel de status / OKR** | Objetivo, resultados-chave e andamento | Frame "Objetivo" + 3 cartões KR com texto e % + 1 faixa de status por cor (verde/amarelo/vermelho) | Agente atualiza status a partir do estado do repo/testes |
| 13 | **Plano de feature (spec canvas)** | Problema, usuários, escopo, fora de escopo, riscos, critérios | 6 frames + stickies guia | Próximo do "Product Vision Canvas" (7,3 mil usos no Miro). Saída natural: o agente gera o prompt/tarefa para implementar |
| 14 | **Decisão rápida (Lightning Decision Jam simplificado)** | Problema, ideias, votação, próximo passo | 4 frames em sequência + conectores | Popular (12 mil usos). Agente consolida o "próximo passo" |
| 15 | **Mapa de empatia / persona** (opcional) | Entender usuário | 1 elipse central + 4 quadrantes | Empathy Map: 6,1 mil usos; luxo na V1 |

Crítica sobre a lista: 15 é mais do que 10 mínimos pedidos; corte 15, 6 e 12 se o prazo apertar. Templates de facilitação de reunião (quebra-gelo, jogos) foram **deliberadamente deixados fora**: dominam o ranking do Miro mas não servem a um único dono com agentes.

### 2.3 Fontes desta seção
- https://miro.com/templates/popular/
- https://www.mural.co/template-categories/agile
- https://www.mural.co/use-case/retrospective (apenas aparece em busca)
- https://www.figma.com/templates/favorites/ (403, só via busca)

---

## 3. Como as ferramentas ligam IA a blocos

### 3.1 Tabela comparativa

| Ferramenta | Gesto | O que a IA lê | O que devolve | Fonte / confiança |
|---|---|---|---|---|
| **Miro AI (menu contextual)** | Seleciona stickies, aparece barra acima da seleção, "Miro AI" depois "Cluster" (por palavra-chave ou sentimento) ou "Document > Summary" | O texto dos itens selecionados. Se lê posição ou ligações: **não confirmado** | Stickies reagrupados com títulos de cluster; um doc de resumo | help.miro.com/hc/articles/28781881506834 e /20970362792210 [S] |
| **Miro Create with AI / Diagram AI** | Prompt de texto na barra de criação; também parte de conteúdo selecionado | Prompt + "conteúdo selecionado do board" (flowchart e prototype partem da seleção) | Diagrama na tela (mind map, fluxograma, ER, UML); edição em linguagem natural altera o diagrama no lugar | https://miro.com/ai/diagram-ai/ [S]; 1 crédito de IA por geração |
| **Miro Sidekicks** | Conversa com um assistente; "o canvas é o prompt" | Conteúdo do board, conectores (Slack, Jira), memória | Stickies, diagramas, timelines, protótipos, boards inteiros; cada passo aparece no canvas | https://miro.com/ai/sidekicks/ [F]. Sidekicks personalizados exigem plano Business ou add-on Enterprise [S] |
| **FigJam AI** | Seleciona stickies, toolbar da seleção "Organize > Sort stickies" (por tópico, cor, autor, carimbos) ou "Summarize" | Texto dos stickies selecionados (mínimo 2 para resumo) | **Cópia** dos stickies organizada numa nova seção; resumo não editável (copia-se para outro sticky) | help.figma.com/hc/en-us/articles/16822138920343 [S]. Usa OpenAI segundo a própria ajuda [S] |
| **tldraw Agent starter kit** | Painel de chat à direita; pode adicionar formas/área como contexto | Seleção, viewport, screenshot, dados simplificados das formas, ações recentes do usuário, sessão | Ações tipadas (criar, atualizar, apagar, alinhar, empilhar, mover viewport, lista de tarefas, chamar API externa) que aparecem em streaming | https://tldraw.dev/starter-kits/agent [F]. Não descreve gesto no canvas |
| **tldraw Make Real** | Desenha uma tela, seleciona tudo, clica "Make Real" | Imagem do desenho (e texto) | HTML interativo num iframe sobre o canvas; reselecionar e repetir refina | https://github.com/tldraw/make-real-starter [S]. Era o gesto viral de 2023, hoje nicho; não encontrei dado de adoção |
| **Heptabase** | Seleciona cartão e clique direito "New Chat"; ou "+" / @ no chat para adicionar cartão, seção, whiteboard inteiro | Cartões, texto, **conexões e seções** do whiteboard. Posição: **não** diz. Imagens e mapas mentais: não lê (planejado) | Resposta em chat com links de referência para os cartões; se salva de volta no whiteboard: **não confirmado** | https://wiki.heptabase.com/newsletters/2025-07-23 [F]; https://wiki.heptabase.com/work-with-ai [S] |
| **Obsidian Canvas + plugins** (Canvas ACP, Better Canvas, Bragi Canvas, Augmented Canvas, Caret) | Seleciona nós e roda comando "Ask AI about selected nodes", ou usa nó de grupo como pacote de contexto | Texto dos nós selecionados, **nós a montante ligados por seta** (arestas viram contexto), conteúdo de grupo | Novo nó **conectado ao de origem** com a resposta | https://community.obsidian.md/plugins/canvas-acp, /better-canvas, /bragi-canvas [S]. Qualidade varia: são plugins de comunidade, não li o código |
| **AFFiNE AI** | No modo edgeless (lousa), seleciona elementos, clique direito ou "Ask AI" no menu do elemento | Elementos selecionados | Mind map editável, texto, diagrama; "Make It Real" (beta) gera componentes de app a partir de esboço | https://affine.pro/ai e https://affine.pro/ai/mind-map-generator [S]; texto de marketing, detalhes técnicos não verificados |

### 3.2 O que é hype e o que é real

- **Real e repetido por todos:** "selecionar blocos, apertar um botão na barra da seleção" (Miro, FigJam, AFFiNE, Heptabase, Obsidian). O agrupamento de stickies por tema e o resumo são o caso de uso que todo mundo entrega, o que é sinal de que é o mais confiável.
- **Hype:** "o canvas é o prompt" e Sidekicks que constroem "boards inteiros" (marketing do Miro, não consegui ver profundidade técnica nem avaliação independente). Make Real: demo forte, utilidade diária baixa.
- **Lacuna comum:** quase nenhuma fonte diz que a IA recebe **geometria** (posição e proximidade) das peças. tldraw é a exceção, com dados de forma e screenshot. Para matriz 2x2 e roadmap, onde a posição **é** o significado, isso é obrigatório; ninguém resolve de forma documentada, então é espaço para diferenciar.
- **Limites:** Heptabase não lê imagem nem embed dentro de cartão. FigJam não deixa editar o resumo. Miro cobra por crédito.

### 3.3 Padrão que funciona (síntese)

1. **Gesto único:** selecionar 1 ou mais blocos, a barra flutuante da seleção mostra "Mandar para agente". Sem modo, sem painel obrigatório.
2. **Contexto = seleção + o que está ligado por seta + conteúdo do frame**, nessa ordem (Obsidian faz arestas a montante e grupo; Heptabase usa conexões e seções).
3. **Saída não destrutiva:** nunca sobrescreve o original. Cria blocos novos **ligados por seta** à origem (Obsidian Better Canvas) ou em seção nova (FigJam Sort).
4. **Ações tipadas, não texto solto:** o agente devolve operações (criar sticky, criar seta, mover) validadas, como no tldraw Agent. Evita que um erro do modelo quebre o quadro.
5. **Progresso visível no canvas** (Sidekicks) e **cópia em vez de edição no lugar** (FigJam).

### 3.4 Aplicação ao Mãozinha (inferência minha)

O Mãozinha já tem o que os outros emulam: um agente de verdade (Claude Code/Codex) em terminal. Não precisa de API de IA no app: basta serializar a seleção (JSON Canvas ou Markdown com coordenadas) para o terminal do quadro-agente e ler de volta ações de uma convenção (ex.: o agente escreve num arquivo ou usa uma ferramenta MCP, o repo já tem `mcp__maozinha__criar_colegas`, o que sugere precedente). Isso evita o custo por crédito e a mediação do modelo que o Miro tem.

### 3.5 Fontes desta seção
- https://miro.com/ai/sidekicks/ [F]
- https://help.miro.com/hc/articles/29902701849618 (403, só via busca)
- https://miro.com/ai/diagram-ai/ [S]
- https://help.figma.com/hc/en-us/articles/16822138920343 [S]
- https://tldraw.dev/starter-kits/agent [F]
- https://github.com/tldraw/make-real-starter [S]
- https://wiki.heptabase.com/newsletters/2025-07-23 [F]
- https://community.obsidian.md/plugins/canvas-acp [S]
- https://affine.pro/ai [S]

---

## 4. Bibliotecas de canvas embutíveis

Versões lidas no registro npm em 03/12/2026.

### 4.1 Tabela

| Lib | Versão | Licença | Chave/pagamento | Tamanho npm (descompactado) | React | Formato de dados |
|---|---|---|---|---|---|---|
| **tldraw** | 5.7.0 | Própria, "SEE LICENSE IN LICENSE.md" (https://github.com/tldraw/tldraw/blob/main/LICENSE.md) [F] | **Exige chave em produção**; marca d'água obrigatória na licença hobby | não medi | ^18.2 ou ^19.2.1 [F] | Store de registros JSON (shape com props), validado por schema [F] |
| **Excalidraw** (@excalidraw/excalidraw) | 0.18.1 | MIT (https://github.com/excalidraw/excalidraw/blob/master/LICENSE) [F] | nenhuma | ~46,8 MB [F] (pesado, inclui fontes e dist) | ^17, ^18 ou ^19 [F] | JSON de elementos (`.excalidraw`) [M] |
| **React Flow** (@xyflow/react) | 13.0.3 | MIT, copyright webkid GmbH (https://github.com/xyflow/xyflow/blob/main/LICENSE) [F] | nenhuma (Pro é só exemplos e suporte [M]) | ~1,3 MB [F] | >=18 [F] | nós e arestas em JSON, o que você definir |
| **Konva / react-konva** | konva 10.12.0 | MIT (https://github.com/konvajs/konva/blob/master/LICENSE) [F] | nenhuma | ~2,0 MB [F] | wrapper react-konva (não conferi versão) | Árvore de nós JSON (stage > layer > shape) [M] |
| **Fabric.js** | 7.4.0 | MIT (https://github.com/fabricjs/fabric.js/blob/master/LICENSE) [F] | nenhuma | ~22,2 MB [F] | não é React; wrapper próprio | JSON de objetos do canvas [M] |

### 4.2 tldraw: a licença em detalhe (o ponto mais importante)

- **Padrão:** "use only in development". Produção exige trial, licença comercial ou hobby. Fonte: https://tldraw.dev/community/license [F] (página editada em set/2023, ainda no ar; sem versão numerada).
- **Chave:** em produção (HTTPS em domínio não-loopback com `NODE_ENV=production`) sem chave válida o editor **para de renderizar após 5 segundos**. Localhost, 127.x.x.x e HTTP simples contam como desenvolvimento e não exigem chave. Fonte: https://tldraw.dev/sdk-features/license-key [F].
- **Electron: não documentado.** A página diz que não cobre desktop e manda falar com sales@tldraw.com [F]. Um app Electron empacotado carrega via `file://` ou protocolo próprio; **não sei se conta como produção**, e depender de brecha de detecção para não pagar seria violar o espírito do contrato, pois a licença proíbe "disable, change, or interfere with License Key enforcement" [F].
- **Hobby:** gratuita, "discricionária" (eles decidem), para projetos **não comerciais**; **marca d'água "made with tldraw" obrigatória** [F]. Condições exatas da hobby não foram lidas (a página /get-a-license/hobby não foi aberta).
- **Trial:** 100 dias gratuitos, sem cartão, sem grace period, uma por unidade comercial; **sem marca d'água** [F].
- **Comercial:** preço **não público** ("value-based"), desconto para startups; sem marca d'água [F] https://tldraw.dev/pricing.
- **Uso interno de empresa conta como comercial** (post de 2023 marcado como desatualizado, mas é a regra mais explícita que achei): https://tldraw.dev/blog/license-update-for-the-tldraw-sdk [F]. Uso pessoal fechado do Sidney entra em "não comercial", mas é pedido, não direito.
- **Coleta de dados:** a licença diz que o software pode coletar e enviar dados de uso para verificar conformidade [F]. Isso é um ponto contra num app que tem regra de isolamento e segurança forte.
- **Marca d'água e "direitos reservados":** o enunciado do dono diz "uso pessoal com direitos reservados". Com hobby, a marca d'água fica visível e o app não pode ser redistribuído sem outra licença; se a ideia é "pessoal para sempre", é suportável, mas se ele um dia soltar o Mãozinha a outros, vira dívida.
- Veredito: **não é "só instalar"**. Para o Mãozinha, é dependência com risco jurídico/contratual e de parada em produção (editor some em 5 s sem chave válida).

### 4.3 Convivência com nós HTML ricos (xterm dentro do canvas)

| Lib | xterm como nó? | Avaliação |
|---|---|---|
| **React Flow** | **Sim, é o modelo nativo**: cada nó é componente React/DOM (já funciona hoje com as classes `nodrag nowheel`). Sticky, forma e texto são só novos tipos de nó. | Melhor encaixe, zero migração |
| **tldraw** | Parcial. Formas customizadas renderizam React via `HTMLContainer` [F], mas a doc que li **não cobre** eventos de ponteiro/foco dentro de HTML; xterm precisa de teclado e foco estáveis. Risco alto, teria que ser provado | Reescreveria os quadros-terminal |
| **Excalidraw** | Não. Desenha em `<canvas>`; só tem "embeddable" (iframe) [M]; nós ricos de terminal não cabem | Não serve de base |
| **Konva / Fabric** | Não. Canvas 2D; terminal teria que ser DOM sobreposto, sincronizado a mão com pan/zoom | Muito trabalho, mesma dor que o React Flow já resolve |

### 4.4 Maturidade em 2026

- **React Flow (xyflow):** versão 13 estável, copyright até 2025, peer React >=18, já em uso no repo. Maduro.
- **tldraw:** versão 5.x, peer aceita React 19, tem starter kits de agente, workflow e chat (https://tldraw.dev/starter-kits/). Ativo e o mais próximo de "Miro embutido", mas com licença restritiva.
- **Excalidraw:** 0.18.1 (pré-1.0) como componente; estilo "desenhado à mão" só; pacote muito pesado. Existe também um "Excalidraw+" pago hospedado, que não é o pacote [F].
- **Konva:** estável, MIT, leve; é motor de desenho, não editor: você escreve seleção, handles, conectores, desfazer.
- **Fabric.js:** 7.x, MIT, maduro, orientado a edição de imagem; pesado.
- Não pesquisei contagem de downloads nem data do último commit de nenhuma [?].

### 4.5 Fontes desta seção
- https://tldraw.dev/community/license, https://tldraw.dev/sdk-features/license-key, https://tldraw.dev/pricing, https://tldraw.dev/blog/license-update-for-the-tldraw-sdk, https://github.com/tldraw/tldraw/blob/main/LICENSE.md
- https://registry.npmjs.org/tldraw/latest, /@excalidraw/excalidraw/latest, /konva/latest, /fabric/latest, /@xyflow/react/latest
- https://github.com/excalidraw/excalidraw/blob/master/LICENSE
- https://github.com/xyflow/xyflow/blob/main/LICENSE, https://github.com/konvajs/konva/blob/master/LICENSE, https://github.com/fabricjs/fabric.js/blob/master/LICENSE
- https://tldraw.dev/docs/shapes

---

## Recomendações para o Mãozinha

1. **Ficar no React Flow e não migrar para tldraw/Excalidraw.** Motivos: o terminal xterm já é um nó nativo, tldraw exige chave em produção, coleta dados de uso e não documenta Electron, e Excalidraw não aceita nós DOM. Migrar custaria reescrever os quadros-terminal só para ganhar ferramentas que dá para fazer em semanas.
2. **V1 = 6 tipos de nó novos:** sticky (6 a 8 cores), forma (retângulo, elipse, losango, cilindro), texto, frame/seção (nó pai com filhos arrastando junto), nota-terminal (texto que abre terminal), mais conector com rótulo e cor. Atalhos copiados do Miro/tldraw: V, H, N (sticky), S ou R/O (forma), T (texto), L ou A (seta), F (frame). Caneta livre, imagem, votação e cursores ficam para depois.
3. **Biblioteca com 12 templates na V1** (da seção 2.2, cortando 15, 6 e 12 se apertar, e mantendo kanban, jornada, fluxo, brainstorm, retro Sailboat, roadmap, 2x2, user story map, arquitetura, mapa mental, painel OKR, plano de feature). Cada template é um JSON de nós+arestas posicionados, inserido por clique; sem editor de template na V1.
4. **Gesto de IA copiado do que é comum:** selecionar blocos, botão "Mandar para agente" na barra da seleção. O contexto enviado = seleção + blocos ligados por seta a montante + conteúdo do frame (padrão Obsidian/Heptabase).
5. **Saída do agente não destrutiva e tipada:** blocos novos ligados à origem por seta, ou numa seção nova, nunca sobrescrevendo. Definir um pequeno vocabulário de operações (criar sticky, criar seta, mover, mudar cor) validado por zod no main, na linha do que o tldraw Agent faz. Isso respeita a regra do projeto de que a tela não manda comando livre ao main.
6. **Serializar a seleção com coordenadas** (JSON compatível com JSON Canvas, https://jsoncanvas.org/spec/1.0/, mais um campo de quadrante/posição relativa) para a matriz 2x2 e o roadmap funcionarem. Praticamente nenhum concorrente documenta isso; é ponto de diferenciação, mas não foi validado com usuário.
7. **Usar o agente que já existe (terminal Claude/Codex) em vez de uma API de IA no app.** Evita custo por crédito, mantém isolamento de contas e a decisão de conta/pasta no main. Atenção: precisa de um canal de volta (arquivo ou ferramenta MCP) e de um protótipo para ver se o agente erra coordenadas; isso não foi testado.
8. **Se algum dia quiser tldraw, tratar como decisão separada:** escrever para sales@tldraw.com perguntando por Electron e hobby com marca d'água, e registrar em `docs/DECISOES.md` antes de adicionar dependência (regra do projeto). Hoje não vale o risco: preço opaco, licença discricionária, editor para sozinho sem chave.
