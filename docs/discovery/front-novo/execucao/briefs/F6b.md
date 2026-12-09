# F6b · Estados do quadro: abrir ao lado, busca no terminal e editar o papel

Leia antes `_comum.md` e `_geometria-pedido4.md`. Cartão: `PLANO-EXECUCAO.md` §4 F6 (metade 2; a F6a faz
ampliado e vários selecionados ao mesmo tempo, em outros arquivos). A F5 fez o quadro novo
(`.quadro-cartao`/`.quadro-obj`, aba da conta, `CabecalhoQuadro.tsx`, `FaixaEstado`, rodapé).

## Referência (modo FIDELIDADE)
- `proposta-c/referencias/aolado.png`: ao passar o mouse no quadro, um "+" redondo pequeno aparece **fora**
  do cartão, na borda direita, à altura do terminal. O clique abre um menu "Abrir outro quadro nesta pasta"
  com dois itens com ícone, título e subtítulo: "Agente avulso / Mesma conta, mesma pasta" e
  "Terminal PowerShell / Sem IA, só o terminal". Hoje o "+" fica no cabeçalho (desvio anotado na F5 que esta
  fatia resolve). Itens e funções: os mesmos de hoje em `lousa/BotaoAoLado.tsx`.
- `proposta-c/referencias/buscaterm.png`: Ctrl+F abre uma caixinha no canto de cima à direita do terminal:
  campo, contador "1 de 3", setas ↑ ↓ (ícones) e ×; o achado fica marcado com contorno `--marca`.
  Hoje: `componentes/BuscaTerminal.tsx` + `.busca-terminal` em `estilos/terminal.css`.
- `proposta-c/referencias/papel.png`: clicar no papel (subtítulo "Líder do time") vira edição no lugar,
  com contorno fino e cursor; Enter salva, Esc cancela. Hoje: `lousa/PapelDoQuadro.tsx` + `.papel-quadro*`
  em `estilos/cabecalho.css`. A regra de limpar o texto (`limparPapel`) não muda.
- Código do protótipo: `proposta-c/index.html`, `estilo.css`, `app.js` (procure `aolado`, `mais-lado`,
  `buscaterm`, `papel`).

## Pode tocar
`lousa/BotaoAoLado.tsx`, `lousa/CabecalhoQuadro.tsx` (só para tirar/mover o "+"), `lousa/PapelDoQuadro.tsx`,
`componentes/BuscaTerminal.tsx`, `estilos/terminal.css`, `estilos/cabecalho.css`,
`estilos/quadro-cabecalho.css`, e os cenários `provas/cenarios/paleta.js` (usa `.busca-terminal`) e
`cabecalho.js` só trocando seletor. O "+" pode continuar sendo renderizado dentro do cabeçalho e ser
posicionado para fora do cartão só por CSS (`position: absolute` relativo ao `.quadro-cartao`): assim você
não precisa de `QuadroNode.tsx`, que é da F6a. Se não der, pare e pergunte.

## Não pode
- `QuadroNode.tsx`, `Lousa.tsx`, `useAmpliar.ts`, `BarraEnvio.tsx`, `quadro-estados.css`,
  `quadro-moldura.css`, `lousa.css`, `envio.css` (F6a); `topo/*`, `lateral/*`, `explorador/*`,
  `lousa/barra/*`, `App.tsx`, `styles.css`.
- Mudar o que o "abrir ao lado" cria (mesma conta, mesma pasta; quem decide é o main) ou a busca do xterm.

## Pronto quando
- `npx vitest run` dos testes tocados, `npx tsc --noEmit -p tsconfig.web.json` e eslint limpos; ≤ 350 linhas.
- O Opus roda `copias`, `tamanho`, `paleta`, `cabecalho` e a `front-fotos`, e compara com `aolado.png`,
  `buscaterm.png` e `papel.png`. Diga na devolução como chegar em cada estado na mão (para a foto).
