# Proposta B: Ateliê

Abra `index.html` direto no navegador. Os parâmetros do endereço podem ser combinados com `&`:

- tema: `#tema=folha`, `#tema=galaxia` ou `#tema=nanquim`;
- telas: `#config`, `#vazio`, `#leitor`, `#novo`, `#juntar`, `#colegas`, `#conta`, `#paleta` e `#pedido` (torrada do pedido de colegas);
- planejamento: `#selecao` (3 cartões selecionados com o popover "Mandar ao agente" aberto), `#templates` (painel de templates) e `#planejamento` (zoom de 115% no Kanban, com um cartão pegado).

Por exemplo: `#tema=galaxia&config`.

Arquivos:

- `index.html`: o protótipo, sem nenhuma requisição externa;
- `icone.svg`, para fundo claro, e `icone-escuro.svg`, para fundo escuro;
- os prints `print-folha.png`, `print-galaxia.png`, `print-nanquim.png`, `print-config.png`, `print-vazio.png`, `print-selecao.png`, `print-templates.png` e `print-planejamento-folha.png`, em 1600×1000.

## Conceito em 10 linhas

1. O Mãozinha é a mesa de um ateliê, e não uma sala de controle. Você cria em cima dela, e o resto sai do caminho.
2. A lousa é papel pontilhado de caderno. O pontilhado acompanha o zoom e o arrasto, então a mesa parece física.
3. Cada quadro é um objeto: um card com raio 22, uma aba de pasta com a conta e um pedaço de fita adesiva na cor do time.
4. Quando você pega um quadro, ele sobe da mesa (CSS 3D), inclina um pouco na direção do movimento e a sombra cresce.
5. A lateral tem duas peças. O estojo, no alto, abre uma gaveta de 292 px (quadros, histórico, pastas, busca, ajustes) e começa fechado. A régua, logo abaixo, é a barra de criar da lousa de planejamento.
6. O topo é mínimo. As contas aparecem como abas de pasta com a barra da cota, e o resto se resume a busca, prontos, atualização e ajustes.
7. Stickies são papéis com dobra no canto, e frames são folhas de papel com título. Repasse entre quadros é tracejado com rótulo; seta entre formas é traço sólido.
8. FOLHA é o tema principal: branco quente, um único acento azul-caneta e sombra em duas camadas suaves.
9. GALÁXIA é o mesmo ateliê à noite, com estrelas discretas só na lousa e parallax de 0,3. Nanquim é o escuro sóbrio.
10. O ícone é um selo com a mão (luva) e o prompt `>_` gravado na palma: "a mão extra que digita por você".

## Decisões de UX

- **Estado sempre como ícone + texto**, em três lugares que não se repetem: a faixa do quadro (estado + detalhe curto), o selo na gaveta e a fila "Prontos". O quadro que espera você ganha borda âmbar. Os outros estados usam:
  - brilho azul: trabalhando;
  - verde: pronto;
  - hachura e quadro apagado: dormindo;
  - vermelho: encerrado.
- **A conta fica na aba do quadro** (letra + nome + ferramenta Claude/Codex), e não numa cor de borda. A cor da borda fica para o estado, e a fita para o time. São três canais que não brigam.
- **Os modelos e os botões do envio de mensagens prontas ficam no rodapé do quadro.** Quando o agente faz uma pergunta, as opções dele viram botões ("1. Sim", "3. Não").
- **Modelo, esforço e contexto ficam lado a lado na faixa:** a pílula do modelo, quatro barrinhas para o esforço (de low a max) e o anel com a %.
- **As ações viram ícones** no cabeçalho, sempre na mesma ordem: kanban, celular, print, juntar cópia, ampliar e fechar.
- **Configurações num lugar só:** um painel próprio de 1120 px com busca que filtra os ajustes e seis seções:
  - Aparência, com amostras de tema, tamanho da letra, paleta do terminal, movimento, ícone e família de ícones;
  - Contas;
  - Terminal;
  - Agentes e times;
  - Atalhos;
  - Atualização.

  As configurações saem da barra de cima.
- **Movimento como escolha do usuário:** Completo, Só elevação ou Nenhum. O sistema operacional pedindo menos movimento força Nenhum.
- **O estado vazio é um convite:** quatro modelos de lousa (duas contas, líder e colegas, planejamento em blocos e revisão com duas IAs), mais "Novo quadro" e "Retomar sessão recente".
- **Janelas:**
  - Novo quadro: conta → repositório → pasta, com a prévia de onde ele vai nascer;
  - Juntar cópia: diff;
  - Pedido de colegas: torrada + janela;
  - Nova conta;
  - Paleta Ctrl K.

  Todas usam o mesmo objeto de papel, com raio 22.

