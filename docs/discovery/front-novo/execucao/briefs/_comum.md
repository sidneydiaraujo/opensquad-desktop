# Regras comuns a todo brief do front novo

Leia junto com o brief da sua fatia. Raiz do repositório: a pasta onde está este `docs/`.

- Você escreve código; o Opus confere e comita. **Não faça commit, push, tag, `dist`, `soltar-versao`.**
- **Não rode `npm run check` inteiro nem as provas da janela** (outros colegas mexem na mesma pasta ao mesmo
  tempo). Rode só `npx tsc --noEmit -p tsconfig.web.json` (ou o tsconfig da tela que existir) quando ajudar e
  `npx vitest run <arquivo de teste>` dos testes que você escreveu ou que cobrem o que tocou;
  `npx eslint <arquivos tocados>` também pode.
- Toque **só** os arquivos que o seu brief lista. Precisou de outro? Pare e devolva a pergunta.
- `CLAUDE.md` da raiz vale inteiro: teto de 350 linhas por arquivo (o lint barra), regra de negócio em função
  pura com teste `*.test.ts` ao lado, `console` só em `src/main/log.ts`, canal de IPC na ordem
  `src/shared/ipc.ts` → `handle()` com zod no main → preload, a tela não importa Node/Electron/`src/main`.
- Nenhuma dependência nova. Nada de `dangerouslySetInnerHTML`. Movimento respeita `prefers-reduced-motion`.
  Nenhuma cor perto do coral `#D97757`.
- Comportamento não muda (IPC existente, isolamento de contas, `montarAmbiente()`), salvo o que o brief pede.
- Fotos de referência: `docs/discovery/front-novo/proposta-c/referencias/*.png`; protótipo em
  `docs/discovery/front-novo/proposta-c/` (`index.html`, `estilo.css`). A foto vale mais que a descrição.
- Comentários e textos da interface em português, como o resto do código.

## Devolução (sua última mensagem)

1. Arquivos tocados (criados, alterados, apagados), um por linha.
2. Saída resumida dos testes que rodou (comando + passou/falhou).
3. Desvios da foto/protótipo ou do brief, com o motivo (uma linha cada).
4. Dúvidas ou riscos que o Opus precisa conferir.
