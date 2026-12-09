# F8c · As 3 decisões do Sidney sobre o pedido 4 (gaveta fixável, vista corrigida, ampliado que cresce)

Leia antes `briefs/_comum.md` e `briefs/_geometria-pedido4.md`. Decisões do Sidney em 09/12/2026. Não há foto
nova: a geometria vem do protótipo (`proposta-c/estilo.css`, `.quadro.ampliado` na linha 280) e das fotos
`ampliado.png`, `gaveta-arquivos.png`, `inicio.png`.

## 1. Gaveta fechada ao abrir o app, com um alfinete para fixar (como a lateral do VS Code)

O público são desenvolvedores, que gostam de ter os arquivos sempre à mão.

- **Solta (padrão):** a gaveta flutua por cima da lousa, como hoje. O app **sempre abre com ela fechada**,
  mesmo que ela estivesse aberta ao fechar. Ela fecha ao clicar na gaveta aberta (como hoje) e também ao clicar
  numa área vazia da lousa (o pane). Clique num quadro ou num bloco não fecha.
- **Fixa:** um botão de alfinete no topo de cada gaveta (`CascaGaveta`, ao lado do botão de recolher, ícone de
  `componentes/icones.ts`; sem ícone de alfinete, desenhe um no traço Lucide como os outros 5 à mão),
  com `aria-pressed` e o título "Fixar aberta" / "Soltar". Com a gaveta fixa:
  - ela volta aberta (a mesma gaveta) ao reabrir o app;
  - clicar na lousa não a fecha;
  - **ela não cobre a lousa:** a área da lousa (o pane do React Flow com os pontos, os quadros, o minimapa e o
    zoom de baixo) começa depois dela, como o editor do VS Code começa depois da lateral. A barra vertical
    continua em left 14 e a gaveta em left 64. Faça isso com CSS ligado a uma marca no `<html>`
    (`data-gaveta-fixa`, ao lado do `data-gaveta` que o `Lateral.tsx` já põe), sem mexer no `App.tsx`;
  - fixar e soltar não fazem a vista pular: compense o `x` da vista pela largura que a lousa ganhou ou perdeu,
    para os quadros ficarem no mesmo lugar da tela.
- Fixar é por PC (localStorage), na mesma linha do `lateral/gaveta.ts` (`lousa.gavetaFixa`). Fixar vale para
  a lateral, não para uma gaveta só: trocar de gaveta com a fixa ligada mantém a fixa.
- Regra em função pura com teste (`gaveta.test.ts`): o que abre ao iniciar (fixa → a gravada; solta →
  nenhuma) e o que um clique na lousa faz.
- `useAmpliar` hoje põe o ampliado depois da gaveta aberta (x = 388). Isso continua valendo para a gaveta
  **solta e aberta**. Com a gaveta fixa a lousa já começa depois dela, então vale a margem normal (96).

## 2. A vista se corrige sozinha ao abrir o app

Desde o pedido 4 o topo (3 ilhas, y 14 a 58) e a barra vertical (x 14 a 58) flutuam por cima da lousa. Quem
tinha quadros perto do canto os vê por baixo deles. Ao abrir o app, se algum quadro **visível** começa embaixo
do topo ou da barra, a vista anda o mínimo para ele sair de baixo.

- Função pura com teste, ao lado de `algumQuadroVisivel` em `lousa/nos.ts` (ou um arquivo novo `vistaLivre.ts`
  se o `nos.ts` passar do teto): recebe a vista, os quadros (posição e tamanho) e o tamanho da lousa e
  devolve a vista nova ou a mesma.
  - Área livre: esquerda 74 px (barra + 16), topo 74 px. Com a gaveta fixa a lousa já começa depois dela;
    não some nada.
  - Considere só os quadros que aparecem na tela (pelo menos um pedaço dentro da lousa).
  - `dx = max(0, 74 - menorXNaTela)`, mas só se esse menor x está entre `-larguraDoQuadro/2` e 74. Um quadro
    bem fora, à esquerda, foi deixado lá de propósito: a lousa é uma mesa grande, com um projeto numa ponta e
    outro na outra. Para `dy` vale a mesma regra.
  - O zoom não muda. Sem quadro visível, nada muda: o `enquadrarSeSumiu` já cuida.
- Chame no mesmo lugar do `enquadrarSeSumiu` (`Lousa.tsx`), uma vez, na abertura, e grave a vista nova pelo
  caminho de sempre (`aoMoverVista`).

