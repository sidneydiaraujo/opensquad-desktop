# Janelas do pedido 7: o desenho comum (F14a, F14b, F15a)

Todas as janelas da Proposta C seguem o mesmo molde. Ele foi medido nas fotos `novo.png`, `colegas.png`,
`conta.png`, `juntar.png` e `celular.png`, em 1440×900:

- **Fundo:** o app continua visível atrás, coberto por um véu claro translúcido. Não é preto: use
  `color-mix` do `--fundo` ou do `--papel` com transparência, e um blur leve só com `prefers-reduced-transparency`
  ausente. No escuro, véu escuro.
- **Cartão:** papel branco (`--papel`), cantos de ~22px, sombra grande e suave, **sem** a faixa colorida de
  4px em cima. Largura: 560px no Novo quadro, na Nova conta e nos colegas; 640px no Juntar; 520px no Celular;
  860px nos Templates.
- **Cabeçalho:** título de 17–18px, peso 600. No Juntar, nos colegas, no Celular e nos Templates há um ícone de
  16px à esquerda. O "×" fica à direita, em cinza, sem borda.
- **Passos numerados** (Novo quadro e Nova conta): bolinha de 22px. O passo da vez é cheio (`--marca`, número
  branco); os outros têm contorno cinza. O passo já resolvido mostra um ✓ verde-claro.
- **Escolhas em cartão** (conta, tipo, IA): cartões lado a lado. Título de 13px, peso 600, com uma linha cinza
  de 11px embaixo. O escolhido ganha contorno `--marca` de 2px e fundo `--marca` bem claro.
- **Segmentos** (colegas: quantos, conta, modelo, esforço): a pílula cinza com a opção escolhida em branco e
  sombra. É o componente `Segmentos` de `src/renderer/src/config/Controles.tsx`: reuse, não copie.
- **Rodapé:** à esquerda, dica cinza de 12px ("Enter abre · Esc cancela"); à direita, "Cancelar" (contorno) e
  a ação principal (cheia, `--marca`, cantos de 10px).
- **Teclas:** Enter confirma, Esc fecha, clique no véu fecha (quando já fecha hoje).
- Entrada com escala e opacidade de 0.97→1 em 140ms, só com `prefers-reduced-motion: no-preference`.

As regras de base `.janela-fundo`, `.janela` e `.janela-titulo` moram em `estilos/contas.css`. **Só a F14b
mexe nelas.** As outras fatias estilizam a própria classe (`.novo-quadro`, `.janela-juntar`…) por cima.
