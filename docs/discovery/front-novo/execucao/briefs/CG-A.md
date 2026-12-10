# CG-A · Selo GRÁTIS / PAGO nas contas

Leia antes `briefs/_comum.md`, o cartão **CG-A** em `execucao/PLANO-EXECUCAO.md` (§4b) e a seção 4 de
`docs/discovery/contas-gratuitas/viabilidade.md`. Esta fatia **mexe no main de propósito** (campo salvo + canal novo),
sempre na ordem do CLAUDE.md: `shared/ipc.ts` → `handle()` com zod → preload.

Outro colega (CG-D1, quadro de site) trabalha **ao mesmo tempo** em `src/shared/model.ts`, `src/shared/ipc.ts`,
`src/main/estado/esquema.ts` e `src/preload/index.ts`, em outras linhas. Nesses quatro arquivos, faça edições pequenas e
pontuais (Edit, nunca reescrever o arquivo inteiro); se o Edit reclamar que o arquivo mudou, leia de novo e refaça só a sua linha.

## O que fazer

1. **Tipo:** `export type PlanoConta = 'gratis' | 'pago'` em `src/shared/model.ts`, e `tipoPlano?: PlanoConta` em `Perfil`
   (comentário: informado pelo usuário; ausente = não informado) e no registro de `EstadoSalvo.perfis`. **Não** confunda com
   `StatusConta.plano`, que é o `subscriptionType` cru lido do Claude e continua como está.
2. **Regra pura** `src/shared/plano.ts` + `plano.test.ts` (sem imports além de tipos de `./model`):
   - `planoDaConta(subscriptionType: string | null | undefined): PlanoConta | null`: `free` → `'gratis'`;
     `pro`, `max`, `team`, `enterprise` → `'pago'` (sem diferenciar maiúsculas, aparando espaços); o resto e vazio → `null`.
   - `planoDoPerfil(p: PerfilComConta): PlanoConta | null`: o `tipoPlano` informado vence; sem ele, na conta `claude`, o
     `planoDaConta(p.conta.plano)`; nas outras, `null`.
   - `DICA_GRATIS` = "Conta grátis: limite curto, e o que você manda pode treinar o modelo. Não use com dado de cliente."
   - Testes: cada valor do `subscriptionType`, maiúscula, `null`; o informado vencendo o detectado; Codex sem informado = null.
3. **Salvar:** o zod do perfil em `src/main/estado/esquema.ts` aceita `tipoPlano: z.enum(['gratis','pago']).optional().catch(undefined)`
   (valor estranho vira ausente, o resto do perfil fica). Teste no teste do esquema/armazém que já existe ao lado (`armazem.test.ts`
   ou o que lê perfis): perfil antigo sem o campo passa; valor errado some sem derrubar o perfil.
4. **Serviço:** `src/main/perfis/servico.ts` monta o `Perfil` com o `tipoPlano` salvo, ganha `definirPlano(perfilId, plano: PlanoConta | null)`
   (null apaga o campo; igual ao `definirGit`), e `criar(provedor, nome, plano?)` grava o plano quando vier. Teste em `servico.test.ts`.
5. **Canal:** `perfisDefinirPlano: 'perfis:definirPlano'` em `src/shared/ipc.ts` + `definirPlano(perfilId, plano)` na `LousaApi`
   (seção `perfis`); `criar` ganha o terceiro parâmetro opcional `plano`. Em `src/main/handlers/perfis.ts`: zod
   `{ perfilId: string.min(1), plano: z.enum(['gratis','pago']).nullable() }` e o `Criar` ganha `plano` opcional do mesmo enum.
   Preload: só repassa.
6. **Etiqueta** `src/renderer/src/componentes/SeloPlano.tsx` (novo): recebe o `PerfilComConta`, usa `planoDoPerfil`; com
   `'gratis'` mostra a etiqueta "GRÁTIS" com `title={DICA_GRATIS}`; com `'pago'` ou `null` **não mostra nada** (decisão do Opus:
   pago é o normal, só o grátis precisa de aviso). Estilo em `src/renderer/src/estilos/selo-plano.css` (novo, importado onde os outros
   css são importados): pílula pequena, letras maiúsculas ~10px, peso 600, fundo e texto num **cinza-esverdeado neutro** com tokens
   novos `--selo-gratis-fundo` e `--selo-gratis-tinta` em `temas/contrato.ts`, `claro.ts` e `escuro.ts`; o par precisa de contraste
   ≥ 4,5:1 nos dois temas — acrescente o par ao teste `temas/contraste.test.ts`. Nunca coral nem laranja.
