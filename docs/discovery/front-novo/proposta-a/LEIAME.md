# Proposta A: Órbita

Protótipo em um HTML único (`index.html`, 1.678 linhas, sem nenhuma requisição externa). Abra direto no navegador.
Atalhos na URL: `#tema=galaxia|folha|grafite`, `#config` (ou `#config=contas`, `terminal`, `agentes`, `atalhos`,
`atualizacao`), `#vazio`, `#ilha` (ilha aberta), `#painel=agentes|historico|arquivos|leitor`, `#paleta`, `#parado`
(sem movimento) e, do planejamento, `#selecao` (barra da seleção + "Mandar ao agente"), `#templates` (painel de
templates) e `#plano` (Kanban recém-inserido + paleta de cores; use com `#tema=folha&plano`).
Prints: `print-galaxia.png`, `print-folha.png` (ilha aberta), `print-grafite.png`, `print-config.png`,
`print-vazio.png`, `print-selecao.png`, `print-templates.png` e `print-planejamento-folha.png`. O ícone fica em
`icone.svg`. Atualizada em 07/12/2026 com a lousa de planejamento real (ver `../ADENDO-PLANEJAMENTO.md`).

## Conceito

1. O Mãozinha é um **centro de controle**: você é a base, e os agentes são satélites em órbita.
2. A marca (r4, aprovada em 07/12/2026) é uma mão cinza, universal, com a palma para cima, segurando um cristal coral:
   "deixa que eu te dou uma mãozinha nisso". Ela vem do Gemini (original em `gemini-logo-r4-original.png`), e os
   recortes ficam em `marca/`: `logo-*.png` (ilustração inteira, com antebraço), `icone-*.png` (o **ícone**: só a mão, sem
   pulso, recortada em círculo; é o que aparece ao lado do nome e em todo `#logo-escuro`), `icone-app-*.png` (quadrado
   arredondado, para o instalador e a barra de tarefas; original em `gemini-icone-r5-original.png`), `ag-<estado>.png`
   (os 5 gestos das orbes: trabalhando, esperando, pronto, dormindo, encerrado) e `carregando-1..8.png` (a abertura).
   `icone.svg` embute o `icone-app-256.png`. Ao abrir o protótipo aparece a **abertura** (a mão segura o cristal, fecha
   e abre de novo, num laço de ida e volta, sem troca de câmera), que dura cerca de 5 s e some com um clique ou Esc; `index.html#abertura` deixa a
   abertura repetindo. O vídeo dela está em `carregamento-r5.mp4` (e 3 vezes seguidas em `carregamento-r5-3x.mp4`); os originais do
   Gemini em resolução cheia são os `gemini-*-original.png`.
3. A lousa é o espaço. Os quadros flutuam nela, e as barras são instrumentos que pairam por cima, sem moldura de janela.
4. O estado de cada agente vira uma **orbe com o gesto da mão** (`marca/ag-<estado>.png`), e o cristal muda de cor:
   coral quando ele trabalha (o cristal pulsa rápido), âmbar quando espera você (um ponto pisca no canto), verde quando
   termina, azul quando dorme (pulso lento) e cinza, parado, quando encerra. Um reflexo e um halo na cor do estado dão o
   brilho. Sempre com texto junto.
5. No topo fica uma **ilha** que resume tudo em uma linha (trabalhando, esperando, prontos e a cota das contas) e
   abre com o detalhe.
6. Embaixo fica um **dock** só com os agentes (um orbe por quadro) e "Pedir colegas". As ferramentas da lousa
   ficam na **barra vertical** da borda esquerda; as listas, num **trilho** no topo, ao lado da marca.
7. São três temas: **Galáxia** (céu com parallax e nebulosa discreta, acento ciano), **Folha** (papel claro
   pontilhado, acento azul tinta) e **Grafite** (escuro sóbrio, sem céu).