## Planejamento (lousa de planejamento, versão 0.4.19)

O que o app já tem (ADENDO-PLANEJAMENTO.md), vestido de Ateliê:

- **Régua vertical** à esquerda, sob o estojo, com 4 grupos separados por traço: Selecionar / Mão (dica "arrastar no vazio seleciona" ou "move a vista", tecla V); Sticky / Texto / Forma / Frame; Templates; Desfazer (Ctrl+Z) / Refazer (Ctrl+Y). Refazer aparece desligado quando não há o que refazer.
- **Não há botão fixo de "novo quadro"** nem a nota antiga. Quadro novo nasce de dois cliques no vazio da lousa, de Ctrl+K ("Novo quadro · ou dois cliques na lousa") ou do estado vazio. A dica do estado vazio diz isso.
- **Kanban "Tarefas"**: um frame de papel com 3 colunas (A fazer 3, Fazendo 2, Feito 1) e stickies. Ele fica ligado ao Líder por um conector lavanda, porque o plano é dele.
- **Formas com conectores**: "Como um pedido anda", com elipse, losango e retângulo arredondado ligados por setas sólidas, rótulo "sim" e as 4 bolinhas de conexão no losango (aparecem no hover em qualquer bloco).
- **Seleção** (`#selecao`): contorno azul, alças nos cantos e uma barra flutuante acima com cor, borda, forma, "Aa Leitura", duplicar, frente, trás, apagar e, separados à direita, **"Mandar ao agente"** (principal) e **"Abrir agente"**. O popover "Mandar ao agente" diz o destino ("Para: Líder"), quantos blocos vão ("A partir de 3 blocos"), tem um campo opcional e as duas perguntas prontas do app, que preenchem o campo.
- **Templates** (`#templates`): painel de papel que desliza da régua com busca, chips (Todos, Planejar, Fluxos e mapas, Retros, Painéis) e as 12 miniaturas. Cada miniatura é uma folha inclinada em 18° sobre uma pilha de duas folhas; no hover ela se endireita e sobe.
- **Bloco criado pelo agente**: o frame "Riscos do 3D" tem contorno tracejado céu, a fita do time e a pílula "criado pelo Arquiteto", ligado por repasse ao quadro do Arquiteto. Embaixo, o aviso escuro "Arquiteto criou 4 blocos · Desfazer".
- **10 cores** (amarelo, laranja, vermelho, rosa, roxo, azul, verde, cinza, branco, giz), com uma versão por tema. No escuro, o papel fica fosco e o texto claro; o branco é o único que mantém texto escuro. As amostras estão em Configurações > Aparência > "Cores dos blocos".
- **Pegar um bloco** usa o mesmo 3D dos quadros: sobe 12 px, inclina 7° e cresce 4%. Frames e colunas nunca inclinam (são a mesa, não o objeto).
- **Minimapa** translúcido com cabeçalho "Mapa" e botão de recolher; zoom com −, %, + e "ajustar".
- **Ícones novos** na mesma família (traço 1,75, grade 24): sticky, texto, forma, frame, templates, desfazer, refazer, avião (mandar), abrir agente, duplicar, frente, trás, apagar, chevron e borda. A família na config tem agora **48 ícones**.

### Desvios do ADENDO (de propósito)

- **"Abrir agente" aparece desligado** com 3 blocos selecionados (dica "Só com 1 bloco"), em vez de sumir. Assim a pessoa descobre que ele existe.
- **A régua é separada do estojo.** Navegar (estojo) e criar (régua) são coisas diferentes, e juntar tudo numa coluna só dava 14 botões em fila.
- **O aviso diz o nome do agente** ("Arquiteto criou 4 blocos"), não só "Agente criou", porque com 4 agentes na lousa "agente" não identifica ninguém.
- **A paleta de cores muda por tema.** O ADENDO lista 10 cores; aqui cada uma tem versão escura, senão um sticky amarelo-claro na Galáxia vira um farol.

## O 3D com 12 terminais e com reduced-motion

