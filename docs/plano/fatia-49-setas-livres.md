# Fatia 49: setas livres na lousa de planejamento (23/12/2026)

**Situação: feita em 23/12/2026 (D106), depois do "Pode iniciar tudo!" do Sidney. Falta o aceite dele no app instalado.**

Pedido: a seta está "muito engessada para ligar a um bloco"; ele quer mover do jeito que quiser, ligar onde quiser
(também em bloco que não nasceu daquele) e editar para onde a seta estica, move ou puxa, para o esquema ficar harmônico.

## O que existe hoje (código lido e prova `conectores` rodada em 23/12)

| O que ele quer | Hoje | Onde |
|---|---|---|
| Ligar a um bloco que já existe | Funciona, mas é difícil de descobrir e de acertar: só puxando da bolinha de 10 px, que encolhe com o zoom. Clique ou arraste menor que 10 px cria um clone. O bloco de destino não acende | `BolinhasBloco.tsx`, `useGestoConector.ts` |
| Trocar o bloco de uma seta pronta | Não existe: é apagar e refazer, perdendo cor, rótulo e estilo | sem `onReconnect`; `ajustarConector` só muda cor, estilo, traço, pontas e rótulo |
| Escolher onde a seta encosta | Não existe: o app escolhe o lado e usa sempre o meio dele. Várias setas do mesmo lado se empilham no mesmo ponto | `pontas.ts`. `Ponta.lado` está no modelo e no zod, mas ninguém usa |
| Puxar, esticar ou curvar | Não existe: não há ponto de dobra. A seta passa por cima de outros blocos (visto na foto `3-linhas`) | `ConectorEdge.tsx` |
| Seta solta no vazio | Não existe: soltar no vazio cria um sticky. Foi corte da V1 | `fimDoConector`; discovery 03 |

Defeito achado junto: clicando numa seta perto do rodapé, o menu dela sai da janela e corta "Escrever rótulo" e
"Apagar linha" (foto `4-menu`).

## Tarefas

### T49.1 Pegar e religar a ponta
- Seta selecionada mostra uma alça em cada ponta, com tamanho fixo na tela em qualquer zoom.
- Arrastar a alça até outro bloco ou terminal troca só aquela ponta; cor, rótulo, estilo e traço ficam.
- O destino acende enquanto a ponta está sobre ele, também ao criar seta nova. Esc cancela. Um Ctrl+Z desfaz.
- Bolinhas do bloco com área de clique maior e que não encolhe com o zoom.
- Op nova `religar {id, de?, para?}` em `ops.ts` e no zod do main, com as regras do `ligar`: ponta existe, terminal
  com terminal continua sendo a linha do time, bloco não liga em si mesmo, sem seta repetida.
- O menu da seta passa a caber sempre na janela.

### T49.2 Escolher onde encosta
- Soltar perto da borda prende a ponta naquele lugar (lado e posição ao longo dele); soltar no meio do bloco volta ao
  automático de hoje. A ponta presa acompanha quando o bloco muda de lugar ou de tamanho.
- Usa `Ponta.lado` e um campo opcional novo (posição de 0 a 1). Setas antigas continuam automáticas.

### T49.3 Curvar e esticar
- Alça no meio da seta: puxar cria a dobra. Na curva, arqueia; na reta, vira um ponto; no cotovelo, anda o trecho do meio.
- A dobra é guardada em relação às duas pontas, para o desenho não se deformar quando um bloco se move.
- "Endireitar" no menu tira a dobra. O rótulo acompanha a linha nova.

### T49.4 Seta solta e ferramenta Seta
- Botão Seta na barra: arrastar de qualquer lugar para qualquer lugar. Sobre um bloco, prende; no vazio, fica solta.
- Ponta de seta pronta solta no vazio também fica solta. Puxar da bolinha até o vazio continua criando o sticky.
- Com as duas pontas soltas, dá para arrastar a seta inteira.
- `Ponta` ganha o tipo `livre {x, y}`. É a parte cara: mexe em desenho, copiar e colar, frame que leva o conteúdo, apagar
  bloco, limpeza e leitura dos agentes. Um app 0.5.9 ou anterior descarta essas setas ao ler o arquivo.

## Cuidados
- **Seta até terminal dá leitura ao agente (D81).** Religar uma ponta para um terminal passa a mostrar a ele a corrente
  inteira de blocos, até de outra conta. A tela avisa quando isso acontece; tirar a ponta tira o acesso.
- **Seta feita por agente** não amplia o alcance. Se o usuário a religa, ela passa a ser do usuário; senão pareceria
  ligada sem o agente ler nada.
- **Seta solta não liga nada** para o agente: é só desenho.
- **Desempenho:** a lousa já está lenta (`docs/revisao/desempenho-2026-12-20.md`). O arraste da ponta fica local à seta
  e só grava ao soltar; repetir a medição `blocos-300`.

## Pronto quando
- Regras puras com teste (religar, ponto na borda, dobra, ponta livre) e prova nova `setas-livres` com mouse de verdade em
  três zooms (50%, 100%, 150%), claro e escuro, com fotos conferidas.
- As provas `conectores`, `menu-conector`, `mexer-blocos`, `templates` e `juntar-time` continuam verdes.