8. Há uma única cor de destaque por tema. Verde, âmbar e vermelho ficam só para o que eles significam.
9. O 3D informa, não enfeita: o quadro inclina no hover e ao arrastar, um quadro ampliado vem para a frente e o kanban
   aparece virando o quadro.
10. As configurações viram um lugar próprio, com navegação, em vez de popovers espalhados pela barra.

## Decisões de UX

- **Ilha no lugar da barra de contas.** Hoje a barra mostra as contas, a cota, a fila de prontos e o aviso de
  atualização em pedaços separados. A ilha junta tudo:
  - fechada: os contadores e um anel de cota por conta;
  - aberta: "Esperando você" e "Prontos", com o botão "Ir" que leva ao quadro, mais as barras de cota com o horário
    de reset e o aviso "Versão pronta · Reiniciar".
  
  Cada informação aparece uma vez só.
- **O trilho subiu para o topo.** A borda esquerda agora é da barra de ferramentas (mesmo lugar do app). Agentes,
  histórico, arquivos e o leitor de markdown continuam sendo **listas longas**, então abrem em gaveta alta; só o
  botão mudou de lugar.
  - O trilho é uma pílula horizontal de 4 ícones, com contador, colada na marca.
  - A gaveta abre **por cima** da lousa, sem empurrar o conteúdo (gosto do Sidney).
  - O leitor de markdown usa a mesma gaveta, em modo largo (520px).
- **Barra vertical e dock sem repetição.** A barra (esquerda) tem os 4 grupos do app: modo (Selecionar, Mão),
  criar (Sticky, Texto, Forma, Frame), Templates, Desfazer/Refazer. O zoom fica embaixo à esquerda; o minimapa
  embaixo à direita, minimizável. O dock fica só com **o que não é ferramenta**: um orbe por agente (clicar leva ao
  quadro, a dica diz "nome · estado") e "Pedir colegas". Nenhum botão aparece nos dois.
- **Sem "Novo quadro" fixo e sem nota.** Quadro novo é duplo clique na lousa, Ctrl+K "Novo quadro" ou o estado
  vazio. A nota antiga virou bloco de texto.
- **Quadro de terminal:**
  - **Cabeçalho:** orbe, nome e papel, pasta e ações em ícones (kanban, celular, print, juntar cópia, ampliar,
    fechar).
  - **Linha de chips:** estado em texto, conta, modelo com esforço em 5 barrinhas, time e anel de contexto em %.
  - **Corpo e rodapé:** terminal liso; embaixo, as mensagens prontas e o campo de envio em pílula.
  - **Fechar o quadro:** é preciso **segurar** o botão por 0,7s (hold-to-delete), o que evita fechar sem querer.
  - **Quadro dormindo:** o texto fica borrado, com "Acordar" por cima.
- **Configurações com menu próprio:** navegação à esquerda com busca, nas seções Aparência, Contas, Terminal, Agentes
  e times, Atalhos e Atualização e sobre.
  - Em Aparência, cada tema tem uma **prévia 3D** da lousa em CSS. A letra do terminal tem prévia ao vivo, e há 4
    paletas de terminal, todas acima de 4,5:1.
  - O resto continua a valer: as mudanças entram na hora, e o Esc fecha.
- **Lousa vazia:** a marca em órbita (3D em CSS), a pergunta "Por onde começamos?", o recado "dê um duplo clique em
  qualquer ponto da lousa para abrir um quadro ali" e 4 cartões: um agente, duas contas lado a lado, time com líder
  e "Começar por um template" (abre o painel de templates).
- **Pedido de colegas:** aviso de agente (toast) acima do minimapa, com "Abrir em quadros" ou "Mesmo terminal".
- **Paleta Ctrl+K:** comandos e agentes na mesma busca.
- **Janelas:** novo quadro (conta, repo e pasta), juntar cópia (diff) e celular (QR).

### Onde cada item do inventário ficou

