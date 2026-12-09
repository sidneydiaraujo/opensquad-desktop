# F6a · Estados do quadro: ampliado e vários selecionados

Leia antes `_comum.md` e `_geometria-pedido4.md`. Cartão: `PLANO-EXECUCAO.md` §4 F6 (esta é a metade 1;
a F6b faz "abrir ao lado", busca no terminal e editar o papel, ao mesmo tempo, em outros arquivos).
A F5 já fez o quadro novo: wrapper `.quadro-cartao` + `.quadro-obj`, aba da conta, `FaixaEstado`,
`RodapeQuadro` (chips de respostas + "Escrever para…"), `BotaoFechar` (segurar), `Dormindo`.

## Referência (é a especificação; modo FIDELIDADE)
- `proposta-c/referencias/ampliado.png`: o quadro ampliado ocupa quase a tela toda (margem de ~96 px à
  esquerda, deixando a barra vertical visível, e ~14 px nas outras bordas abaixo do topo); o resto da lousa
  fica atrás de um véu claro e borrado. Os botões do cabeçalho, a faixa e o rodapé continuam.
- `proposta-c/referencias/varios.png`: quadros selecionados ganham contorno `--marca` e um selo redondo
  com ✓ (ícone `check` da F3) no canto de cima à direita, metade para fora do cartão. Embaixo, centrada,
  uma barra flutuante "2 quadros selecionados" + campo "Escrever para os 2" + botão de enviar redondo
  (`--marca`, seta para cima) + × para desmarcar todos.
- Código do protótipo: `proposta-c/index.html`, `estilo.css`, `app.js` — procure `veu-amp`, `ampliado`,
  `varios-barra`, `selecionado`. Copie medidas, raios e sombras, trocando cor fixa por token.

## Como é hoje
- Ampliar (`lousa/useAmpliar.ts`, chamado em `lousa/Lousa.tsx`; botão `.botao-ampliar` no cabeçalho) só
  move o viewport do React Flow para enquadrar o quadro; de novo, volta. Não há véu.
- Vários selecionados: `lousa/BarraEnvio.tsx` (+ `estilos/envio.css`, regra em `lousa/envio.ts`) é a barra
  que manda texto para os quadros selecionados. Reestilize-a no desenho da foto; a função de mandar não muda.

## Pode tocar
`lousa/useAmpliar.ts`, `lousa/Lousa.tsx` (só o que o ampliar e a seleção precisarem, ex.: uma classe no
contêiner enquanto ampliado), `lousa/QuadroNode.tsx` (selo ✓ quando selecionado), `lousa/BarraEnvio.tsx`,
`lousa/envio.ts` (+ teste) se o texto "N quadros selecionados"/"Escrever para os N" for regra,
`estilos/envio.css`, `estilos/quadro-estados.css`, `estilos/quadro-moldura.css`, `estilos/lousa.css`,
e os cenários `provas/cenarios/ampliar.js`, `selecao.js`, `envio.js` só trocando seletor (nunca afrouxando).

## Não pode
- `CabecalhoQuadro.tsx`, `BotaoAoLado.tsx`, `PapelDoQuadro.tsx`, `componentes/BuscaTerminal.tsx`,
  `terminal.css`, `cabecalho.css`, `quadro-cabecalho.css` (F6b); `topo/*`, `lateral/*`, `explorador/*`,
  `lousa/barra/*`, `App.tsx`, `styles.css` (F7/F8a).
- Mudar o que o ampliar faz com posição/tamanho salvos (ampliar continua não mexendo no quadro salvo:
  se precisar que o quadro "cresça", faça com o viewport + véu, ou anote o desvio). Atalhos de hoje
  (duplo clique no cabeçalho, botão, Esc se existir) continuam.
- Véu e transição param com `prefers-reduced-motion`.

## Pronto quando
- `npx vitest run` dos testes tocados, `npx tsc --noEmit -p tsconfig.web.json` e eslint limpos; ≤ 350 linhas.
- Devolva também o que mudou nos seletores das provas. O Opus roda `ampliar`, `selecao`, `envio` e a
  `front-fotos` (a foto `6-quadro-ampliado.png`) e compara com `ampliado.png` e `varios.png`.
- Note: a prova `selecao` já falhava antes deste pedido ("faixas 0"); se você achar o motivo e ele for do
  seu escopo, diga.
