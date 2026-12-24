# Fatia 54: "Meu espaço", o que aparece na tela (24/12/2026, D110)

Pedido: "deixe para o usuário escolher o que ele quer no espaço dele... o unico obrigatório é o mapa, assim o usuário tem a chance
de apresentar o seu trabalho sem funções aparecendo no quadro."

**Situação: feita. Falta o aceite no app instalado (itens 224 a 226).**

- Ajustes › Meu espaço: 28 chaves em 5 grupos (barra de cima, gavetas, quadros e mouse, planejamento, zoom), mais "Mostrar tudo",
  "Esconder tudo" e o grupo inteiro. O mapa não tem chave.
- Olho no mapa e "Tela limpa" no Ctrl+K: some tudo por um tempo; outro clique devolve a escolha.
- Com a engrenagem escondida, ela passa para o mapa. As teclas de atalho nunca param.

## Desempenho (`ambiente-custo brilho seis`, 3 vezes, 6 terminais)

| Um passo de zoom, mediana | Tudo na tela | Tela limpa | Ganho |
|---|---|---|---|
| 1ª vez | 12,3 ms | 11,6 ms | 6% |
| 2ª vez | 12,1 ms | 11,2 ms | 7% |
| 3ª vez | 14,5 ms | 12,9 ms | 11% |

A tabela usa a mediana de cima das 6 rodadas, como a prova imprime; pelo tempo total com a mediana do meio, dá 5% a 9%. As rodadas dos
dois lados se misturam: a tendência se repete, mas o tamanho exato não é confiável. Nenhuma travada em nenhum dos dois. O peso da tela
está nos terminais.

## Limites que ficam

- Só esconde os botões da lousa: cabeçalho e borda de cada quadro continuam.
- Uma gaveta que já estava aberta continua aberta na tela limpa.
- A placa de vídeo não é medida na janela escondida.
