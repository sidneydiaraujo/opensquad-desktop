# F9a · Janela de Configurações: estrutura, busca, Aparência, Atalhos e Atualização

Leia antes `briefs/_comum.md`. Cartão F9 do `PLANO-EXECUCAO.md` §4. A F9 foi dividida em duas: esta é a F9a.
A F9b (Contas, Terminal e Agentes no desenho novo, e os popovers antigos saindo) vem no próximo pedido.

## Referência (abra as fotos)

`docs/discovery/front-novo/proposta-c/referencias/`:
- `ajustes.png` (Aparência);
- `ajustes-atalhos.png`;
- `ajustes-atualizacao.png`;
- `tema-escuro_ajustes.png`.

Para ver a navegação inteira, abra também `ajustes-contas.png`. No protótipo (`proposta-c/index.html` e
`estilo.css`), procure "ajustes" e "config".

## O que fazer

- **Pasta nova** `src/renderer/src/config/`, cada arquivo bem abaixo de 350 linhas:
  - `JanelaConfig.tsx`: a janela no centro, com a navegação à esquerda (Aparência, Contas, Terminal,
    Agentes, Atalhos e Atualização, na ordem da foto), a busca no alto e a seção à direita. O Esc fecha, e um
    clique fora também. O foco fica preso na janela enquanto ela está aberta.
  - `secoes.ts` + `secoes.test.ts`: a lista das seções com as palavras de cada uma, e a busca (função pura).
    Achar "tema", "escuro", "cor", "atalho", "versão" etc. leva à seção certa. Sem acento e sem diferença de
    maiúscula.
  - Uma seção por arquivo:
    - `SecaoAparencia.tsx`: o tema (claro, escuro e o que mais o app já tiver) e a cor de destaque, com as 6
      de `temas/destaque.ts`. Use as funções que já gravam e aplicam o tema e o destaque. Procure
      quem faz isso hoje; não reescreva.
    - `SecaoAtalhos.tsx`: a lista dos atalhos que o app já tem. Procure de onde eles vêm (a paleta e o
      `componentes/teclas.ts` têm uma parte). Se não houver uma lista única, monte uma em `config/atalhos.ts`,
      só com os que existem de verdade.
    - `SecaoAtualizacao.tsx`: a versão e o estado da atualização, com os mesmos dados e as mesmas ações que o
      `topo/AvisoAtualizacao.tsx` já usa. Pela tela, só os canais que já existem.
  - `config.css` (ou `estilos/config.css`), só com os tokens do tema (`--papel`, `--tinta`, `--marca`…).
- **Contas, Terminal e Agentes nesta fatia:** a navegação mostra os itens, e cada seção mostra o conteúdo que
  já existe, reaproveitado sem redesenho:
  - Contas: os cartões e "+ Nova conta" do `topo/PainelContas.tsx`;
  - Terminal: o `topo/Aparencia.tsx`;
  - Agentes: `ContextoConfig` e `UsoConfig`.

  Se algum deles só funciona como popover (por exemplo, com o `useFecharFora`), extraia o miolo para um
  componente exportado no mesmo arquivo e use esse miolo nos dois lugares. O redesenho é da F9b.
- **Como abre:**
  - a engrenagem da ilha da direita (`topo/BarraTopo.tsx`) passa a abrir a janela no lugar do popover;
  - o `Ctrl+,` também abre;
  - se a paleta tiver um comando de configurações ou de contas, ele também abre a janela. Isso vale só se a
    ligação estiver no `App.tsx`, porque a pasta `paleta/` é de outro colega agora.

  O `PainelContas` pode ficar sem uso, mas não o apague; a F9b decide.
- Movimento só com `prefers-reduced-motion: no-preference`.

## Pode tocar

- `src/renderer/src/config/*` (novo)
- `src/renderer/src/topo/BarraTopo.tsx`, `topo/PainelContas.tsx`, `topo/Aparencia.tsx`,
  `topo/ContextoConfig.tsx`, `topo/UsoConfig.tsx` (só para extrair o miolo)
- `src/renderer/src/App.tsx` (montar a janela e o `Ctrl+,`)
- `src/renderer/src/estilos/topo.css` (só se a engrenagem precisar)

## Não pode

- Não toque em `lateral/*`, `lousa/*`, `leitor/*`, `paleta/*`, `componentes/Terminal.tsx` nem
  `estilos/historico.css`: outros colegas estão neles agora.
- Não crie canal de IPC novo. Se for preciso, pare e pergunte.

## Pronto quando

- `npx tsc --noEmit -p tsconfig.web.json` limpo.
- `npx vitest run src/renderer/src/config` verde.
- `npx eslint` nos arquivos tocados limpo.
- A devolução lista:
  - de onde vieram os atalhos;
  - quais seletores de CSS e de texto antigos as provas `aparencia`, `painel`, `uso`, `juntar-time`,
    `atualizar` e `atalhos` podem estar procurando e que mudaram (abra os cenários em `provas/cenarios/`
    para ver; não rode as provas).
