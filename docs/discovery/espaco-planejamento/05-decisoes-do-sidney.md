# Decisões do Sidney e melhorias do protótipo (03/12/2026)

Resposta às 5 perguntas do `00-plano.md` e 5 pedidos novos depois de ver o `prototipo.html`.
**Tudo isto está guardado para implementar; nada foi implementado**, exceto a correção do `digitar.ts` (D73).

## 1. Respostas às perguntas

| # | Pergunta | Resposta | O que muda no plano |
|---|---|---|---|
| 1 | Aposentar a nota e transformá-la em bloco de texto? | **Sim** | F2 migra as notas para blocos de texto e tira o "+ Nota" e o "➤ Mandar" |
| 2 | Corrigir já a falha das teclas soltas? | **Sim** | Feito: D73, commit `6108ca8`. O item "limparParaDigitar" da F4 sai do plano |
| 3 | Construir aqui ou integrar com o Miro? | **Construir aqui.** Motivo dele: algumas empresas não têm acesso ao Miro | A decisão da seção 3 do plano fica firme; o conector do Miro deixa de ser alternativa |
| 4 | Escrita do agente (F6) depois da leitura (F4)? | **Sim, depois.** E ele quer o caminho contrário também: pedir ao agente "crie um esquema" e ele montar na lousa com os elementos que existem | F6 deixa de ser opcional (ver seção 2) |
| 5 | Os 12 templates e o visual do protótipo? | **Adorou, pode deixar** | Lista dos 12 e visual do protótipo aprovados; a F5 usa o protótipo como base |

## 2. A pedido da resposta 4: o agente cria o esquema inteiro

A F6 (MCP, só Claude) passa a ter dois usos, e o segundo muda uma regra do arquiteto:

1. **Ler e responder ao que está ligado a ele** (já previsto): cria stickies ligados à origem.
2. **Criar um esquema do zero a partir de um pedido** ("monte um fluxo de onboarding"), sem nenhum bloco de partida.
   - A regra "o agente só vê blocos ligados ao quadro dele" não serve para criar. Proposta: o agente sempre pode criar
     **um frame novo, já ligado ao quadro dele por seta**; esse frame é a área dele. Dentro dele cria e altera à
     vontade; fora, só lê o que estiver ligado.
   - **O vocabulário é o mesmo que a tela oferece**: sticky, as 7 formas, texto, frame, conector com rótulo, as cores
     nomeadas, as fontes (item 3 abaixo) e os 12 templates. O agente também poderia pedir "inserir o template X".
     Assim o que ele cria é editável como qualquer bloco.
   - A regra do `--append-system-prompt` (`REGRA_BLOCOS`) lista esse vocabulário. Um esquema grande vira um único
     lote desfazível.
   - **Só Claude** (o Codex não tem MCP): fica dito na tela, e o Codex segue só com "mandar a seleção".
   - **Risco que continua:** o agente erra posições. Medir cedo, com um pedido real, na própria F6.

## 3. Os cinco pedidos do protótipo

### 3.1 Seta e mãozinha numa tecla só (V)

- **O pedido:** a ferramenta de seleção (seta) e a de arrastar a vista (mãozinha) alternam com a mesma tecla, V.
- **Proposta:** V troca entre "selecionar" e "mover a vista", e a barra lateral mostra qual está ativa num único botão.
  Isso resolve de vez a pergunta aberta "arrastar no vazio move ou seleciona?": o padrão de hoje (arrastar move,
  Shift+arrastar seleciona) segue, e V muda o padrão.
- **Mudança no plano:** os atalhos de uma letra estavam na F7 (depois) porque roubam teclas de dentro do terminal.
  O V vem para a **F2**, com a regra: **só vale com o foco na lousa, nunca com o foco num terminal ou num bloco em
  edição**, e com prova automática de que digitar "v" num terminal escreve "v". Os outros atalhos de uma letra
  continuam na F7.

### 3.2 Arrastar com renderização rápida, como no protótipo

- **O pedido:** arrastar blocos tem de ser tão rápido quanto no protótipo.
- **Atenção, para não prometer demais:** o protótipo é HTML puro, com cerca de 15 elementos, sem terminal. A lousa
  real tem React Flow, xterm e (depois) centenas de blocos. Ele mostra o gosto, não prova que será tão rápido.
- **Como garantir:** vira meta da prova `blocos-300` da F1: arrastar um bloco com 300 blocos e 6 terminais na tela
  deve ficar fluido (o número exato sai da medição). Regras de projeto que ajudam:
  - durante o arraste, só o nó que se move redesenha (`juntarComAtuais`, R4.23);
  - a posição só vai ao main ao soltar, não a cada quadro;
  - texto e markdown do bloco não recalculam no arraste.
- **Se a medição reprovar:** entra antes da F2 o plano B da seção 4 do `03-arquitetura.md` (desenhar só o que está
  na tela).

### 3.3 Fontes de texto (não tinha sido pensado)

