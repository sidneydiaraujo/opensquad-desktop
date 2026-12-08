# Front novo do Mãozinha: consolidado do time (07/12/2026)

Time: Designer A "Órbita", Designer B "Ateliê", Arquiteto de front (viabilidade). Líder conferiu os 10 prints
e as 3 entregas. Nada em `src/` foi tocado por este time (as mudanças em `src/` no `git status` são da sessão
da lousa de planejamento). Sem commit.

| Arquivo | O quê |
|---|---|
| `BRIEF.md` | Pedido, inventário do app, inspiração do Inspora, restrições |
| `proposta-a/index.html` (+ `#tema=galaxia\|folha\|grafite`, `#config`, `#vazio`) | Órbita: central espacial |
| `proposta-b/index.html` (+ `#tema=folha\|galaxia\|nanquim`, `#config`, `#vazio`) | Ateliê: mesa de papel |
| `proposta-*/icone*.svg`, `print-*.png`, `LEIAME.md` | Ícone, provas, decisões e autocrítica de cada um |
| `VIABILIDADE.md` | Libs, GPU, temas, menu de config, ícone, plano em 12 fatias, decisões D83–D88 |

## As duas propostas lado a lado

| | A · Órbita | B · Ateliê |
|---|---|---|
| Ideia | Centro de controle dos agentes no espaço | Mesa de trabalho: papel, objetos, fita, post-it |
| Tema herói | Galáxia (Folha e Grafite) | Folha (Galáxia "ateliê à noite" e Nanquim) |
| Barra de cima | **Ilha dinâmica** no centro: trabalhando / esperando / prontos + anéis de cota P·E·C; abre um painel com "esperando você", prontos, cota e atualização | **Contas como abas de pasta** com barra de cota (41%, 78%) + "Prontos 2" + "Reiniciar para 0.4.19" |
| Ferramentas | **Dock flutuante embaixo** (novo quadro, nota, bloco, time, mão, zoom) + trilho fino à esquerda | **Estojo** à esquerda (trilho de ferramentas + gaveta de 290 px com Quadros/Histórico/Arquivos) |
| Espaço livre p/ criar | **Maior**: só barras flutuantes | Menor: a gaveta aberta come ~370 px |
| Quadro de terminal | Cartão de vidro escuro, orbe animado de estado, chips (conta, modelo, esforço em barrinhas, time), anel de contexto, mensagens prontas e campo de envio | Cartão com **aba da conta** em cima, **faixa de estado** (ícone + texto + resumo), fita da cor do time, mesmos chips |
| 3D | Inclinação CSS ao passar/arrastar; **prévias isométricas dos temas** no menu; logo com órbita | Elevação ao pegar o quadro (sombra cresce); bloco empilhado; post-it com dobra |
| Menu de configurações | Tela sobreposta, navegação à esquerda, busca, cartões 3D dos temas, letra com prévia, 4 paletas, movimento | Painel grande com busca, linhas de ajuste (pílulas segmentadas), ícone do app em 16/32/64, **família de 33 ícones** à vista |
| Estado vazio | "Por onde começamos?" com 4 modelos (Um agente, Duas contas, Time com líder, Planejamento) | "Uma lousa em branco para montar seu time" com 4 modelos em cartões de papel |
| Ícone | Mão aberta com órbita e planeta | Selo azul: mão (luva) com `>_` na palma |

## Leitura crítica do líder

O que está bom:
1. As duas cobrem o inventário inteiro (contas, cota, prontos, estados, time, repasse, nota, bloco de
   planejamento, pedido de colegas, minimapa, atualização) e trocam os popovers por um **menu próprio**.
2. O terminal ficou liso em todo tema (textura e estrelas só na lousa), como o estudo de GPU exige.
3. Estado nunca é só cor: ícone + palavra em todos os quadros.

Onde está fraco (meu, não só deles):
1. **O 3D aparece pouco nos prints.** É de propósito (regra de GPU: 12 terminais + WebGL não cabem), mas você
   pediu "elementos de 3D": hoje o 3D forte só existe no ícone, nas prévias de tema da A e no arrasto (que o
   print estático não mostra). Abra o HTML e arraste um quadro para julgar.
2. **Galáxia é quase "escuro com pontinhos"** nas duas. A nebulosa da A mal aparece; o lavanda da B puxa
   para o neon que o brief mandou evitar. Precisa de uma rodada só nela.