7. **Onde aparece:**
   - cabeçalho do quadro: ao lado do nome da conta (`src/renderer/src/lousa/ContaDoQuadro.tsx` ou `CabecalhoQuadro.tsx`, o que
     mostra a conta), e também em cada conta da lista que esse menu abre;
   - gaveta da lateral, seção "Por conta" (`src/renderer/src/lateral/GavetaQuadros.tsx`);
   - janela "novo quadro", na escolha da conta (`src/renderer/src/lousa/NovoConta.tsx`).
   O selo não pode empurrar nem cortar o que já está ali: se faltar espaço, o nome da conta encolhe com reticências, o selo não.
8. **Informar o plano:**
   - janela de nova conta (`src/renderer/src/componentes/NovaConta.tsx`): campo "Plano" com duas opções, **Grátis** e **Pago**, e
     "Não sei" como padrão (manda `undefined`). Para Claude, um texto curto: "No Claude o Mãozinha descobre sozinho depois do login."
   - cartão da conta nos Ajustes (`src/renderer/src/config/CartaoContaConfig.tsx`): o mesmo controle (Grátis / Pago / Não informado),
     que chama `definirPlano`. Na conta Claude, mostra o detectado ("Detectado: Pago") quando não há informado.
   Use os controles que esses arquivos já usam (segmentado/rádio de `config/Controles.tsx` se servir). Se algum passar de 350 linhas,
   tire a parte nova para um componente ao lado (ex.: `config/PlanoDaConta.tsx`).
9. **Decisão D90** em `docs/DECISOES.md` (logo depois da D89; a D90 está reservada para esta fatia): selo informado pelo usuário;
   automático só no Claude, pelo `subscriptionType`; nunca ler o `auth.json`; só o grátis ganha etiqueta.

## Pode tocar

- `src/shared/model.ts`, `src/shared/ipc.ts`, `src/shared/plano.ts` + teste (novos)
- `src/main/estado/esquema.ts` (+ o teste que cobre perfis), `src/main/perfis/servico.ts` + teste, `src/main/handlers/perfis.ts`
- `src/preload/index.ts` (só a seção `perfis`)
- `src/renderer/src/componentes/SeloPlano.tsx`, `estilos/selo-plano.css` (novos), `componentes/NovaConta.tsx`,
  `config/CartaoContaConfig.tsx` (e um componente novo ao lado, se precisar), `lousa/ContaDoQuadro.tsx`, `lousa/CabecalhoQuadro.tsx`,
  `lateral/GavetaQuadros.tsx`, `lousa/NovoConta.tsx`, o arquivo onde os `.css` são importados
- `src/renderer/src/temas/contrato.ts`, `claro.ts`, `escuro.ts`, `contraste.test.ts`
- qualquer outro lugar que crie um `Perfil` literal e quebre no `tsc` por causa do campo novo (só se quebrar; liste na devolução)
- `docs/DECISOES.md` (só a D90)

## Não pode

- Ler `auth.json`, escrever em `~/.claude*` ou `~/.codex*`, mexer em `montarAmbiente()`/`perfis/ambiente.ts`.
- Qualquer coisa de quadro de site (`src/main/sites/`, `src/shared/ipcSite.ts`, `src/preload/site.ts`): é do CG-D1.
- Provas da janela (o Opus roda `cabecalho`, `lateral`, `templates` e `front-fotos`). Mas se você renomear classe que um cenário em
  `provas/cenarios/` usa, conserte o cenário e diga qual.

## Pronto quando

- `npx vitest run src/shared/plano.test.ts src/main/perfis/servico.test.ts src/renderer/src/temas/contraste.test.ts` e o teste do esquema
  verdes; `npx tsc --noEmit -p tsconfig.web.json` e `-p tsconfig.node.json` limpos; `npx eslint` limpo nos tocados.
- Conta Codex nova com "Grátis" mostra o selo nos três lugares; conta Claude `free` mostra sem ninguém informar; perfil antigo não muda nada.
