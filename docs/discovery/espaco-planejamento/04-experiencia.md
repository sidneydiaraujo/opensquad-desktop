# 04 - Experiência do espaço de planejamento (discovery de UX)

Data: 03/12/2026. Só discovery e plano: nada do app foi alterado. Base: `01-referencias.md` (mercado), `02-codigo-atual.md`
(código), os tokens em `src/renderer/src/estilos/tokens.css`, `NotaNode.tsx`, `BarraEnvio.tsx` e os prints de
`provas/saida/kanban-2026-11-27T20-23-50/4-cabecalho.png` e `esforco-ao-vivo-.../1-trabalhando.png`.
Protótipo navegável: `prototipo.html`, nesta mesma pasta (abra com duplo clique; não usa rede).

Modo de design: **EVOLUÇÃO** guiada pela referência do Miro que o Sidney mandou (barra vertical, frame "Mapping" com
cartões arredondados coloridos e curvas, sticky amarelo, frame "Tasks" com 3 colunas). Copio a **estrutura** do Miro;
a pele é a do Mãozinha (ardósia e giz, Bahnschrift nos títulos).

Resumo do que proponho, em uma frase: **cinco ferramentas (sticky, texto, forma, seta, frame) numa barra vertical
na borda esquerda da lousa, uma barra flutuante sobre a seleção cujo herói é o grupo de IA, e 12 templates que já
nascem com a pergunta certa para o agente.** A nota de hoje vira o bloco de texto.

---

## 0. Três decisões de partida (e o furo de cada uma)

1. **Arrastar no vazio continua movendo a vista.** O Miro faz o contrário (arrastar = laço de seleção). Mudar quebraria o
   hábito de quem usa o Mãozinha como lousa de terminais e as provas `selecao` e `fatia8`. Furo: no planejamento o laço é
   o gesto mais frequente. Saída: ferramenta **Selecionar (V)** faz o laço; **Mão (H)**, o padrão de hoje, move. Shift+arrastar
   faz o laço em qualquer ferramenta (já existe) e o botão do meio sempre move (já existe, `usePanoMeio`).
   O app lembra a última escolha entre V e H. Precisa de teste com o Sidney: se ele vive em V, invertemos o padrão.
2. **Atalhos de uma letra só valem com o foco na lousa**, nunca com o foco dentro de um terminal xterm ou de um texto em
   edição. Sem essa regra, digitar "v" no Claude troca de ferramenta. É a regra mais importante desta tela e precisa de
   prova automática (`provas/` digitando "vntslf" num terminal e conferindo que nada mudou na lousa).
3. **A tela só manda ids** (regra D11). Todo gesto de IA manda `{blocoIds, quadroId}` ou `{blocoIds, repoId, perfilId}`
   ao main; quem monta o texto do pedido e decide conta e pasta é o main. Isso já molda a interface: o usuário escolhe
   conta e pasta numa lista que o main fornece, nunca digita caminho.

---

## 1. Barra de ferramentas

### 1.1 Onde fica

```
┌─ topo (40px): engrenagem · contas · "1 trabalhando" · Mãozinha ───────────────────────────┐
│ lateral │ [+ Novo quadro]                                                                  │
│ (pastas)│                                                                                  │
│         │ ┌──┐                                                                             │
│         │ │↖ │  ← barra vertical, flutuante, centrada na altura da lousa,                  │
│         │ │✋│     a 12px da borda esquerda da lousa (não da janela)                        │
│         │ │▢ │                                                                             │
│         │ │T │                                                                             │
│         │ │◇ │                                                                             │
│         │ │↗ │                                                                             │
│         │ │# │                                                                             │
│         │ │──│                                                                             │
│         │ │⊞ │  ← biblioteca de templates                                                  │
│         │ │──│                                                                             │
│         │ │↶↷│  ← desfazer / refazer                                                       │
│         │ └──┘                                                                             │
│         │ [+][-][⛶] zoom (embaixo, como hoje)                               [minimapa]     │
└─────────┴──────────────────────────────────────────────────────────────────────────────────┘
```

- **Borda esquerda da lousa, centrada na vertical.** É onde a referência do Miro põe, e é o único lugar livre: o topo tem
  o "+ Novo quadro", o canto de baixo à esquerda tem o zoom, o de baixo à direita tem o minimapa. Centrada, ela nunca encosta
  em nenhum dos três (altura total ~430px; a lousa útil tem ~780px em 1440x900).
- Ela anda junto com a lousa: recolher a lateral de pastas ou abrir o leitor de arquivo (que divide a tela, print do
  kanban) não a cobre.
- Estilo: pílula vertical de 48px de largura em `--vidro` com `--vidro-filtro` (o mesmo tratamento da barra de cima e dos
  menus, T21.2), borda `--borda`, raio 16px, sombra só de popover. Botões de 36px, ícone de traço único 18px em
  `currentColor`. Ativo = fundo `color-mix(--destaque 18%)` + ícone em `--destaque`. Tooltip à direita com nome e atalho
  ("Sticky · N").
- Em lousa muito baixa (janela < 560px de altura) ela vira duas colunas? Não: some o grupo de baixo (desfazer) e o
  "Biblioteca" vai para o fim; testar no protótipo estreito antes de construir.

### 1.2 O que acontece com "+ Novo quadro" e "+ Nota"

- **"+ Novo quadro" fica onde está.** É a ação principal do produto, o texto do estado vazio fala dele e o Sidney já tem o
  hábito. Não entra na barra vertical para não duplicar (ele não gosta de informação repetida).