3. **Ícone em 16 px falha nas duas** (A vira "luva", B perde o `>_`). E o da B lembra luva de forno.
4. **Ninguém viu o Inspora com os olhos**: o relatório leu só o HTML (títulos e alt). A inspiração está
   nos nomes das peças (ilha dinâmica, orbe, painéis ligados, pontilhado), não no visual delas.
5. Versões inventadas nos protótipos ("0.8.3", "0.9.0", "0.4.19"): são enfeite, ignore.
6. A ilha aberta da A cobre o topo de 2 quadros; a faixa de estado da B fica miúda abaixo de 90% de zoom.

## Recomendação

**Base A (Órbita) + quatro peças da B.** Motivo: a A deixa a lousa livre (seu pedido "espaço pensado para o
usuário criar à vontade") e o ícone dela diz "Mãozinha" melhor. Da B, trazer:
(1) contas como **abas com barra de cota** (lê melhor que os anéis P·E·C);
(2) **faixa de estado** do quadro com resumo do que o agente faz;
(3) a **família de 33 ícones** de traço único;
(4) as **linhas de ajuste** do menu (pílulas segmentadas), dentro da navegação e das prévias 3D da A.
Temas: Galáxia, Folha e um escuro sóbrio; terminal escuro também na Folha, com opção clara (D87).

Técnica (VIABILIDADE.md): 3D em CSS, no máximo um canvas de fundo que cede a vaga ao terminal; única lib
nova = `lucide-react` (ou os 33 SVG próprios, sem lib nenhuma); `motion` só se uma fatia provar; three/R3F fora.
A paleta atual já reprova contraste num ponto (`brightBlack` 3,16:1) e vira teste.

## Rodada 2: a lousa de planejamento real (07/12/2026, tarde)

As duas propostas foram refeitas pelo `ADENDO-PLANEJAMENTO.md` (inventário do código: barra vertical, blocos,
10 cores, 7 formas, 8 fontes, barra da seleção, "Mandar ao agente", 12 templates, F6 "Agente criou N blocos").
Prints novos em cada pasta: `print-selecao.png`, `print-templates.png`, `print-planejamento-folha.png`, e os
antigos refeitos.

| Critério do adendo | A (Órbita) | B (Ateliê) |
|---|---|---|
| Barra vertical, 4 grupos, sem repetir botão | Sim; o dock ficou só com agentes e "Pedir colegas" | Sim; fica separada do estojo (duas colunas de botões na borda esquerda) |
| Kanban ligado a um quadro + formas com conectores | Sim, linha "tarefas" ao Claude 51; fluxo de 6 formas | Sim, linha ao Líder; fluxo de 3 formas |
| Barra da seleção + popover com perguntas prontas | Sim; "Para: Claude 51" com orbe do agente | Sim; "Para: Líder" só visual |
| Painel de templates (busca, 4 categorias, 12) | Melhor: grade 3×4 inteira, contagem por categoria | Grade com rolagem; última linha cortada |
| Aviso "Agente criou N blocos · Desfazer" + autoria | Sim, com selo "Arquiteto" no frame e linha "desenhou" | Sim, com fita "criado pelo Arquiteto" |
| 10 cores com versão por tema | Sim; na Galáxia laranja/vermelho e azul/roxo quase iguais | Sim; giz corrigido no escuro |
| Sem "+ Novo quadro" fixo; vazio ensina duplo clique | Sim | Sim |

**O que ficou fraco nas duas (igual):** a barra da seleção cobre o título do frame "Tarefas"; o popover cobre
as colunas "Fazendo" e "Feito"; conectores e menu de fonte não funcionam no protótipo (só desenho).
O real resolve isso ao pôr a barra **abaixo** da seleção quando ela encosta num frame: anotar para o redesenho.

**Só da A:** o `print-planejamento-folha` está carregado demais (paleta de cor aberta, barra, aviso de Kanban
inserido e os quadros cortados pela barra do topo ao mesmo tempo); as formas do frame do agente não andam com
ele; "Desfazer" só fecha o aviso. **Só da B:** continua com o botão inventado "Reiniciar para 0.4.19"; o aviso
nomeia o agente ("Arquiteto criou 4 blocos"), o que é melhor que o texto genérico do real.

**Efeito na recomendação:** reforça **Base A**. A lousa livre da A acomoda melhor o planejamento (Kanban,
fluxo e quadros cabem na mesma vista a 74%) e o painel de templates dela está mais acabado. Entra uma quinta
peça da B: o **aviso com o nome do agente** e a fita de autoria.