- **Nenhum WebGL extra.** O 3D é só `transform: perspective() rotateX/rotateY translateY scale` em CSS. Os terminais continuam usando seus contextos WebGL (no máximo 14), e a proposta não acrescenta nenhum.
- **Só um objeto fica em 3D por vez:** o que está sendo arrastado (`.pegado`). Os outros 11 ficam com `transform: none` e só sombra. Isso mantém o texto do xterm nítido (transform 3D em camada de canvas borra a fonte) e evita 12 camadas compostas.
- O hover só levanta 4 px (translateY) e não inclina.
- As estrelas da galáxia são um único fundo CSS (`radial-gradient`), num elemento só, com parallax por `background-position`. Não há canvas por quadro. Com 12 terminais, dá para pausar: basta trocar uma variável.
- **Com `prefers-reduced-motion`:** os transforms ficam zerados, sem inclinação nem elevação animada; o objeto pegado só ganha a sombra maior. As transições passam a 0 s e o brilho de "trabalhando" vira um anel estático. A opção "Nenhum" do ajuste de movimento faz o mesmo de propósito.

## Bibliotecas que eu usaria e por quê

- **Nenhuma para ícones:** manteria o sprite SVG próprio (48 ícones na família, traço 1,75, grade de 24, `currentColor`). O `lucide-react` tem o mesmo estilo, mas a mão, o anel de contexto, o kanban e o "juntar cópia" teriam que ser desenhados de qualquer forma, e misturar fontes de ícones quebra a coerência. Se o Sidney preferir não manter os ícones na mão, a opção seria `lucide-react` (sem nada nativo, registrado em DECISOES), com os ícones próprios por cima.
- **`motion` (opcional):** só para a mola de pegar e soltar e a entrada das janelas. Em CSS puro, com `cubic-bezier`, já dá 90% do efeito. Eu começaria sem.
- **Nada de three.js nem @react-three/fiber:** o 3D aqui informa ("este está na sua mão") e cabe em CSS. Um canvas 3D disputaria contexto com os terminais.
- **React Flow continua:** o "mundo" do protótipo é exatamente o viewport dele. Stickies, textos, formas e frames viram tipos de nó, e os conectores viram arestas personalizadas (tracejado + rótulo).

## O que ficou fraco

- **Densidade:** num zoom de 81% para caber tudo, o texto do cabeçalho e da faixa do quadro (11 a 12 px) fica pequeno, e o nome da pasta trunca ("lousa-ia (cópi"). No app real, a faixa precisa de uma versão compacta abaixo de ~90% de zoom (esconder o detalhe e manter só o ícone e a palavra do estado).
- **Fita adesiva e dobra do post-it** são o ponto mais "fofo" da proposta. Se o Sidney quiser algo mais sério, sai a fita e o time fica só na cor da aba. Esse é o primeiro acessório a tirar.
- **Galáxia:** as estrelas ficam bonitas no print, mas o acento lavanda (#A9B8FF) puxa para o "neon roxo" que o brief pede para evitar. Ele precisa de teste numa tela real à noite.
- **O ícone em 16 px** se lê como "mão azul", mas o `>_` da palma some. Abaixo de 24 px, o certo é uma variante só com a silhueta (não desenhei).
- **O 3D no arrasto só foi testado com mouse** e não em touch nem com caneta. O print não mostra o efeito (é estático). Para julgar, é preciso abrir e arrastar um quadro.
- **O terminal é fake** (HTML com cores), e não um xterm. O contraste foi conferido por cálculo, e a menor relação é de 5,85:1: o verde no tema folha. Não foi medido com a fonte real renderizada pelo WebGL.
- **A barra da seleção cobre o cabeçalho das colunas** do Kanban quando o cartão selecionado está no topo da coluna (print-selecao). Ela devia preferir ficar acima do frame inteiro quando a seleção está dentro de um frame.
- **O popover "Mandar ao agente" cobre a coluna do meio.** Ele abre embaixo do botão; ancorar ao lado da seleção seria melhor, mas no 1600×1000 não cabe à direita sem cobrir o fluxo.
- **O efeito de "pegado" no print é discreto** (print-planejamento-folha, cartão "Implementar a primeira fatia"): a sombra cresce e o cartão sobe, mas parado não parece "na mão". Só arrastando se julga.
- **Miniaturas de template com título de duas linhas** ("Matriz esforço x impacto") desalinham a grade, e a última linha fica cortada pela rolagem no print.
- **Giz no escuro** precisou ser clareado depois do primeiro print (sumia no fundo). Ele ainda fica perto do cinza na Galáxia.
- **O seletor de conta "Para: Líder"** no popover é só visual; não desenhei a lista de destinos (quadros da lousa e "novo agente").
- **Formas e conectores não têm edição** (arrastar a bolinha para criar seta, editar texto). O protótipo mostra o estado, não o gesto.
