# Fatia 52: prospecção e melhorias da lousa de planejamento (23/12/2026)

Pedido: "uma prospecção de melhorias de usabilidade no módulo de planejamento, incluindo aumento de tamanho de texto,
novas funções e melhorias nos elementos de forma e criação de esquemas, formas, linhas, setas, tudo".

**Situação: parte 1 feita em 23/12/2026 (D107). A parte 2 é proposta e espera o Sidney escolher. Falta o aceite no app instalado.**

## O que faltava (código lido e lousa usada na janela de prova)

| O que atrapalhava | Agora |
|---|---|
| Só a caixa de texto mudava de tamanho (4 opções fixas); sticky, forma e frame tinham letra fixa | A−, número e A+ em todos, de 10 a 96; serve a vários blocos de uma vez |
| Sem negrito | Botão B em sticky, forma e texto |
| 7 formas | 16: entraram trapézio, triângulo, pentágono, estrela, cruz, seta, documento, balão e nuvem |
| Forma sempre preenchida | Botão "Sem fundo" (só o contorno) |
| Alinhar era no olho | Guias que grudam ao arrastar (Alt solta) e o menu "Alinhar e distribuir": 6 alinhamentos, 2 espaçamentos, mesma largura, mesma altura |
| Linha só cheia ou tracejada; rótulo de letra fixa | Pontilhada; rótulo pequeno, médio ou grande |
| Mudar o mesmo bloco duas vezes seguidas e dar dois Ctrl+Z: o segundo era recusado ("o bloco mudou depois") | Cada Ctrl+Z volta uma mudança, e o refazer também |

As setas livres (religar, curvar, soltar, espessura) são a Fatia 49.

## Parte 2: o que proponho, na ordem em que eu faria

> **Reavaliada em 23/12/2026** depois do de-para com o Miro: agora são 17 melhorias, em levas, com protótipo clicável em
> `docs/discovery/miro-planejamento/` (`prototipo.html` e `de-para.md`). A ordem abaixo é a antiga. Espera o Sidney escolher.

| # | Melhoria | Para que serve | Tamanho |
|---|---|---|---|
| 1 | "Organizar o esquema": um botão arruma os blocos escolhidos em árvore ou fluxo, seguindo as setas | Esquema grande vira apresentação sem mexer bloco a bloco. É a maior diferença que sobra para o Miro | Grande; sem biblioteca nova só dá para uma versão simples (árvore e fluxo em camadas) |
| 2 | Continuar o esquema pelo teclado: Tab cria o próximo ligado, Enter cria um irmão | Mapa mental na velocidade de digitar | Médio |
| 3 | Exportar um frame como imagem | Levar o esquema para fora do app | Médio |
| 4 | Agrupar e travar blocos | Mover um conjunto sem frame; não arrastar o fundo sem querer | Médio |
| 5 | Atalhos: Ctrl+B, Ctrl+A na lousa, uma letra por ferramenta | Menos idas à barra. Precisa conviver com a tecla V | Pequeno |
| 6 | Outras pontas de seta (bolinha, losango, traço) | Fluxos e diagramas técnicos | Pequeno |
| 7 | Avisar quando religar cria uma seta repetida entre os mesmos blocos | Hoje ficam duas setas uma sobre a outra | Pequeno |
| 8 | O agente usar tamanho de letra e negrito quando desenha | Títulos nos esquemas feitos por ele | Pequeno |

**Não recomendo agora:** desenho à mão livre e imagens coladas. Os dois pedem um tipo novo de bloco e pesam no arquivo da
lousa, e o agente não consegue ler nenhum deles como texto.

## O que ficou fraco na parte 1

- O texto maior que a forma passa da borda (antes ganhava uma barra de rolagem dentro da forma). A letra não encolhe sozinha.
- As guias comparam só com blocos, não com os terminais, e não mostram a distância entre os vizinhos.
- Os frames mudam o tamanho do título, mas não têm negrito.
- Um Mãozinha mais antigo que abrir o mesmo arquivo descarta as formas novas e as linhas pontilhadas.
