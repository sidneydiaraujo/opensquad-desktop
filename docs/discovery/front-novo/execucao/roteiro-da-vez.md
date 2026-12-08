Roteiro de UMA vez da refatoração do front do Mãozinha. Uma "vez" começa quando o Sidney pede
"segue a próxima fatia" (ou "segue o front") e termina com o relatório para ele conferir. Sem execução
automática: o Sidney confere cada vez e pede a próxima.

## Antes de tudo

1. Leia `docs/discovery/front-novo/execucao/PLANO-EXECUCAO.md` e `PROGRESSO.md` (mesma pasta).
2. `git status` limpo no `main`. Se houver mudança de outra sessão sem commit, pare e pergunte.
3. Carregue `gestor-de-times-ia` e `dev-product-builder`. Em fatia visual, também `ux-ui-designer` no modo
   FIDELIDADE: a foto em `docs/discovery/front-novo/proposta-c/referencias/` é a especificação.

## A vez

4. Pegue as fatias do "Próximo pedido" no PROGRESSO e leia o cartão de cada uma no PLANO (§4).
5. A F0 e a F19 são do Opus. Para as outras, escreva o brief em `execucao/briefs/Fxx.md`: objetivo, fotos de
   referência (caminhos), arquivos que pode tocar, o que não pode, critério de pronto, teste, formato da
   devolução (arquivos tocados, saída do teste, desvios da foto).
6. Despache um subagente por fatia (`model: "sonnet"`, `effort: "high"`), juntos quando os arquivos não se
   cruzam. Antes, siga a regra do Mãozinha (`criar_colegas` pergunta se o Sidney quer ver em quadros).
   Subagente não faz commit nem roda o `npm run check` inteiro: só `npx vitest run <arquivo>`.
7. Confira antes de aceitar: diff, `npm run check`, as provas do cartão e, em fatia visual, a `front-fotos`
   com a foto do app aberta ao lado da referência. Divergência volta ao subagente (até 2 vezes); depois
   disso, desvio anotado ou bloqueio.
8. Um commit por fatia no `main` (`git add <arquivos>`, nunca `-A`), em inglês, com o rodapé
   `Co-Authored-By`. Nunca push, tag, `dist` ou `soltar-versao`.

## Ao terminar

9. Atualize o PROGRESSO: estado e commit de cada fatia, desvios, bloqueios, uma linha no histórico e o
   "Próximo pedido".
10. Responda ao Sidney: o que mudou (com as fotos), como conferir no `npm run dev`, os desvios, e
    Feito / Não feito / Preciso de você.

## Regras

- Comportamento não muda (IPC, isolamento entre contas, `montarAmbiente()`), salvo o que o cartão pede.
- Nenhuma dependência nova. Teto de 350 linhas. Movimento respeita `prefers-reduced-motion`. Sem coral
  perto de #D97757.
- O mesmo erro duas vezes vira bloqueio: anote e pergunte.
- Contexto pesado: feche a fatia em andamento, salve o PROGRESSO e avise; o próximo pedido continua.
- Nunca diga que ficou igual à referência sem ter aberto as duas fotos.