- **"+ Nota" sai.** A barra vertical tem "Texto" (T), que é a nota de hoje com outro nome (seção 5). Deixar os dois seria
  duplicar e confundir ("nota" ou "texto"?).

### 1.3 Ferramentas e atalhos

| # | Ícone | Ferramenta | Atalho | Comportamento |
|---|---|---|---|---|
| 1 | seta de cursor | Selecionar | V | Clique seleciona; arrastar no vazio faz laço |
| 2 | mão | Mão (padrão de hoje) | H | Arrastar no vazio move a vista; clique em bloco ainda seleciona |
| 3 | quadrado com dobra | Sticky | N | Clique na lousa cria um sticky 200x200 na cor da última usada, já em edição |
| 4 | "T" | Texto | T | Clique cria bloco de texto (markdown, a nota de hoje), já em edição |
| 5 | losango/círculo | Forma | S (repete para trocar: retângulo arredondado, elipse, losango, pílula) | Clique cria a forma 220x120; arrastar já define o tamanho |
| 6 | seta | Seta | L | Arrasta de um bloco a outro; solta no vazio = cria um sticky novo ligado (seção 2.5) |
| 7 | "#" com moldura | Frame | F | Arrastar desenha o frame; clique cria 800x500 com nome "Frame" em edição |
| - | grade 2x2 | Biblioteca de templates | B | Abre o painel (seção 4) |
| - | setas curvas | Desfazer / Refazer | Ctrl+Z / Ctrl+Y (e Ctrl+Shift+Z) | Também no topo da barra de seleção quando o agente acabou de escrever |

