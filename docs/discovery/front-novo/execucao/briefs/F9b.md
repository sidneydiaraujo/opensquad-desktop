# F9b · Configurações: Contas, Terminal e Agentes no desenho novo; os popovers saem

Leia antes `briefs/_comum.md` e o cartão F9 do `PLANO-EXECUCAO.md` §4. A F9a (commit 891ee80) fez a janela
(`src/renderer/src/config/JanelaConfig.tsx`), a busca (`secoes.ts`), Aparência, Atalhos e Atualização. Contas,
Terminal e Agentes ainda mostram o miolo dos popovers antigos (`topo/PainelContas`, `topo/Aparencia`,
`topo/ContextoConfig`, `topo/UsoConfig`). Esta fatia os redesenha.

## Referência (abra as fotos)

`docs/discovery/front-novo/proposta-c/referencias/`: `ajustes-contas.png`, `ajustes-terminal.png`,
`ajustes-agentes.png`, e `tema-escuro_ajustes.png` para o escuro. No protótipo (`proposta-c/index.html` e
`estilo.css`), procure "ajustes". Copie o visual das seções que a F9a já fez (`SecaoAparencia.tsx`,
`config-secoes.css`): mesma linha, rótulo, descrição, chave e escolha.

## O que fazer

- `config/SecaoContas.tsx`: as contas como na foto (ícone e cor da conta, nome, tipo Claude/Codex, uso quando
  houver), "+ Nova conta" e o que o `PainelContas` já fazia (renomear, cor, remover, registros, entrar). Use
  os mesmos hooks e chamadas (`topo/useContas.ts`, `UsoConta`, `IconeConta`); não crie canal de IPC.
- `config/SecaoTerminal.tsx`: o que o `topo/Aparencia.tsx` ajusta hoje (fonte, tamanho, paleta do terminal,
  nitidez etc.), no desenho da foto. Use as funções que já leem e gravam (`lerAparencia`, `aoMudarAparencia` e
  vizinhas); o `componentes/Terminal.tsx` continua escutando as mesmas.
- `config/SecaoAgentes.tsx`: o conteúdo de `ContextoConfig` e `UsoConfig` no desenho da foto, mais a chave
  **"Juntar o time"**, ligada por padrão. Desligada, o item "⇢ Juntar o time" do `lousa/MenuLinha.tsx` não
  aparece. Grave a preferência com `preferencia.ts` (`lerLigada`/`gravarLigada`, chave nova
  `config.juntarTime`; atenção: `lerLigada` devolve falso quando não há valor, então guarde a chave invertida,
  por exemplo `config.juntarTimeDesligado`) e ponha a regra numa função pura com teste. Se você achar que o
  main também oferece o "Juntar o time" por conta própria (veja `src/main/time/` e `handlers/time.ts`), não crie
  canal: pare e devolva a pergunta.
- `secoes.ts`: acrescente as palavras das três seções (conta, login, cor, fonte, tamanho, paleta, contexto,
  uso, juntar, time…) e o teste em `secoes.test.ts`.
- `JanelaConfig.tsx`: as três seções novas no lugar do miolo antigo.
- **Os popovers saem:** apague `topo/PainelContas.tsx`, `topo/Aparencia.tsx`, `topo/ContextoConfig.tsx` e
  `topo/UsoConfig.tsx` depois de mover o que presta para `config/` (componentes menores em arquivos próprios se
  passar de ~250 linhas). Antes de apagar, confira com `grep` que ninguém mais importa deles. O que o
  `Terminal.tsx` importa de lá (tipos e funções de aparência) não pode quebrar: se essas funções morarem em
  `topo/Aparencia.tsx`, mova-as para `config/aparenciaTerminal.ts` e troque só a linha do import no
  `Terminal.tsx` (única mudança permitida nele). CSS desses popovers que ficar sem uso sai de `estilos/topo.css`.
- Movimento só com `prefers-reduced-motion: no-preference`.

## Pode tocar

- `src/renderer/src/config/*`
- `src/renderer/src/topo/PainelContas.tsx`, `Aparencia.tsx`, `ContextoConfig.tsx`, `UsoConfig.tsx` (mover e
  apagar), `topo/UsoConta.tsx` e `topo/IconeConta.tsx` (só se precisar exportar algo), `estilos/topo.css`
- `src/renderer/src/lousa/MenuLinha.tsx` e quem o monta (só para esconder o "Juntar o time")
- `src/renderer/src/componentes/Terminal.tsx`: só a linha do import, se a função mudar de arquivo
- `src/renderer/src/preferencia.ts` só se precisar de um leitor novo (com teste)

## Não pode

- Não toque em `lousa/Lousa.tsx`, `lousa/Minimapa.tsx`, `estilos/lousa.css` nem no fundo da lousa: a F10 e a
  F13 estão neles agora. Nada de `paleta/*`, `lateral/*`, `leitor/*`.
- Nenhum canal de IPC novo.

## Pronto quando

- `npx tsc --noEmit -p tsconfig.web.json` limpo; `npx vitest run src/renderer/src/config` verde (e o teste da
  regra do "Juntar o time"); `npx eslint` limpo nos tocados.
- A devolução lista também quais seletores e textos as provas `aparencia`, `painel`, `uso`, `juntar-time`
  procuram (abra os cenários em `provas/cenarios/`; não rode) e que mudaram, com o seletor novo de cada um.