| Item do BRIEF | Lugar na proposta |
|---|---|
| Contas, login, cota % e reset | Ilha (anéis e barras) e Configurações › Contas |
| Tema, tamanho da letra e paleta | Bolinhas de tema no topo e Configurações › Aparência |
| Fila de prontos e aviso de atualização | Ilha aberta |
| Agentes, histórico e arquivos | Trilho e gaveta |
| Leitor de markdown | Gaveta larga ("leitor") |
| Cabeçalho do quadro, modelo, esforço e estados | Quadro (orbe, chips e ações) |
| Anel de contexto | Chip redondo à direita do quadro |
| Mensagens prontas | Rodapé do quadro |
| Times e linhas de repasse | Chip de time no quadro, linha tracejada com rótulo |
| Paleta, minimapa e zoom | Ctrl+K, canto inferior direito (minimizável) e canto inferior esquerdo |
| Novo quadro | Duplo clique na lousa, Ctrl+K e estado vazio (sem botão fixo) |
| Juntar cópia, pedido de colegas e nova conta | Janelas, aviso e Configurações › Contas |
| Ferramentas da lousa (modo, criar, templates, desfazer) | Barra vertical na borda esquerda |
| Blocos, frames, conectores, seleção | Lousa (ver "Planejamento") |
| Agentes abertos | Dock (um orbe por quadro) |

## Planejamento

O que entrou, na ordem do critério de pronto do adendo:

1. **Barra vertical** (`nav.ferramentas`): pílula de vidro na borda esquerda, centrada na altura, com 4 grupos
   separados por traço. Só o modo atual fica aceso (fundo de acento). Os ícones são da família da marca (24px,
   traço 1,75): seta, mão, sticky com a dobra, "T", círculo + quadrado, cerquilha de frame, 4 quadradinhos com "+"
   para templates, setas curvas. Refazer aparece desabilitado (nada a refazer). Os criadores não "prendem": criam no
   centro da vista e o modo continua o mesmo (nenhum botão de criar fica aceso).
2. **Lousa de exemplo com planejamento de verdade:**
   - frame **"Tarefas"** (Kanban) com 3 frames de coluna (A fazer, Fazendo, Feito) e 6 stickies em amarelo,
     laranja, azul e verde, **ligado ao Claude 51 por uma linha com rótulo "tarefas"**;
   - frame **"Arquitetura proposta"**, desenhado pelo agente Arquiteto, com 6 formas (retângulo arredondado,
     losango, hexágono, elipse, paralelogramo, cilindro) e 5 conectores sólidos com seta, 2 com rótulo (sim/não).
   - Título do frame fora da caixa, em cima à esquerda, com cerquilha e contagem; o corpo deixa o clique passar
     (`pointer-events:none`) e só o título arrasta o frame.
