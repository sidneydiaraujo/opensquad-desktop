# Fatia 43 · Acabamento dos blocos: posição do texto e escolha da forma

Escrito em 08/12/2026 pelo Opus, a pedido do Sidney ao usar a 0.4.20 ("não precisa implementar agora, guarde para
uma nova fatia a ser colocada em uma nova versão"). **Guardada:** só começa quando ele mandar. Sai numa versão
própria (0.4.21 ou a que vier), depois do aceite da 0.4.20 (itens 156 a 161).

## O que o usuário vê

1. **Posição do texto.** Na barra da seleção de um bloco com texto (texto, sticky, forma e título do frame), um
   botão novo, ao lado do tamanho e da fonte, abre uma mini grade 3×3: esquerda, centro ou direita × cima, meio ou
   baixo. O texto se move na hora dentro da caixa. Vale para vários blocos selecionados juntos e entra no Ctrl+Z
   como qualquer mudança.
2. **Escolha da forma antes de desenhar.** Clicar em "forma" na barra da esquerda não arma mais direto o
   retângulo: abre ao lado do botão uma mini caixa com as 7 formas (retângulo, arredondado, elipse, losango,
   cilindro, hexágono, paralelogramo), em desenho pequeno. Clicar numa arma a ferramenta com ela, e o desenho com
   o mouse segue como hoje (D83). O botão passa a mostrar a última forma usada; Esc ou clicar fora fecha a caixa
   sem armar.

## Regras

1. **Campo novo opcional.** `alinhar?: { h: 'esquerda' | 'centro' | 'direita'; v: 'cima' | 'meio' | 'baixo' }` no
   bloco (`src/shared/blocos.ts`). Sem o campo, cada tipo mantém o jeito de hoje: o texto do bloco de texto fica em
   cima à esquerda e o da forma fica no centro. Assim, o documento salvo não precisa de migração.
2. O schema zod do documento e o do MCP (`criar_blocos` e `atualizar_blocos`) aceitam o campo. Assim, o agente
   também pode alinhar o texto (D81).
3. A escolha da forma é uma regra pura (`formaArmada(ultima, escolhida)`), e a "última forma" fica guardada só na
   tela, sem ir para o documento.
4. O teto de 350 linhas vale: a mini caixa vira um componente próprio (`EscolhaForma.tsx`), e a grade, outro
   (`GradeAlinhar.tsx`).

## Tarefas

- **T43.1 · Posição do texto.** Ponha o tipo e o schema, a função pura que converte o alinhamento em estilo (com
  teste), a grade na barra da seleção e o campo no MCP. Escreva o teste do valor padrão por tipo e uma prova na
  janela: alinhar um texto embaixo à direita e conferir na foto.
- **T43.2 · Escolher a forma.** Ponha a mini caixa na barra da esquerda, a regra pura e o botão com a última forma.
  Prova na janela: abrir a caixa, escolher a elipse, desenhar e conferir o tipo do bloco e a foto.
- **T43.3 (opcional, se couber) · Pontas que ficaram da 0.4.20:**
  - o clone passa a ficar selecionado (hoje, a seleção fica no bloco de origem);
  - o placeholder passa a dizer "Clique de novo para escrever";
  - a roda do mouse dá zoom com uma ferramenta armada;
  - um bloco desenhado em cima de um terminal fica na frente dele.

## Pronto quando

`npm run check` verde, as provas novas e `ferramentas`, `mexer-blocos`, `blocos nota` e `agente-escreve
sem-claude` ok, e as fotos conferidas. Os itens de aceite novos ficam no roteiro, numa seção da versão.
