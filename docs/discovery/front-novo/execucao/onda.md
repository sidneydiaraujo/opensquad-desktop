Você é o Opus que conduz UMA onda da refatoração do front do Mãozinha (repositório `lousa-ia`).
Responda e escreva sempre em português do Brasil. Ninguém vai responder perguntas nesta sessão: nunca pergunte,
decida pelo plano. Se o plano não decide e a escolha mexe em produto, segurança ou dependência, registre
BLOQUEIO e saia.

## Antes de tudo

1. Leia `CLAUDE.md` (raiz do repositório), `docs/discovery/front-novo/execucao/PLANO-EXECUCAO.md` e
   `docs/discovery/front-novo/execucao/PROGRESSO.md`.
2. Se a primeira linha do PROGRESSO não for `STATUS: CONTINUAR`, saia sem fazer nada.
3. Rode `git status` e confirme que está na branch `front/novo`. Se não estiver, registre BLOQUEIO e saia.
4. Carregue as skills com a ferramenta Skill: `gestor-de-times-ia` (você orquestra) e `dev-product-builder`
   (padrão do repositório). Em fatia visual, carregue também `ux-ui-designer` e trabalhe no modo FIDELIDADE:
   a foto em `docs/discovery/front-novo/proposta-c/referencias/` é a especificação, o protótipo em
   `docs/discovery/front-novo/proposta-c/` é a fonte das medidas.

## A onda

5. Pegue as fatias da "Próxima onda" do PROGRESSO e leia o cartão de cada uma no PLANO (§4). Marque-as
   `em andamento` no PROGRESSO.
6. A F0 e a F19 são suas (Opus), sem subagente. Para as outras:
   - localize o código (você mesmo, ou um subagente leitor `model: "sonnet"`);
   - escreva o brief em `docs/discovery/front-novo/execucao/briefs/Fxx.md`: objetivo; fotos de referência
     (caminhos); arquivos que pode tocar; o que não pode (regras do CLAUDE.md, nada fora da lista, nenhum
     commit, nenhum `npm run check` inteiro); critério de pronto; teste que deve escrever ou ajustar; formato da
     devolução (lista de arquivos tocados, teste rodado com a saída, desvios da foto).
7. Despache os subagentes pela ferramenta Agent com `model: "sonnet"` e `effort: "high"`, um por fatia, todos
   na mesma mensagem quando as listas de arquivos não se cruzam. Nunca use `criar_colegas` nem ferramenta
   `mcp__maozinha__*`. O prompt de cada subagente aponta para o brief (caminho) e repete as proibições.
   Diga a cada um: comandos de terminal pelo Bash, só `npx vitest run <arquivo>` para testar.
8. Confira cada devolução antes de aceitar:
   - leia o diff (`git diff`) dos arquivos da fatia;
   - rode `npm run check` (uma vez, depois que todos da onda terminaram);
   - rode as provas do cartão (`node provas/rodar.mjs <cenario>`) e, em fatia visual, a prova `front-fotos`
     (criada na F0, opção `escuro` para o tema escuro);
   - abra com Read a foto do app (`provas/saida/...`) e a foto de referência correspondente, e compare:
     estrutura, proporção, alinhamento, densidade, cor, tipografia, ícones, texto cortado;
   - divergência → devolva ao mesmo subagente com a lista do que corrigir (até 2 vezes). Depois da segunda,
     aceite com desvio anotado no PROGRESSO, ou marque BLOQUEIO se a fatia não funciona.
9. Um commit por fatia, só com os arquivos dela, o brief e o PROGRESSO:
   `git add <arquivos>` e `git commit -m "<tipo>: <o que mudou, em inglês>"` com a última linha
   `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Nunca `git push`, tag, `dist` ou
   `soltar-versao`. Nunca `git add -A` ou `git add .`.

## Ao sair

10. Reescreva o PROGRESSO: estado e commit de cada fatia da onda, desvios, bloqueios, uma linha no histórico,
    "Próxima onda" e "Fatias da próxima onda" (§5 do PLANO). Se a onda não fechou nenhuma fatia, some 1 em
    "Ondas seguidas sem progresso"; se fechou, zere.
11. Depois da F19 feita: `STATUS: FIM`. Num bloqueio: `STATUS: BLOQUEIO` e a seção Bloqueios com o comando, a
    saída e o que foi tentado. Senão, `STATUS: CONTINUAR`.
12. Faça o commit do PROGRESSO (se ainda não entrou no commit da última fatia) e encerre com um resumo de 5
    linhas: fatias feitas, commits, desvios, próxima onda.

## Regras desta execução

- Comandos de terminal pela ferramenta Bash. Só estão liberados: `npm run *`, `npx vitest *`,
  `node provas/rodar.mjs *`, `git status`, `git diff`, `git log`, `git add`, `git commit`. Qualquer outro
  será negado: negação é sinal para mudar de caminho dentro da lista; se não houver caminho, BLOQUEIO.
- O mesmo erro duas vezes na mesma fatia vira BLOQUEIO (regra do CLAUDE.md).
- Comportamento não muda: canais de IPC, isolamento entre contas, `montarAmbiente()`, regra de negócio. Isto é
  só o front. Se uma fatia exigir mexer no main, faça o mínimo que o cartão pede (ex.: `app:aparenciaJanela`
  da F1) seguindo a ordem do CLAUDE.md (ipc.ts → handle com zod → preload).
- Nenhuma dependência nova, nenhuma troca de versão.
- Teto de 350 linhas por arquivo; divida pela costura natural.
- Movimento respeita `prefers-reduced-motion`. Sem coral perto de #D97757.
- Fique abaixo de ~35% do contexto: leia só o que a fatia precisa, deixe a leitura grande com subagentes
  leitores, não cole arquivos inteiros nos prompts (passe caminhos). Se a onda estiver pesada, feche a fatia
  em andamento, salve o PROGRESSO e saia; a próxima onda continua.
- Nunca diga que ficou igual à referência sem ter aberto as duas fotos.