3. **Barra da seleção + "Mandar ao agente"** (`#selecao`): 3 stickies selecionados com alças azuis e contorno de
   grupo. Barra: cor ▾ (amostra da cor), borda ▾, forma ▾ (só aparece se todos forem forma), "Aa Leitura" ▾,
   duplicar, frente, trás, apagar, e o grupo de IA destacado ("Mandar ao agente" com avião de papel e "Abrir
   agente", que some com mais de 1 bloco). O popover tem "Para: Claude 51 ▾", "A partir de 3 blocos", a caixa do
   pedido, **2 perguntas prontas do Kanban** clicáveis (preenchem a caixa) e "Mandar ↵".
4. **Painel de Templates** (`#templates`): abre ao lado da barra, com título, busca, chips das 4 categorias com
   contagem (Planejar 6, Fluxos e mapas 4, Painéis 1, Retros 1) e as 12 miniaturas. Cada miniatura é um SVG
   desenhado com as cores de bloco do tema, inclinado em `rotateX` (profundidade) que se endireita no hover. Busca
   e chips filtram de verdade. Clicar insere e mostra o aviso "Kanban inserido, 10 blocos".
5. **Agente desenha na lousa:** aviso no topo "Arquiteto criou 7 blocos em 'Arquitetura proposta' · Desfazer", com
   o orbe do agente. O frame dele tem contorno tracejado lilás (cor do time) e um **selo de autoria** ao lado do
   título (mini-orbe + nome). A linha "desenhou" liga o frame ao quadro do Arquiteto.
6. **10 cores com versão por tema:** amarelo, laranja, vermelho, rosa, roxo, azul, verde, cinza, branco, giz.
   Na Galáxia e no Grafite são tons escuros saturados com texto claro (sticky "brilha" pouco sobre o céu); na Folha,
   pastéis com texto escuro. São tokens `--b-<cor>` por tema, não filtro. A paleta abre pelo botão de cor
   (`print-planejamento-folha.png`).
7. **Removidos:** "+ Novo quadro" do dock, "+ Nota" e a nota escrita à mão. O vazio ensina o duplo clique; o
   Ctrl+K tem "Novo quadro (ou duplo clique na lousa)", "Inserir template" e "Novo sticky".
8. **3D contido:** o bloco arrastado sobe 4px e gira 1 grau com sombra maior; as miniaturas de template têm
   profundidade. Nada de WebGL. Com `prefers-reduced-motion`, o bloco não gira nem sobe e as miniaturas ficam planas.

Também corrigi duas críticas da versão anterior:
- **Ilha larga e baixa:** aberta, ela usa 4 colunas lado a lado (Esperando você, Prontos, Cota, Atualização) e tem
  ~225px de altura em vez de uma coluna comprida. No `#ilha` a vista desce para nenhum quadro ficar coberto, e os
  avisos somem enquanto ela está aberta.
- **Minimapa de verdade:** retângulos finos com a cor do estado de cada quadro, os frames em cinza, o retângulo
  tracejado da vista, cabeçalho "Mapa" e botão para minimizar.

## O 3D com 12 terminais e com reduced-motion

- **Nenhum contexto WebGL novo.** Todo o 3D é CSS (`perspective`, `rotateX/Y` e `translateZ`). O céu é **um único**
  canvas 2D atrás da lousa, que existe só no tema Galáxia.
- **O céu:**
  - redesenha a cerca de 30fps;
  - para quando o tema não é Galáxia, a janela fica oculta (`visibilitychange`) ou o reduced-motion está ligado;
  - com a lousa parada, só redesenha quando você arrasta ou dá zoom (parallax).
  
  A nebulosa é desenhada uma vez e reaproveitada.
- **Com 12 terminais**, só o quadro sob o cursor (ou o que está sendo arrastado) recebe a inclinação. Os outros ficam
  com `transform` plano, então o custo não cresce com o número de quadros.
- **Com `prefers-reduced-motion`** (ou `#parado`, ou a chave "Céu em movimento" desligada):
  - sem inclinação, sem satélite girando e sem órbitas nas boas-vindas;
  - o céu vira uma imagem parada;
  - as entradas aparecem sem subir.
  
  O estado continua legível, porque cada orbe tem ícone e texto.
- **O texto do terminal nunca fica atrás de estrelas.** O fundo do terminal é liso em todo tema. Contraste medido
  (pior e melhor cor de texto):

  | Tema | Pior cor | Melhor cor |
  |---|---|---|
  | Galáxia | 6,52:1 | 16,0:1 |
  | Folha | 5,83:1 | 15,5:1 |
  | Grafite | 6,23:1 | 14,5:1 |

## Libs (se virar código de verdade)

| Lib | Por quê | Alternativa sem lib |
|---|---|---|
| `motion` (Framer Motion 12) | Molas da ilha (animar a largura), entrada escalonada e o virar do kanban | Dá para fazer em CSS, como no protótipo, mas a ilha não anima a largura |
| Ícones: o sprite próprio (40 símbolos, 24px, traço 1,75, `currentColor`) | Família coerente com a marca, sem dependência | `lucide-react` tem a mesma grade e espessura, se preferirem não manter os SVGs |
| **Sem** `three` / `@react-three/fiber` | Cada cena WebGL tira um contexto dos terminais (teto de ~16) | Tudo em CSS 3D, mais um canvas 2D |

Toda lib nova entra só registrada em `docs/DECISOES.md`. Nenhuma é nativa.

## O que ficou fraco

- **Ícone em 16px:** a mão vira uma mancha branca com um ponto amarelo. Precisa de uma versão própria para 16 px
  (só o azulejo `›_` com a ponta dos dedos, por exemplo).
- **Texto inclinado:** durante a inclinação 3D, o texto do terminal fica levemente borrado (rasterização do
  `transform`). No app, a inclinação deveria valer só para a moldura, ou ser desligada enquanto se digita.
- **Blur dos vidros:** o `backdrop-filter` das barras custa GPU. Com 12 terminais, é o primeiro corte a fazer
  Aqui o blur está só nas barras e na ilha, mas não medi o custo: é uma hipótese a medir no app.
- **Ilha sem molas:** ela abre trocando de bloco, sem animar a largura. Falta a mola que dá a sensação de "ilha
  dinâmica".
- **Prints sem animação de entrada:** no navegador sem janela, a animação de entrada fica desligada (o tempo virtual
  parava no meio dela). Ao vivo, ela roda normalmente.
- **Tema Folha:** o pontilhado é bonito de perto, mas com zoom baixo vira ruído cinza. Seria bom esmaecê-lo abaixo
  de 50%.

### O que ficou fraco no planejamento

- **A barra da seleção cobre o que está em volta.** Ela flutua logo acima da seleção; quando o bloco está no topo de
  um frame, cobre o título do frame ("Tarefas" some em `print-planejamento-folha.png`) e o cabeçalho da coluna. O
  app precisaria pular para baixo da seleção quando houver título embaixo da barra.
- **O popover "Mandar ao agente" cobre a coluna vizinha.** Ancorei no botão, não à direita da barra, para ele não
  tapar os stickies selecionados; mesmo assim ele encosta na borda do terceiro sticky e esconde "Fazendo"/"Feito".
- **Formas do agente não andam com o frame.** No protótipo as formas são irmãs do frame, não filhas: arrastar
  "Arquitetura proposta" deixa as formas para trás. O Kanban está certo (stickies dentro das colunas).
- **"Desfazer" do aviso não desfaz.** Só fecha o aviso. O protótipo não tem histórico.
- **Conectores não se criam.** As bolinhas das 4 laterais aparecem no sticky selecionado (`#plano`), mas arrastar
  delas não puxa linha, e clicar numa linha não abre o menu dela (estilo, ponta, cor). Só desenhei o estado parado.
- **Miniaturas feitas à mão.** São 12 SVGs esquemáticos; dão a ideia, mas não são o template de verdade reduzido.
  No app, o certo é renderizar o próprio template em escala.
- **Dock e ilha repetem os agentes em parte.** Os orbes do dock e as linhas da ilha mostram o mesmo estado. A
  justificativa é que o dock é navegação (um clique leva ao quadro) e a ilha é resumo, mas um revisor pode achar que
  é informação duplicada. Alternativa: dock só com "Pedir colegas" e o resumo.
- **Cores escuras na Galáxia são parecidas entre si.** Laranja e vermelho, e azul e roxo, ficam próximos em tom
  escuro; o nome aparece no título da paleta, mas na lousa a distinção depende do matiz. Faltou medir a diferença.
- **Prints em headless são instáveis com transição.** O primeiro print da Folha saiu com o fundo preto (a transição
  de 0,4s do tema). Desliguei as transições no modo sem janela; ao vivo, a troca de tema continua animada.
- **Fontes da seleção são só rótulo.** "Aa Leitura ▾" não abre a lista das 8 fontes, nem o tamanho de texto aparece
  (só existe para bloco de texto, e a seleção do exemplo são stickies).