## 3. Ampliar faz o quadro crescer, não dá zoom na lousa

Hoje o ampliado move a câmera (zoom). O Sidney quer o do protótipo: a câmera **não se mexe**. O quadro cresce
por cima do véu até ocupar a área entre as margens: esquerda 96, topo 74, direita 96 e baixo 70, em px de tela.
Com a gaveta solta e aberta, a esquerda é 388. A letra fica no tamanho normal (zoom 100%), qualquer que seja o
zoom da lousa. Ao voltar (o véu, de novo ⤢, o duplo clique ou o Esc, se já existir), o quadro volta ao lugar
e ao tamanho de antes.

- **A posição e o tamanho salvos não mudam.** O crescimento é só visual, enquanto dura o ampliado. Nada vai
  para `useSalvarLayout`.
- **Caminho sugerido** (confira se encaixa):
  - o nó continua no lugar, e o cartão do quadro ampliado (`.quadro-cartao[data-ampliado]`) recebe estilo
    inline: posição relativa ao nó, largura e altura da área em px e `transform: scale(1/zoom)` com origem
    no canto;
  - a conta usa a vista atual (`useStore` do React Flow: `transform`, `width`, `height`) e a posição do nó;
  - o React Flow põe o `.react-flow__viewport` sob `transform`, por isso `position: fixed` não funciona lá
    dentro.
- **O terminal precisa medir de novo**, para as colunas e linhas crescerem (o `fit` do xterm) e voltarem ao
  sair. A nitidez (`componentes/nitidez.ts`, `Terminal.tsx`) desfaz o zoom da lousa. Com o cartão já em
  `scale(1/zoom)`, o terminal do quadro ampliado deve se desenhar como no zoom 1. Leia `nitidez.ts` antes e
  passe o zoom efetivo certo. É o ponto mais delicado: a letra não pode borrar.
- **Enquanto dura o ampliado:**
  - sem os quadradinhos de redimensionar;
  - arrastar o cabeçalho não move o quadro;
  - a roda e o arraste da lousa continuam presos pelo véu.
  Se a vista mudar mesmo assim (o atalho de zoom, por exemplo), recalcule.
- `irPara` (Ctrl+K, notificação) continua enquadrando com a câmera, como hoje.
- `mostrar` (Histórico) amplia sem mexer na câmera. A câmera precisa garantir só uma coisa: o quadro dentro
  da tela. Se o nó estiver fora da vista, chame `irPara` antes. A volta do ampliado vai para a vista de
  antes.
- Com a lousa menor que 640×420, use a lousa inteira com 16 px de margem.

## Pode tocar

- `src/renderer/src/lateral/gaveta.ts`, `gaveta.test.ts`, `Lateral.tsx`, `CascaGaveta.tsx`
- `src/renderer/src/estilos/historico.css` (CSS da `.gaveta`)
- `src/renderer/src/lousa/Lousa.tsx`, `lousa/nos.ts` + `nos.test.ts` (ou `lousa/vistaLivre.ts` + teste)
- `src/renderer/src/lousa/useAmpliar.ts`, `lousa/QuadroNode.tsx`, `estilos/quadro-moldura.css`
- `src/renderer/src/componentes/Terminal.tsx`, `componentes/nitidez.ts` + teste (só o necessário ao ampliado)
- `src/renderer/src/componentes/icones.ts` (o alfinete, se faltar)
- `src/renderer/src/estilos/lousa.css` ou o CSS da casca da lousa, para a lousa começar depois da gaveta fixa

## Não pode

- Não toque em `App.tsx`, `topo/*`, `leitor/*`, `paleta/*`, `config/*` nem `estilos/leitor.css`. Outros
  colegas estão neles agora.
- Não mude a posição nem o tamanho salvos de nenhum quadro.
- Não use dependência nova.

## Pronto quando

- `npx tsc --noEmit -p tsconfig.web.json` limpo; `npx vitest run` dos testes tocados verde; `npx eslint` nos
  arquivos tocados limpo (teto de 350 linhas).
- Na devolução, explique em 3 linhas como o crescimento foi feito e como a nitidez sabe que o quadro está
  ampliado.
- Diga que provas da janela podem mudar por causa da gaveta fechada por padrão: `lateral`, `historico`,
  `navegar`, `ferramentas`, `ampliar`. Não as rode. O Opus ajusta.