- **Honestamente:** o arquiteto e o designer não trataram fonte. Estava fora do plano.
- **O pedido:** pacote de 5 a 10 fontes distintas, além da Arial, escolhidas no mesmo cartão de edição da seleção
  (a barra flutuante do print que ele mandou, ao lado do círculo de cor), para mudar a fonte do texto.
- **Proposta:**
  - **Lista fechada de 8**, a Arial (do Windows) mais 7 que vão dentro do instalador: uma de leitura limpa, uma com
    serifa, uma para título, uma monoespaçada (para código), uma manuscrita (para stickies), uma condensada e uma
    arredondada. Os nomes exatos saem de um mostruário visual feito na F2 (o gosto é dele).
  - **Embutidas no app (arquivos `.woff2` só com letras latinas e acentos do português), nunca de um CDN:** o Mãozinha
    não usa a rede, só para ver se há atualização, e precisa funcionar offline.
  - **Só fontes de licença livre (OFL ou parecida).** Conferir a licença de cada uma antes de incluir e registrar em
    `docs/DECISOES.md`; fonte é arquivo de dados, não dependência nativa.
  - **O bloco guarda o nome da lista, não um texto livre** (`z.enum` no main). Assim a tela não manda uma `font-family`
    qualquer (o mesmo princípio de "a tela só manda valores da lista").
  - **Onde entra:** F2 (formatação do texto: fonte, tamanho, negrito). Os templates da F5 usam a fonte padrão.
  - O agente (F6) também escolhe entre as mesmas fontes.
- **Custo:** 7 arquivos de 20 a 100 KB cada, e uma conferência: fonte carregada antes de medir o texto do bloco, para
  o bloco não "pular" de tamanho ao abrir.

### 3.4 Minimapa: mais transparente e minimizável

- **O pedido:** hoje o mapa do canto atrapalha a edição na caixa de texto do terminal. Quero mais transparente e
  poder minimizar.
- **Onde:** `Minimapa()` em `src/renderer/src/lousa/Lousa.tsx:93-105` (o `MiniMap` do React Flow, no canto de baixo à
  direita, sobre o campo de digitação dos terminais).
- **Proposta:** transparente por padrão e firme só ao passar o mouse; um botão pequeno minimiza o mapa a uma bolinha
  no canto; a escolha (aberto ou minimizado) é lembrada entre aberturas. Minimizado, ele não pode capturar cliques
  em volta do botão.
- **Independe dos blocos:** é uma tarefa pequena que pode sair **antes da F1** (ver seção 4).

### 3.5 Tirar o "+ Novo quadro" e deixar o recado do duplo clique

- **O pedido:** o botão "+ Novo quadro" não faz sentido; no lugar, um recado para dar duplo clique na tela para abrir
  um terminal, **que só aparece quando não há nenhum terminal na lousa**.
- **O que já existe:** o duplo clique já abre a janela de novo quadro (`Lousa.tsx:188`, `novo.aoDuploClique`) e já
  há um texto da lousa vazia (`Lousa.tsx:149-151`), mas ele manda "Clique em '+ Novo quadro'".
- **Proposta:** remover o `botao-novo-quadro` de `BotoesCriar` (o "+ Nota" sai pela D76, na F2); trocar o texto da
  lousa vazia para "Dê duplo clique na tela para abrir um terminal"; ele aparece só com a lousa sem terminal, como hoje.
  O Ctrl+K "Novo quadro em <pasta>" e arrastar o ícone de uma conta continuam. Textos que ainda dizem "+ Novo quadro"
  precisam trocar (ex.: `Explorador.tsx:189`).
- **Ponto fraco a decidir ao implementar:** sem o botão, quem não sabe do duplo clique só descobre pelo recado, e o
  recado some assim que há um terminal. Uma dica pequena no Ctrl+K cobre isso.
- **Independe dos blocos:** tarefa pequena, pode sair antes da F1.

## 4. Ordem proposta a partir de agora

| Ordem | O quê | Tamanho |
|---|---|---|
| A34 | Minimapa transparente e minimizável (3.4) | Pequena, independente |
| A35 | Sem "+ Novo quadro"; recado do duplo clique só com a lousa vazia (3.5) | Pequena, independente |
| F1 | Espinha e medição, agora também medindo o arraste (3.2) | Grande |
| F2 | Edição estilo Miro, notas viram blocos, tecla V (3.1), fontes (3.3) | Grande |
| F3 a F6 | Como no `00-plano.md`; a F6 inclui "o agente cria o esquema" (seção 2) | Grande |

A34 e A35 não dependem de nada do plano e melhoram o app hoje; a ordem é sugestão.

## 5. O que o Sidney ainda precisa decidir quando chegar a hora

1. Na F2: as 8 fontes (ver um mostruário antes de fechar).
2. Na F1: o orçamento de desempenho, com os números medidos.
3. Na F4: conta e pasta sugeridas ao abrir um agente a partir de um bloco (recomendação do plano: abrir a janela
   com a sugestão marcada).
