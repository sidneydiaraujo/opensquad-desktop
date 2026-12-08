# Adendo ao brief: a lousa de planejamento já existe (07/12/2026)

As propostas A e B foram desenhadas com o planejamento como "em breve" (um cartão de bloco). Ele agora está
construído: F1 a F4 na 0.4.18 (main), F5 (templates) juntada no main, barra vertical no main hoje (`1ebbd31`), F6
(agente desenha por MCP) pronta na branch `lousa/claude-49`, a sair na 0.4.20. O Sidney pediu: **atualizar as duas
propostas com base nessa versão**. Continua sendo protótipo: nada em `src/` muda. Vale tudo do `BRIEF.md`.

## Inventário real (do código, não do plano)

**Barra de ferramentas vertical**, na borda esquerda da lousa, centrada na altura (`lousa/barra/ferramentas.ts`).
Quatro grupos separados por um traço:
1. Modo: **Selecionar** ("arrastar no vazio seleciona", tecla V) e **Mão** ("arrastar no vazio move a vista", V alterna).
   Só o modo atual fica aceso.
2. Criar: **Sticky, Texto, Forma, Frame** (cria no centro da vista; não "prende" a ferramenta).
3. **Templates** (abre o painel).
4. **Desfazer (Ctrl+Z) e Refazer (Ctrl+Y)**.
O zoom (+, −, ajustar) fica embaixo à esquerda; o **minimapa** embaixo à direita, translúcido, firme com o mouse,
minimizável a um botão (A34).

**Blocos** (`shared/blocos`, `lousa/blocos/`):
- Tipos: sticky, texto, forma (7: retângulo, arredondado, elipse, losango, cilindro, hexágono, paralelogramo), frame.
- 10 cores com nome: amarelo, laranja, vermelho, rosa, roxo, azul, verde, cinza, branco, giz. Forma tem cor de
  fundo e cor de borda.
- 8 fontes com papel: Leitura, Serifa, Título, Mono, Manuscrita, Condensada, Arredondada, Arial. Texto tem tamanho.
- **Frame**: título fora da caixa (em cima, à esquerda), corpo que deixa o clique passar, arrastar o frame leva o
  que está dentro. Frames aninham (o Kanban é um frame "Tarefas" com 3 frames de coluna).
- **Conectores**: arrastados das bolinhas nas 4 laterais do bloco; pontas soltas na lousa; clicar na linha abre o
  menu dela (estilo, ponta, cor).
- **Seleção**: alças azuis nos cantos; laço no modo Selecionar ou Shift+arrastar; Delete só apaga bloco (nunca
  terminal); copiar, colar, duplicar.

**Barra da seleção** (flutua sobre a seleção; ver `provas/saida/templates-2026-12-07T15-54-50/3-perguntas.png`):
cor ▾ · borda ▾ · forma ▾ (só se todos forem forma) · "Aa Leitura" ▾ (fonte) · tamanho (só texto) | duplicar ·
trazer para frente · mandar para trás · apagar | **grupo de IA**: "Mandar ao agente" (avião de papel) e "Abrir
agente" (só com 1 bloco).

**Mandar ao agente** (popover sob a barra): linha "Para: <agente>" (ou "nenhum agente. Clique num agente…") e
"A partir de N blocos"; caixa de texto editável com o pedido; até 2 **perguntas prontas** do template como
sugestões clicáveis; botão "Mandar ↵". Teto de 12 mil letras.
**Abrir agente**: abre a janela de novo quadro com conta e pasta sugeridas; o quadro novo nasce **ligado ao
bloco** (linha), com o bloco como tarefa. Claude fechado só recebe ao abrir o terminal (aviso).

**Templates** (12, em 4 categorias: Planejar, Fluxos e mapas, Painéis, Retros): Plano de feature, Roadmap, Mapa
de histórias, Brainstorm, Mapa mental, Fluxo (mapeamento), Mapa de jornada, Arquitetura simples, Kanban, Painel
de status, Matriz esforço × impacto, Retrospectiva Barco. Painel com título, busca, chips de categoria e
miniatura de cada um. Ao inserir: aviso curto no topo "Kanban inserido, 10 blocos". Cada template traz perguntas
prontas para o agente.