Outros atalhos (todos só com foco na lousa): Esc (sai da edição, depois limpa a seleção, depois volta para V/H),
Enter (edita o bloco selecionado), Delete/Backspace (apaga a seleção), Ctrl+D (duplica, +24px), Ctrl+C/Ctrl+V,
Ctrl+A (seleciona blocos visíveis; **nunca** terminais, para Delete não fechar agente), setas (movem 8px; Shift = 40px),
Ctrl+] / Ctrl+[ (frente/trás), Ctrl+Shift+? (folha de atalhos). Ctrl+K continua sendo a paleta e ganha "Inserir template…".

Depois de criar um bloco, a ferramenta volta para V/H (como o Miro faz com formas). Duplo clique no ícone trava a ferramenta
(cadeado pequeno no canto do botão) para criar vários stickies em sequência. Furo assumido: a trava é pouco descoberta; o
template "Brainstorm" já entrega 8 stickies prontos, o que reduz a necessidade.

---

## 2. Interações

### 2.1 Tipos de bloco da V1

| Bloco | Forma | Texto | Uso |
|---|---|---|---|
| **Sticky** | quadrado 200x200, canto 6px, sombra curta "papel" | 15px, até ~6 linhas, encolhe até 11px antes de cortar | ideia solta |
| **Cartão** (forma retângulo arredondado) | 220x120, raio 14px | 15px peso 600, centrado | etapa, tarefa, caixa de diagrama (é o cartão da referência) |
| **Forma** (elipse, losango, pílula) | idem | centrado | início/fim, decisão, tema central |
| **Texto** (ex-nota) | sem fundo por padrão, ou ardósia | markdown, 14px, alinhado à esquerda, cresce para baixo | documento, plano, pedido, resultado do agente |
| **Frame** | retângulo grande, fundo `--painel` a 70%, borda `--borda-forte`, raio 20px, título fora da caixa (em cima, à esquerda) | título 15px Bahnschrift | agrupa e dá nome (Mapeamento, Tarefas) |
| **Seta** | curva suave (bezier, como `LinhaTime`), 2px, ponta fechada | rótulo opcional em pílula no meio | relação |

### 2.2 Criar e editar texto no lugar

- Criar: ferramenta + clique (tamanho padrão) ou ferramenta + arrastar (tamanho desenhado). O bloco nasce **onde clicou**,
  inclusive em cima de outra coisa (diferente da nota de hoje, que procura `lugarLivre`): planejar é empilhar.
- Nasce em edição, com o cursor dentro. Texto vazio + Esc ou clique fora = o bloco some (não deixa sticky vazio esquecido).
- Editar: duplo clique ou Enter. O campo é `nodrag nowheel` (a nota já faz). Esc sai e mantém a seleção; Tab dentro do
  sticky **não** troca de bloco (Tab é para foco de teclado, ver 6.3); Ctrl+Enter sai e cria um sticky irmão logo à direita,
  já em edição (gesto do FigJam, rápido para brainstorm).
- Formatação: só markdown leve (`**negrito**`, listas, `- [ ]`), renderizado pelo `renderizarMarkdown` seguro de hoje.
  Sem barra de negrito/itálico na V1. Tamanho do texto em 4 passos (P, M, G, GG) na barra de contexto.
- Salvar: igual à nota, 500 ms depois da última tecla e na hora ao sair.

### 2.3 Cor: paleta de 8

Cartões e stickies **claros com texto escuro** (é o que a referência mostra e o que destaca o planejamento dos terminais,
que são escuros). Frames ficam escuros e tingidos, nunca claros (frame claro e grande ofusca a lousa inteira).

| Nome | Fundo | Texto `#141b24` | Fundo vs lousa `#0f1720` | Observação |
|---|---|---|---|---|
| Ardósia | `#2a3a4f` | usa texto giz `#ece8dc`: 9,4:1 | 1,6:1 (precisa borda `#4a5f7a`) | neutro, "quieto"; padrão do bloco de texto |
| Giz | `#e6e1d3` | 13,3:1 | 13,8:1 | neutro claro |
| Amarelo | `#f4dc78` | 12,7:1 | 13,2:1 | padrão do sticky; **mais pálido que o `--ambar` #f0b44c** de "esperando você" de propósito |
| Limão | `#cdec6a` | 13,0:1 | 13,6:1 | |
| Menta | `#86e0b4` | 11,0:1 | 11,5:1 | |
| Azul | `#8db6ff` | 8,5:1 | 8,8:1 | |
| Lilás | `#c4a5f2` | 8,3:1 | 8,6:1 | |
| Coral | `#f4a582` | 8,7:1 | 9,1:1 | |

Todos passam AA (4,5:1) com folga e o próprio bloco passa 3:1 contra a lousa (exceto Ardósia, que leva borda). Contas
calculadas com a fórmula WCAG 2.x. Furo: **Rosa** ficou de fora para caber em 8; se o Sidney quiser rosa, troca com Giz.

Como muda: com bloco selecionado, a barra de contexto mostra a bolinha da cor atual; clique abre a fileira das 8 (teclas 1-8
com a fileira aberta). A última cor usada vira o padrão do próximo sticky. Frame tem cor própria só no **título e na borda**
(mesmas 8 cores, a 35%), o fundo segue escuro.

Conflito com cores que já têm significado no app: verde e azul são as cores de **conta** na borda dos terminais (print:
Pessoal verde, Principal azul); âmbar é "esperando você"; os `--time-1..5` são cores de time. Mitigação: o bloco nunca usa
a cor como **borda grossa** (só preenchimento), e o terminal nunca é preenchido. Mesmo assim, um cartão azul encostado num
terminal de conta azul vai sugerir "é dessa conta". Testar com o Sidney.

### 2.4 Redimensionar

- Alças nos 4 cantos (`NodeResizer` como hoje), visíveis só com 1 bloco selecionado. Shift mantém a proporção.
- Mínimos: sticky 80x80, cartão 80x48, texto 120x40, frame 240x160. **Precisa mudar o mínimo de 50 do `layout.ts`**
  (02, armadilha 1), senão o texto de uma linha nunca é salvo.
- Texto do sticky encolhe até 11px para caber; abaixo disso corta com "…" e mostra o resto em tooltip.

### 2.5 Conectar

- **Arrastar da borda.** Ao passar o mouse num bloco aparecem 4 bolinhas (meio de cada lado, 10px, `--destaque`). Arrastar
  de uma bolinha puxa a seta; ao chegar perto de outro bloco ele ganha contorno e a seta "gruda" no lado mais próximo
  (seta flutuante, calculada por geometria, não por lado fixo).
- **Soltar no vazio cria um sticky novo ligado**, na cor da origem, já em edição (padrão FigJam; evita "seta solta", que o
  React Flow não tem). Atenção: hoje soltar no vazio a partir de um **agente** cria um colega (`useLigacoes`). As duas regras
  convivem porque dependem da origem: de bloco = sticky; de agente = colega. Teste obrigatório.
- Selecionar seta: clique na linha (área de clique de 12px). Barra de contexto da seta: estilo (curva, reta), ponta (nenhuma,
  fim, os dois lados), rótulo (duplo clique na linha edita), cor (as 8, a 60%).
- Seta de bloco para terminal (e de terminal para bloco) é permitida e tem **outro desenho**: tracejada, `--brilho`, rótulo
  "contexto". Ela significa "este agente enxerga este bloco" (a autorização de leitura do MCP, ver 02, 4.2). Seta entre
  terminais continua sendo a linha de time de hoje. Três desenhos distintos para três sentidos; nunca a mesma linha.

### 2.6 Frame que carrega os filhos

- Arrastar pelo **título** ou pela borda move o frame e tudo que está **inteiro dentro** dele (blocos, setas cujas duas pontas
  estão dentro e, sim, terminais). Por geometria, não por `parentId` (02, risco 5): nada é remontado.
- Soltar um bloco dentro de um frame o "adota" (o frame acende a borda enquanto o bloco passa por cima). Tirar = arrastar para
  fora.
- Clique no **miolo** vazio do frame não seleciona o frame (senão é impossível fazer laço dentro dele); seleciona com clique no
  título ou na borda. É o comportamento do Miro e a regra mais difícil de acertar: protótipo de interação antes de construir.
- Título sempre legível de longe: desenhado em tamanho fixo de tela (não escala com o zoom abaixo de 0,6).
- Redimensionar o frame não move os filhos; filho que fica para fora deixa de pertencer.

### 2.7 Seleção múltipla

- Laço (V, ou Shift+arrastar), Shift+clique soma/tira, Ctrl+A blocos visíveis. Frame selecionado = seleciona o frame (mover
  leva os filhos); para selecionar os filhos, laço dentro.
- A seleção mostra **uma caixa envolvente** tracejada em `--destaque` com a contagem ("5 blocos") e a barra flutuante em cima.
- Seleção mista (blocos + terminal): a barra mostra só ações que valem para os dois (mover, apagar blocos, **Mandar para este
  agente**). Delete com terminal na seleção apaga só os blocos e avisa "Terminais não são fechados pelo Delete".

### 2.8 Duplicar, apagar, desfazer

- Ctrl+D ou botão na barra: cópia +24px, setas internas copiadas, seleção passa para a cópia. Alt+arrastar também duplica.
- Delete: apaga na hora, sem `confirm()` (o `confirm` da nota de hoje some); aviso "3 blocos apagados · Desfazer" por 6 s.
- Desfazer: pilha por sessão, por **operação** (criar, mover, editar texto, mudar cor, apagar, inserir template, **lote do
  agente**). Um template inserido = 1 passo. Tudo que o agente escreveu numa rodada = 1 passo. Sem isso o gesto de IA não é
  seguro (02, risco 7). Desfazer não mexe em terminais (não reabre agente fechado).

---

## 3. O gesto de IA

### 3.1 A barra flutuante da seleção

Aparece 12px acima da caixa da seleção (abaixo, se não couber), centrada, sempre do mesmo tamanho de tela (não escala com
o zoom). Some enquanto arrasta. Duas metades; a da IA é o herói:

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│ ✦ Pesquisar com agente │ ✦ Criar com agente │ ➜ Mandar para ▾ ║ ● cor │ ⧉ │ ⋯ │
└──────────────────────────────────────────────────────────────────────────────────────┘
  grupo IA: fundo color-mix(--brilho 14%), texto --cabecalho-texto     contexto: cor, duplicar, mais
```

Com **1 bloco de texto** selecionado aparece um quarto botão no grupo IA: **>_ Abrir terminal aqui** (3.5).

O que cada botão faz:

| Botão | Pergunta que responde | O agente recebe | O agente devolve |
|---|---|---|---|
| **Pesquisar com agente** | "o que existe sobre isto?" | os blocos, as setas entre eles e o nome do frame; o pedido "pesquise e traga fontes" | **um bloco de texto** (markdown com fontes) ligado à origem por seta |
| **Criar com agente** | "faça mais disto" | idem; o pedido livre do usuário | **blocos novos** (stickies, cartões, setas) num frame novo "Criado por <agente>" ligado à origem |
| **Mandar para ▾** | "o agente que já está aberto cuida disto" | lista dos agentes abertos com estado (parado, trabalhando, dormindo); o texto vai digitado como a nota faz hoje | o que o agente fizer; nada volta sozinho à lousa (sem MCP de escrita no Codex) |

### 3.2 O passo de confirmar (popover curto, não janela)

Clicar em Pesquisar ou Criar abre um popover preso à barra:

```
┌ Criar com agente ─────────────────────────────── × ┐
│ A partir de 4 blocos do frame "Mapeamento"          │
│ ┌────────────────────────────────────────────────┐ │
│ │ Proponha 5 etapas que faltam neste fluxo…      │ │  ← texto inicial sugerido pelo template
│ └────────────────────────────────────────────────┘ │
│ Conta  (● Pessoal) (● Principal)   Pasta [lousa-ia ▾]│
│ ☑ Lembrar estes blocos depois (seta "contexto")     │
│                         [Cancelar]  [Abrir agente ↵] │
└─────────────────────────────────────────────────────┘
```

- Conta e pasta vêm pré-marcadas: a do último agente aberto nesta região da lousa, ou a padrão do repo. A lista é a do main
  (mesmo componente da janela "Novo quadro", D14); a tela só devolve ids.
- O texto inicial vem do template de origem quando houver (cada template traz suas perguntas, seção 4) ou de um padrão genérico.
- Enter abre; Esc cancela. Sem passo extra para quem já sabe o que quer: Ctrl+Enter em qualquer bloco selecionado = "Criar com
  agente" com o último texto e a última conta.

### 3.3 Enquanto o agente trabalha

O que o usuário vê, de dentro para fora:

1. **O terminal nasce à direita da seleção** (ou à esquerda, se não houver espaço), com uma **seta tracejada "contexto"** saindo
   da caixa da seleção (do frame, se a seleção for um frame inteiro). A vista desliza para enquadrar origem e terminal, sem zoom
   brusco. O terminal tem o mesmo cabeçalho de hoje e o estado "trabalhando" com o brilho azul de hoje.
2. **Os blocos de origem ganham um selo pequeno** "lido por <agente>" (pílula `--brilho`, canto de cima) por 10 s e depois só
   no hover. Assim o usuário sabe o que o agente está olhando.
3. **Um frame-fantasma de resultado** aparece entre a origem e o terminal: borda tracejada `--brilho`, título "Criando… ·
   <agente>", 3 cartões-esqueleto (blocos cinza com raio, nunca "Carregando…"). A seta "contexto" pulsa devagar (traço correndo;
   parado com `prefers-reduced-motion`).
4. Conforme o agente chama a ferramenta MCP (`escrever_blocos`), os esqueletos viram blocos de verdade, um de cada vez, com a
   subida suave de 50 ms do gosto visual. O topo mostra "1 trabalhando" como hoje.
5. O usuário pode continuar mexendo em qualquer outra coisa. Se mexer **num bloco de origem** durante o trabalho, nada trava; o
   agente leu a versão do momento do clique (o selo diz "lido às 14:32").

### 3.4 Como o resultado volta

- **Nunca sobrescreve** a origem. Pesquisa = 1 bloco de texto; Criar = frame novo com os blocos dentro. Os dois ligados à origem
  por **seta sólida** cor `--brilho` com rótulo "pesquisa" ou "criado".
- Ao terminar: o frame perde o tracejado, o título vira "Criado por Claude · 14:35", e aparece no topo dele uma faixa curta:
  **[Manter] [Desfazer]**. "Manter" só some a faixa (o padrão é manter: ignorar a faixa = manter). "Desfazer" apaga o lote inteiro
  em um passo.
- O agente **não pode** mover, recolorir nem apagar blocos que o usuário criou na V1. Só cria dentro do frame de resultado. Isso
  é limitação deliberada (segurança e confiança), não falta de tempo.
- Limite por rodada: 40 blocos. Passou disso, o main recusa e o agente recebe o erro; a tela mostra "O agente tentou criar 120
  blocos; o limite é 40".
- Agente Codex: sem MCP (02, 4.1). Pesquisar e Criar ficam com o rótulo "(só Claude)" e desligados quando a conta escolhida é
  Codex; "Mandar para" funciona (texto digitado). Furo assumido: é uma assimetria visível entre contas, num produto cujo valor
  é tratar as contas igual.

### 3.5 Bloco de texto com "Abrir terminal aqui"

- Botão **>_ Terminal** no canto de cima do bloco de texto (aparece no hover e quando selecionado) e na barra flutuante.
- Clique abre o mesmo popover de 3.2, mas com o texto do pedido **já sendo o próprio bloco** ("Mandar o texto deste bloco ao
  abrir", marcado). O terminal nasce à direita do bloco, com a mesma altura, ligado pela seta "contexto".
- Desmarcar "Mandar o texto ao abrir" = só abre o agente na pasta, com a seta, para conversar livre olhando o plano ao lado.
- Depois de aberto, o bloco ganha um botão **➜ Mandar de novo** (manda a versão atual do texto ao mesmo terminal), que é a
  função "Mandar" da nota de hoje, mas agora com destino fixo e visível (a seta) em vez do "último quadro em que você clicou",
  que era invisível e fácil de errar.

---

## 4. Biblioteca de templates

### 4.1 O painel de escolha

- Abre pelo botão da barra vertical (B) ou Ctrl+K "Inserir template". Painel flutuante **colado à direita da barra vertical**,
  560x(altura da lousa − 120)px, `role=dialog`, Esc e clique fora fecham, foco preso e devolvido ao botão.
- Topo: título "Templates" + busca em pílula (filtra por nome e por palavra da descrição) + chips de categoria: Todos,
  Planejar, Fluxos e mapas, Retros, Painéis.
- Corpo: grade de 3 colunas; cada item = miniatura 160x96 (desenho dos blocos reais nas cores reais, não ícone genérico) +
  nome em 13px 600 + uma linha de 12px `--apagado` ("3 colunas · 6 cartões").
- Clique = insere **no centro da vista**, já selecionado (pronto para arrastar para o lugar certo), e fecha o painel. Arrastar
  a miniatura para a lousa = insere onde soltar. Inserir é 1 passo de desfazer.
- Nada nasce embaixo de um terminal: se o centro da vista estiver ocupado por terminal, o template desliza para o espaço livre
  mais próximo (reusa `lugarLivre`, só para templates). É a única exceção ao "nasce onde clicou".
- Cada template traz **2 perguntas prontas** que aparecem como texto sugerido no popover de IA (3.2) quando a seleção está
  dentro dele. É o que liga "planejar" a "desenvolver" sem o usuário ter de inventar o prompt.

### 4.2 A lista final: 12 templates

Critério do corte (a partir dos 14 candidatos de `01-referencias.md`): utilidade para quem desenvolve com agente > popularidade
no Miro. Saíram **Start/Stop/Continue** (a Retro Barco cobre, e retro é rara para um dono só) e **Decisão rápida** (vira um
uso do Brainstorm + Matriz). Ficaram fora também o mapa de empatia (luxo).

Legenda dos desenhos: `[ ]` cartão/forma, `▢` sticky, `( )` elipse, `< >` losango, `══` título de frame, `→` seta.
Cor entre parênteses quando importa.

---

**1. Kanban** · Planejar · *A fazer, Fazendo, Feito*

```
══ Tarefas ════════════════════════════════════
 ══ A fazer ══   ══ Fazendo ══   ══ Feito ══
 [cartão]        [cartão]        [cartão]
 [cartão]        [cartão]
 [cartão]
```
- Frame "Tarefas"; 3 frames-coluna "A fazer", "Fazendo", "Feito" (títulos Giz).
- A fazer (Amarelo): "Escrever o critério de pronto da tarefa", "Revisar o pedido com o agente", "Separar a tarefa em passos pequenos".
- Fazendo (Azul): "Implementar a primeira fatia", "Escrever os testes da regra".
- Feito (Menta): "Ler o código atual".
- Perguntas ao agente: "Execute o primeiro cartão de 'A fazer' e me diga quando terminar." / "Quebre estes cartões em passos de no máximo 1 hora."

**2. Fluxo (Mapeamento)** · Fluxos e mapas · *a referência "Mapping"*

```
══ Mapeamento ══════════════════════════════════
 (Início) → [Etapa 1] → [Etapa 2] → <Decisão?> → [Etapa 3] → (Fim)
                                       ↓ não
                                   ▢ Dúvida
```
- (Início) Limão: "O usuário chega". [Etapa 1] Azul: "Entende o problema". [Etapa 2] Lilás: "Tenta resolver sozinho".
- <Decisão> Coral: "Deu certo?". [Etapa 3] Azul: "Pede ajuda". (Fim) Menta: "Resolvido".
- Setas: "sim" de Decisão para Fim, "não" para Etapa 3. Sticky Amarelo: "Dúvida: onde ele desiste?".
- Perguntas: "Aponte as etapas sem saída ou sem dono neste fluxo." / "Transforme este fluxo em tarefas para o código do repo."

**3. Brainstorm** · Planejar

```
           ▢ Pergunta central (Giz)
 ══ Ideias ══════════════   ══ Grupos ══════
  ▢ ▢ ▢ ▢                    (vazio: o agente
  ▢ ▢ ▢ ▢                     agrupa aqui)
```
- Sticky Giz grande: "Como podemos… ?".
- 8 stickies em 4 cores (Amarelo, Limão, Azul, Coral), todos com "Ideia" e um exemplo no primeiro: "Ideia: começar pelo caso mais simples".
- Frame "Grupos" vazio com texto ardósia: "Selecione as ideias e peça 'Agrupar por tema'".
- Perguntas: "Agrupe estas ideias por tema e dê um nome a cada grupo." / "Complete com mais 10 ideias diferentes das que estão aqui."

**4. Mapa de jornada** · Fluxos e mapas

```
══ Jornada ═════════════════════════════════════════════
           Descobrir  Avaliar  Começar  Usar  Voltar
 Ações     ▢          ▢        ▢        ▢     ▢
 Sente     ▢          ▢        ▢        ▢     ▢
 Dores     ▢          ▢        ▢        ▢     ▢
 Ideias    ▢          ▢        ▢        ▢     ▢
```
- 5 cartões-etapa Lilás no topo: "Descobrir", "Avaliar", "Começar", "Usar", "Voltar".
- 4 faixas (rótulos de texto à esquerda): "O que faz", "O que sente", "Dores", "Oportunidades".
- Stickies: faixa "O que faz" Azul ("Procura no Google"…), "O que sente" Amarelo ("Curioso", "Desconfiado"…), "Dores" Coral ("Não acha o preço"…), "Oportunidades" Menta (vazios com "Ideia").
- Perguntas: "Pesquise dores reais de quem passa por estas etapas e cite as fontes." / "Proponha uma oportunidade para cada dor."

**5. Retrospectiva Barco** · Retros

```
══ Retrospectiva ═══════════════════════════════
  ══ Vento (o que nos empurrou) ══   ══ Ilha (aonde queremos chegar) ══
  ══ Âncora (o que nos segurou) ══   ══ Rochas (riscos à frente) ══
```
- 4 frames, cada um com 2 stickies: Vento (Menta) "Testes rodando rápido"; Âncora (Coral) "Tarefas grandes demais"; Rochas (Amarelo) "Dependência sem teste"; Ilha (Azul) "Versão estável no fim do mês".
- Perguntas: "Transforme cada âncora em uma tarefa concreta." / "Leia o diário do mês e preencha o vento e a âncora."

**6. Roadmap** · Planejar

```
══ Roadmap ════════════════════════════════════
            Agora      Próximo     Depois      Talvez
 Produto    [ ]        [ ]         [ ]
 Técnico    [ ]        [ ]                     [ ]
```
- 4 colunas-frame: "Agora", "Próximo", "Depois", "Talvez". 2 faixas: "Produto", "Técnico".
- Cartões Azul (Produto): "Primeira versão do recurso", "Ajustes pelo uso"; Lilás (Técnico): "Medir desempenho", "Pagar dívida de testes".
- Perguntas: "Estime cada cartão em dias e aponte dependências." / "O que do 'Agora' já está no código? Confira o repo."

**7. Matriz esforço x impacto** · Planejar

```
══ Priorizar ════════════════════════
  impacto ↑
   ┌ Faça já ──────┬ Planeje ───────┐
   │ ▢ ▢           │ ▢              │
   ├ Se sobrar ────┼ Evite ─────────┤
   │ ▢             │ ▢ ▢            │
   └───────────────┴────────────────┘ esforço →
```
- 4 quadrantes com título: "Faça já" (Menta, pouco esforço e muito impacto), "Planeje" (Azul), "Se sobrar" (Amarelo), "Evite" (Coral).
- 6 stickies Giz soltos fora da matriz: "Item 1" a "Item 6".
- Perguntas: "Ordene o backlog pela posição dos stickies." / "Sugira o quadrante de cada item e explique em uma linha." (Exige mandar coordenadas ao agente, ver 01, 3.4.)

**8. Mapa de histórias** · Planejar

```
══ Mapa de histórias ═════════════════════════
 [Atividade 1]   [Atividade 2]   [Atividade 3]     ← espinha (Lilás)
 ▢ história      ▢ história      ▢ história
 ─────────────── Versão 1 ─────────────────────
 ▢ história      ▢ história
 ─────────────── Versão 2 ─────────────────────
```
- Espinha Lilás: "Encontrar", "Escolher", "Concluir". Histórias Amarelo: "Como usuário, quero… para…" (uma por coluna em cada faixa).
- Faixas de texto: "Versão 1", "Versão 2".
- Perguntas: "Escreva 3 histórias para cada atividade." / "Recorte a menor Versão 1 que já entrega valor."

**9. Arquitetura simples** · Fluxos e mapas

```
══ Sistema ═════════════════════════════════
 [Tela] → [Servidor] → (Banco)
              ↓
          [Serviço externo]
```
- Cartão Azul "Tela (front)", cartão Lilás "Servidor (API)", elipse Menta "Banco de dados", cartão Coral "Serviço externo" fora do frame "Fronteira do sistema".
- Setas com rótulo: "HTTP", "SQL", "webhook".
- Perguntas: "Confira este desenho com o código do repo e aponte o que está diferente." / "Liste os riscos de cada ligação."

**10. Mapa mental** · Fluxos e mapas

```
            ▢ ramo   ▢ ramo
               ↖    ↗
   ▢ ramo ←  (Tema)  → ▢ ramo
               ↙    ↘
            ▢ ramo   ▢ ramo
```
- Elipse Limão central: "Tema". 6 ramos em cartões nas 6 cores restantes: "Quem usa", "Problema", "Ideias", "Riscos", "Perguntas", "Próximo passo". Setas curvas.
- Perguntas: "Expanda o ramo selecionado em 5 sub-ramos." / "Resuma este mapa em um parágrafo."

**11. Plano de feature** · Planejar

```
══ Plano de feature ═══════════════════════════
 ══ Problema ══   ══ Para quem ══   ══ Pronto quando ══
 ══ Escopo ══     ══ Fora ══        ══ Riscos ══
```
- 6 frames com 1 bloco de texto guia cada: "Problema: o que dói hoje, em uma frase"; "Para quem: quem sente a dor"; "Pronto quando: como saber que funcionou"; "Escopo: o que entra"; "Fora: o que não entra agora"; "Riscos: o que pode dar errado".
- Perguntas: "Transforme este plano em tarefas no formato de docs/plano/." / "Critique este plano: o que está vago ou faltando?"
- É o template mais "Mãozinha": termina num pedido para o agente de código.

**12. Painel de status** · Painéis

```
══ Status do projeto ═══════════════════════════
 [Objetivo ............................................]
 [Resultado 1   60%]  [Resultado 2   30%]  [Resultado 3  90%]
 ● No prazo   ● Atenção   ● Atrasado
 [Próximas decisões .................................]
```
- Cartão Giz largo: "Objetivo: o que queremos até o fim do mês".
- 3 cartões Ardósia: "Resultado 1 · 0%", "Resultado 2 · 0%", "Resultado 3 · 0%", cada um com selo de status em pílula com ponto + texto ("No prazo" verde, "Atenção" âmbar, "Atrasado" vermelho; nunca só a cor).
- Bloco de texto: "Próximas decisões".
- Perguntas: "Atualize o status lendo o ESTADO.md e os testes do repo." / "O que está em risco esta semana?"

Fica para depois (V2): Start/Stop/Continue, Decisão rápida, Mapa de empatia, "Salvar seleção como template".

---

## 5. Destino da nota atual

**Recomendação: migrar todas as notas para "bloco de texto", sem perder nenhuma, e tirar o botão "+ Nota".**

Motivos:
1. **A nota já é o bloco de texto.** Markdown seguro, edição no lugar, salvar com atraso, redimensionar: tudo que o bloco de texto
   precisa (02, tabela final). Remover para reconstruir igual é retrabalho.
2. **Remover também exige migração.** Quem tiver nota no `estado.json` perderia o texto. Não há evidência de uso (02, 2.3), mas
   também não há de não uso; apagar texto do usuário em silêncio é o pior erro possível num app que guarda trabalho.
3. **O que "não faz sentido hoje" é o "➤ Mandar", não a nota.** Ele manda para "os selecionados ou o último em que você clicou",
   um alvo invisível. No desenho novo isso vira a barra flutuante ("Mandar para ▾", destino explícito) e o "Mandar de novo" do
   bloco ligado por seta (3.5). O defeito some sem perder o objeto.

Como migrar (na leitura do estado, uma vez): cada `Nota {id, texto, caixa}` vira `Bloco {tipo: 'texto', id, texto, caixa,
cor: 'ardosia'}`. O papel âmbar escuro (`--nota-fundo`) sai; a cor Ardósia é a mais parecida em sobriedade. Guardar cópia
`.antes-` do estado. Regras do 02, seção 3: app antigo abrindo estado novo perde a lista nova, então registrar em
`docs/DECISOES.md`. A prova `provas/cenarios/notas.js` vira a prova do bloco de texto (mesmo roteiro: criar, escrever, fechar,
reabrir, texto continua lá).

---

## 6. Convivência com os quadros-terminal e acessibilidade

### 6.1 Tamanho e escala

- Terminal típico: 720x420 (print). Cartão 220x120, sticky 200x200: um terminal ocupa a área de ~10 cartões. Os templates foram
  dimensionados para caber "ao lado de um terminal" na vista 100% de 1440px: Kanban 960x560, Fluxo 1100x420.
- Texto base dos blocos 15px (o terminal usa ~12-13px de mono). Em zoom 1 o planejamento lê melhor que o terminal; está certo,
  é o lugar de ler de longe.

### 6.2 Ordem de camada (z-order)

Três camadas fixas, de baixo para cima: **frames → setas e blocos → terminais**. Dentro de cada camada vale a ordem do usuário
(Ctrl+] / Ctrl+[). Selecionar um bloco o eleva **dentro da camada**, nunca acima de um terminal (hoje `elevateNodesOnSelect`
poria; precisa de `zIndex` por camada). Motivo: um sticky cobrindo o prompt do Claude é pior que um terminal cobrindo um sticky,
porque o terminal é onde se digita. Furo: frame **sempre atrás** impede "frame por cima de um terminal" como moldura; aceito.

### 6.3 Zoom: dá para ler de longe?

Faixas de detalhe, no mesmo espírito da "vista de cima" dos terminais (D46):

| Zoom | Blocos | Frame |
|---|---|---|
| ≥ 0,6 | normal | título normal |
| 0,35 a 0,6 | sticky e cartão mostram só a 1ª linha, com letra que **cresce** para compensar (até 2,2x), sem markdown | título em tamanho de tela fixo (16px), fundo do frame um pouco mais forte |
| < 0,35 | só a cor e a forma (sem texto); setas finas | só o título, grande, como etiqueta de mapa; é assim que se navega |

Conta honesta: em zoom 0,2 (o mínimo do app), um cartão de 220px vira 44px de tela: não cabe texto legível. A navegação de
longe é **pelos títulos de frame**, não pelos cartões. Por isso todo template tem frame com nome.

### 6.4 Acessibilidade

- **Teclado:** foco na lousa (clique no vazio ou F6 a partir do topo). Tab percorre os blocos **do frame atual** em ordem de
  leitura (de cima para baixo, esquerda para direita, calculada por geometria); Shift+Tab volta; Enter edita; Esc sai; setas
  movem. Ctrl+Shift+? mostra todos os atalhos. Na barra vertical, `role=toolbar` com setas para cima/baixo (tabindex móvel).
  Na barra flutuante, Tab entra nela a partir do bloco selecionado (Alt+Enter atalho direto).
- **Foco visível:** anel de 2px `--destaque` com 3px de afastamento, em bloco, botão e seta. Nunca só a mudança de cor.
- **Leitor de tela:** cada bloco tem `aria-label` "Sticky amarelo: <texto>" ou "Cartão azul no frame Tarefas: <texto>"; seta
  "Seta de <origem> para <destino>, rótulo <x>". Inserir template anuncia "Kanban inserido, 9 blocos" (`role=status`).
- **Contraste:** paleta da seção 2.3 (todas ≥ 8:1 no texto); título de frame `--cabecalho-texto` sobre `--painel` (~14:1);
  selos de status com texto e ponto, nunca só cor; bloco Ardósia com borda de 3:1 contra a lousa.
- **Movimento:** pulsar da seta, subida dos blocos e deslize da vista desligam com `prefers-reduced-motion`.

---

## 7. Riscos de usabilidade e o que fica fora da V1

### 7.1 Riscos (do maior para o menor)

1. **Atalho de letra roubando digitação do terminal** (ou o contrário). Se acontecer uma vez, o Sidney perde a confiança nas
   duas coisas. Regra 0.2 + prova automática antes de qualquer outra coisa.
2. **"O agente bagunçou meu quadro".** Mitigado por: só cria, nunca altera; tudo num frame novo; lote = 1 desfazer; faixa
   Manter/Desfazer; limite de 40. Sem desfazer pronto, o gesto de IA **não** deve ir para o ar.
3. **Arrastar no vazio: mover ou laçar?** Duas ferramentas resolvem no papel, mas quem alterna entre "lousa de terminais" e
   "planejamento" vai errar o modo. Medir com o Sidney na primeira semana; o indicador do modo atual precisa ser visível (o botão
   ativo na barra e o cursor).
4. **Clique dentro do frame** (selecionar o frame ou fazer laço dentro?) é o detalhe que mais irrita em ferramentas de quadro.
   Regra 2.6; precisa de protótipo de interação, não só de desenho.
5. **Cores de bloco competindo com cores de conta.** Azul e verde já significam "conta" na borda dos terminais. Pode gerar leitura
   errada de "este cartão é da conta Principal".
6. **Privacidade entre contas pela seta "contexto".** O desenho faz da seta a autorização: o agente só lê o que está ligado a ele.
   Se a regra for "lê o frame inteiro", um agente da conta da empresa pode ler um plano pessoal que esteja no mesmo frame. O
   popover de 3.2 deve dizer "4 blocos" e o selo "lido por" deve mostrar exatamente o que foi lido.
7. **Assimetria Claude x Codex** (3.4): Pesquisar/Criar só com Claude. Ou se explica bem, ou se esconde para Codex.
8. **Duas formas de "mandar texto a vários agentes"**: a `BarraEnvio` de hoje (2+ terminais selecionados, frase digitada) e a barra
   flutuante (blocos selecionados). Regra: com só terminais na seleção, aparece a BarraEnvio de hoje; com blocos, a barra flutuante.
   Nunca as duas ao mesmo tempo.
9. **Desempenho**: 12 templates inseridos = ~150 blocos + 5 terminais. Não medido (02, 1.6). Cenário `provas/blocos-300` antes de
   prometer.
10. **Duplo clique no vazio** continua abrindo "Novo quadro". Quem vem do Miro espera nada ou criar texto. Mantido para não quebrar
    hábito; anotado.

### 7.2 Fora da V1 (com motivo)

| Fora | Por quê |
|---|---|
| Caneta livre, borracha, marca-texto | Caro no React Flow (02, risco 3) e pouco útil para planejar software |
| Imagem e colar print na lousa | Decisão nova de segurança (CSP, caminho de arquivo); o terminal já aceita print |
| Seta com cotovelo, seta solta no vazio | Exige nó-ponto; "soltar no vazio cria sticky" cobre o caso comum |
| Guias inteligentes, alinhar e distribuir | Bom, mas não é o básico; V1 tem só "encaixar na grade de 8px" com Alt para soltar |
| Agente editando ou apagando blocos do usuário | Confiança primeiro; V2 com pré-visualização de mudança |
| Codex lendo/escrevendo blocos | Sem MCP no Codex hoje |
| Editor de template / salvar como template | V2; a V1 prova se os 12 são usados |
| Comentários, votação, timer, cursores | App de um dono só |
| Tabela, texto rico com barra de formatação | Markdown leve cobre |
| Exportar (PNG, PDF, markdown) | Útil, mas depois; o agente pode gerar markdown a partir da seleção |
| Vários quadros/páginas de planejamento | Uma lousa só; vistas salvas (Ctrl+K) já fazem papel de "ir para o planejamento" |

### 7.3 O que ficou fraco nesta entrega

- **Nenhum teste com usuário.** As decisões 0.1 (Mão como padrão) e 6.2 (frames sempre atrás) são palpite informado.
- O protótipo é **estático**: mostra a aparência e alguns cliques, não prova arrastar, conectar, laço dentro de frame nem o comportamento
  do zoom. São justamente as interações de maior risco.
- Os textos iniciais dos templates são genéricos de propósito; vale o Sidney trocar 2 ou 3 pelos casos reais dele antes de construir.
- A ordem de fatias de implementação não está aqui (é do plano técnico), mas a dependência é clara: modelo e persistência de blocos →
  texto/sticky/forma → setas → frame → desfazer → templates → gesto de IA (só depois do desfazer).
