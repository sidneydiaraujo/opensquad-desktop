# F1b · Janela, xterm e React Flow seguem o tema; cor solta vira token

Leia antes `briefs/_comum.md` e `briefs/F1a.md` (já feita: `src/renderer/src/temas/`, tokens com os nomes do
protótipo, renome aplicado em todo o código). Cartão: `PLANO-EXECUCAO.md` §4 F1.

## Referência
`proposta-c/referencias/inicio.png`, `tema-escuro.png`, `tema-escuro_ajustes.png` (abra as três). Terminal
claro no tema claro: fundo `--term-bg`, texto `--term-tx` (protótipo `estilo.css`).

## Pode tocar
- `src/shared/ipc.ts`, o handler no main (onde os outros `app:*` moram), `src/preload/*`,
  `src/main/window.ts`: canal **`app:aparenciaJanela`** (tela → main, `{ tema: 'claro' | 'escuro' }`, schema
  zod) que guarda a escolha num arquivo de preferência do app (na pasta de dados do Mãozinha, nunca em
  `~/.claude*`/`~/.codex*`) e muda `backgroundColor` da janela; na próxima abertura a janela já nasce na cor
  de `--chao` do tema salvo (sem piscar escuro antes do claro). Siga o padrão dos canais existentes, com teste
  do schema/handler se os vizinhos têm.
- `src/renderer/src/temas/aplicar.ts` (chamar o canal ao trocar).
- `componentes/tema.ts` + `tema.test.ts`, `componentes/Terminal.tsx`: o xterm usa `minimumContrastRatio: 4.5`;
  ganha as paletas `claro` e `escuro` (fundo/texto/cursor/seleção dos tokens `--term-*` do tema; ANSI legível
  no fundo claro, com `brightBlack` corrigido para ≥ 3:1 sobre o fundo); por padrão **segue o tema da tela**
  e troca na hora quando o tema muda; a paleta escolhida à mão em Ajustes (Abyss etc.) vence. Use
  `paletaDoTerminal()` de `temas/preferencias.ts` para a migração da preferência antiga.
- `topo/Aparencia.tsx` (+ seu CSS): uma linha "Tema da tela: Claro | Escuro" e, na paleta do terminal, a
  opção "Seguir o tema" (padrão). É provisório até a F9 (janela de Ajustes).
- `lousa/Lousa.tsx`: `colorMode` do React Flow segue o tema; `estilos/tokens.css` bloco do React Flow vale
  para os dois modos; pontilhado com `--ponto` (gap e tamanho como o protótipo: 22 px, ponto ~1,1 px).
- `provas/cenarios/front-fotos.js` (opção `escuro` pelo jeito oficial: `trocarTema`/chave `lousa.tema`) e
  `provas/cenarios/aparencia.js` se a mudança do popover quebrar seletores.
- **Cor solta → token:** nos CSS de `estilos/` e `styles.css`, troque cores fixas que dependem do tema
  (fundos, textos, bordas escritos em `#hex`/`rgb`) por `var(--...)`. Não mude forma, só a cor. Se a lista
  passar de ~15 arquivos, faça os que mais aparecem nas fotos (lousa, quadro, topo, lateral, paleta, novo
  quadro, leitor) e liste o resto na devolução.

## Não pode
- Mudar forma de componente, IPC existente, isolamento de contas.
- Passar `process.env` ou caminho vindo da tela; a tela só manda o nome do tema.

## Pronto quando
- `npx vitest run` nos testes tocados passa; `npx tsc` limpo; `npx eslint` limpo nos tocados; ≤ 350 linhas.
- O Opus roda `npm run check`, as provas `aparencia`, `front-fotos`, `front-fotos escuro` e compara com
  `inicio.png` e `tema-escuro.png`.

## Notas da conferência da F1a (Opus)
- Riscos deixados para esta fatia: a classe `.dark` do React Flow ainda pinta nós e arestas; os `--bloco-*` em
  `blocos.css` e a cor fixa em `lousa/blocos/arestasConectores.ts` não seguem o tema; o chip da conta em
  `novo.css` usa `--marca-tx` sobre a cor da conta (confira o contraste).
- A prova `aparencia` já falha antes desta fatia: `antes.tamanho` sai `11px` (a nitidez por zoom, A14, muda a
  letra) e a prova espera `14px`. Não é seu para consertar; só não piore os outros campos (cores, guardado,
  `depois === antes`). Se mexer no cenário, mantenha essa checagem como está.