**Agente desenha na lousa (F6, 0.4.20, só Claude)**: o agente lê os blocos ligados a ele, cria um **frame novo
ligado ao quadro dele** (ou desenha num frame vazio que o usuário ligou a ele, D81) e monta o esquema com as
mesmas formas, cores e fontes. Aviso: **"Agente criou N blocos · Desfazer"**. Ele só altera os blocos dele.

**O que saiu e não volta** (decisões do Sidney): a **nota** antiga virou bloco de texto (sai "+ Nota" e
"➤ Mandar"); o botão fixo **"+ Novo quadro"** saiu (A35): quadro novo é **duplo clique na lousa**, Ctrl+K "Novo
quadro" ou o estado vazio, cujo recado aparece só quando não há nenhum terminal.

**Ainda não feito (não desenhe como pronto):** atalhos de uma letra (N, T, S, F, B) ficam para uma F7.

Prints reais de hoje (Edge, tema atual): `provas/saida/ferramentas-2026-12-07T15-53-34/` (barra, 4 blocos, dica),
`provas/saida/templates-2026-12-07T15-54-50/` (painel e os 12 inseridos, perguntas), `provas/saida/blocos-*/`,
`provas/saida/modo-*/`.

## O que cada proposta precisa mostrar (critério de pronto)

1. **A barra vertical** no idioma da proposta, com os 4 grupos e os ícones na família da proposta (seta, mão,
   sticky, texto, forma, frame, templates, desfazer, refazer). Mesmo lugar (borda esquerda da lousa). Na A, a
   barra e o dock não podem repetir botão; na B, a barra e o estojo também não.
2. **Um frame de planejamento de verdade na lousa de exemplo**: um Kanban (frame "Tarefas" com 3 colunas e stickies
   de cores diferentes) **ligado por linha a um quadro de terminal**, mais 2 ou 3 formas com conectores.
3. **A barra da seleção + o popover "Mandar ao agente"** visíveis sobre uma seleção (estado `#selecao`), com as
   perguntas prontas.
4. **O painel de Templates** com as 4 categorias, busca e as 12 miniaturas (estado `#templates`).
5. **O aviso "Agente criou N blocos · Desfazer"** e um frame com blocos desenhados por um agente (marca discreta
   de autoria: ícone ou fita da cor do time do agente).
6. Temas (revisto em 08/12/2026, proposta C): a Galáxia saiu. São só dois, **claro (padrão)** e **escuro**,
   escolhidos em Ajustes > Aparência. A **cor de destaque** (botões, ferramenta ativa, foco) também é
   escolhida lá, com 6 opções e **turquesa como padrão**; as cores de estado (trabalhando, esperando,
   pronto) não mudam. Stickies, formas e frames precisam ficar bonitos e legíveis nos dois temas: as 10
   cores precisam de uma versão por tema (não só um filtro).
6b. Logo: uma **luvinha branca de 5 dedos**, contorno preto e sombra suave. Gira em 3D de vez em quando
   enquanto algum terminal está acordado e fecha a mão (só respira) quando todos dormem. Ver
   `proposta-c/LEIAME.md`.
7. Remover o que saiu: botão fixo de novo quadro, "+ Nota"/nota antiga. O estado vazio ensina o duplo clique.
8. 3D, como no brief: no máximo levantar o bloco ao arrastar (sombra), prévia dos templates com profundidade;
   nunca WebGL. Movimento respeita `prefers-reduced-motion`.

## Prova

Os prints de antes continuam valendo e devem ser **refeitos** (mesmos nomes), mais três novos:
`print-selecao.png` (`#selecao`, tema herói), `print-templates.png` (`#templates`) e
`print-planejamento-<tema claro>.png` (o frame Kanban na Folha). Abrir cada PNG com Read e corrigir antes de
entregar. Atualizar o `LEIAME.md` com uma seção "Planejamento" e a autocrítica dela.
