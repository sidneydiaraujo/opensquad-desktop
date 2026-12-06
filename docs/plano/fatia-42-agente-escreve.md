# Fatia 42 · F6: o agente lê e escreve na lousa (MCP, só Claude)

Escrito em 06/12/2026 pelo Opus, a pedido do Sidney ("comece a F6 do plano lousa-planejamento"). O porquê está em
`docs/discovery/espaco-planejamento/03-arquitetura.md` (3c e F6) e em `docs/plano/lousa-planejamento.md` (F6).
A F6 fica inteira com o Opus (plano e código). A porta "só depois de a F4 virar uso real" foi aberta pelo Sidney
quando mandou começar.

## O que o usuário vê

Um agente Claude ligado a um frame (ou a blocos) pode ler o que está ligado a ele, sem colagem. Quando o usuário
pede "monte um fluxo de onboarding", ele cria um **frame novo ligado ao seu quadro**, com stickies, formas,
textos e linhas dentro. Aparece no topo o aviso "Claude 3 criou 9 blocos · Desfazer", e um clique tira tudo o que
veio daquela chamada. O agente nunca apaga nada. Bloco do usuário ele só lê; para mudar, cria um bloco novo
ligado a ele.

## Regras (viram a D81)

1. **Só Claude, só MCP.** O Codex segue só com o bloco → agente (F4). As ferramentas entram no servidor
   `maozinha` que já existe, com a mesma chave por quadro (chave → quadroId). O agente nunca escolhe o quadro.
2. **Alcance do quadro Q** (`alcanceDoQuadro`) é a soma de:
   - os blocos com um conector direto entre o bloco e Q (em qualquer sentido);
   - o que está dentro (`dentroDoFrame`) de cada frame do item anterior;
   - os blocos com `origem = { de: 'agente', quadroId: Q }`, e o que está dentro dos frames deles.

   Bloco ligado a outro quadro (de qualquer conta) fica fora, a não ser que o usuário o tenha posto num frame
   ligado a Q.
3. **Só cria, ou muda o que criou.** `atualizar_blocos` só vale em blocos com `origem.quadroId === Q`. Ele muda
   conteúdo e também a **caixa** (posição e tamanho), para o agente corrigir o próprio desenho. Não há `remover`
   nem `desligar`.
4. **Uma chamada a `criar_blocos` vale um lote** (`l_` + 10 letras). Todos os blocos e conectores da chamada
   nascem com `origem: { de: 'agente', quadroId, lote }`. Desfazer o lote é um `remover` desses blocos (os
   conectores saem junto, como já faz o `remover`).
5. **O main decide o lugar.** O agente dá as posições **relativas ao interior do frame** (0,0 é o canto de cima à
   esquerda, abaixo do título). O main calcula o tamanho do frame e acha um lugar livre perto da âncora (um bloco
   do alcance) ou do próprio quadro, sem cobrir bloco nem quadro. O frame novo nasce ligado ao quadro (rótulo
   "criou").
6. **Limites por chamada:** 40 blocos, 60 conectores, 40 itens de atualização, página de leitura com até 40 blocos
   ou 30 000 letras. Os limites do documento (2 000 blocos e 8 MB) continuam valendo no `servico.aplicar`.
7. **Texto do usuário não é instrução.** O `ler_blocos` abre com a mesma frase do `contextoDaSelecao`. O texto
   que o agente escreve passa por `semControles` (D73) antes de virar bloco.

## Ferramentas (contrato com o Claude)

| Ferramenta | Argumentos | Resposta (texto) |
|---|---|---|
| `ler_blocos` | `{ pagina?: number }` (de 1 em diante) | Markdown com o id real de cada bloco (`b_…`), tipo, cor, `rev`, de quem é ("seu" ou "do usuário"), a caixa e o frame em que está, e os conectores entre blocos do alcance. No fim, "página N de M". |
| `criar_blocos` | `{ titulo?, frame?, perto?, template?, blocos: [{ ref, tipo, texto?/titulo?, cor?, forma?, borda?, fonte?, tamanho?, x, y, largura?, altura? }], conectores?: [{ de, para, rotulo?, setas?, traco?, estilo? }] }` | O lote, o id do frame e a lista `ref → id` (com rev). Também os avisos: blocos que se sobrepõem, cor trocada pela padrão. |
| `atualizar_blocos` | `{ blocos: [{ id, rev, texto?, titulo?, cor?, forma?, borda?, fonte?, tamanho?, x?, y?, largura?, altura? }] }` | Item a item: "ok (rev N)", "recusado: bloco do usuário; crie um bloco novo ligado a ele", "rev velha: o texto atual é …" ou "não existe ou fora do seu alcance". |

Detalhes do `criar_blocos`:
- Sem `frame`, o main cria um frame novo com `titulo` (padrão "Do agente"). Com `frame` (id de um frame **criado
  por este quadro**), os blocos entram nele e o frame cresce se precisar (um `mover` do próprio frame).
- `perto` é um id do alcance. Sem ele, o lugar livre é procurado ao lado do quadro.
- `template` é o id de um dos 12 templates (`templatePorId`). Ele é instanciado no lugar livre, com origem
  agente e o lote, e o frame de fora do template é o que se liga ao quadro. Com template, `blocos` pode vir
  vazio.
- `de` e `para` dos conectores são uma `ref` desta chamada ou um id do alcance. Ponta em quadro não vale.
- Tamanho padrão de cada tipo é o mesmo da tela (`NOVO` do `useBlocos`): sticky 200×200, forma 220×140,
  texto 280×60, frame 800×500. Esses valores passam para `src/shared/blocos.ts` como `TAMANHO_NOVO`, e a tela
  passa a importar de lá.
- A ordem de camada segue o `instanciar`: frames abaixo de tudo, o resto acima.

## Tarefas

### T42.1 · Alcance e leitura (puro)

- **Nasce:** `src/main/mcp/blocos/alcance.ts` e `alcance.test.ts`.
  ```ts
  export const PAGINA_LER = { blocos: 40, letras: 30_000 } as const
  export function alcanceDoQuadro(doc: DocumentoBlocos, quadroId: string): Set<string>
  export function ehDoQuadro(b: Bloco, quadroId: string): boolean
  export function lerBlocos(doc: DocumentoBlocos, quadroId: string, pagina: number): string
  ```
- **Testes:**
  - bloco ligado a Q entra, e bloco ligado a outro quadro não;
  - o conteúdo de frame ligado entra;
  - o que o agente criou entra mesmo sem conector;
  - frame criado por ele traz o que tem dentro;
  - conector bloco–bloco só aparece se as duas pontas estão no alcance;
  - a paginação fecha em 40 blocos e em 30 000 letras, e uma página fora da faixa diz quantas há;
  - alcance vazio dá um texto que ensina a ligar.

### T42.2 · Criar (puro)

- **Nasce:** `src/main/mcp/blocos/lugar.ts`, `criar.ts` e os dois `*.test.ts`.
  ```ts
  export function lugarLivre(ocupados: readonly Caixa[], tamanho: { largura: number; altura: number }, perto: Caixa): { x: number; y: number }
  export interface PedidoCriar { titulo?: string; frame?: string; perto?: string; template?: string; blocos: BlocoPedido[]; conectores: ConectorPedido[] }
  export type Criacao = { ok: true; ops: Op[]; lote: string; frameId: string; refs: Map<string, string>; avisos: string[] } | { ok: false; erro: string }
  export function planejarCriacao(doc, quadroId, ctx: { quadros: readonly Caixa[]; quadro: Caixa; novoId(): string; lote: string }, pedido: PedidoCriar): Criacao
  ```
- **Testes:**
  - esquema do zero: frame novo + 5 blocos + 4 conectores, tudo dentro do frame (`contem`), num lote só, e o
    frame ligado ao quadro;
  - `lugarLivre` não cobre bloco nem quadro;
  - `perto` fora do alcance é recusado;
  - `frame` de outro dono é recusado;
  - `ref` repetida e conector com ponta desconhecida são recusados;
  - mais de 40 blocos é recusado;
  - sobreposição entre blocos novos vira aviso;
  - template instanciado vem com origem agente;
  - texto com ESC chega sem ele;
  - aplicar as ops e depois as inversas devolve o documento de antes.

### T42.3 · Atualizar (puro)

- **Nasce:** `src/main/mcp/blocos/atualizar.ts` e `atualizar.test.ts`.
  ```ts
  export function planejarAtualizacao(doc, quadroId, itens: ItemAtualizar[]): { ops: Op[]; linhas: string[] }
  export function respostaDaAtualizacao(linhas: string[], r: RespostaAplicar, mapa: number[]): string
  ```
- **Testes:**
  - bloco do usuário é recusado com "crie um bloco novo ligado a ele";
  - bloco de outro agente é recusado;
  - `rev` velha devolve o texto atual;
  - a caixa vira `mover`;
  - o campo que o tipo não tem é ignorado;
  - id fora do alcance diz que não existe.

### T42.4 · Ligar ao servidor MCP

- **Nasce:** `src/main/mcp/blocos/definicoes.ts`, com os nomes, os esquemas zod e o JSON Schema de cada
  ferramenta e a `REGRA_BLOCOS`. Nasce também `src/main/mcp/blocos/ferramentas.ts`, com
  `ferramentasDeBlocos(acesso, quadroId)`. O `acesso` é `{ doc(), aplicar(ops), quadros(): Caixa[], caixaDo(id) }`.
- **Muda:**
  - `ferramentas.ts`: `FERRAMENTAS_NO_CLAUDE` ganha as 3, e a interface `Ferramentas` ganha `ler`,
    `criarBlocos` e `atualizarBlocos`.
  - `protocolo.ts`: o despacho vira uma tabela `nome → (args, ferramentas) => Promise<RespostaFerramenta>`, e o
    `tools/list` junta as definições.
  - `montar/time.ts`: as ferramentas de blocos usam uma porta ligada depois (`PortaBlocos.ligar(acesso)`, igual
    ao `digitou.ligar`). Antes de ligar, respondem "a lousa ainda está abrindo".
  - `handlers/blocos.ts`: devolve o `acesso`.
  - `index.ts`: liga a porta.
  - `alvo.ts`: a `REGRA_BLOCOS` entra junto da `REGRA_COLEGAS`, só no Claude com MCP.
- **Testes:**
  - o protocolo lista as 5 ferramentas e despacha cada uma pela tabela;
  - ferramenta desconhecida dá erro;
  - argumento inválido volta como `isError` com a frase do limite;
  - `ferramentasDeBlocos` chama `aplicar` com o lote e devolve as refs;
  - com a porta ainda não ligada, a resposta é o aviso;
  - o settings do agente libera as 5.

### T42.5 · Aviso "criou N blocos · Desfazer" (tela)

- **Nasce:**
  - `src/renderer/src/lousa/blocos/lotes.ts` (puro) e `lotes.test.ts`, com
    `lotesDoAgente(ops): Array<{ quadroId; lote; ids: string[] }>`;
  - `AvisoLote.tsx`, com a frase, o botão "Desfazer" e o ✕, que some sozinho em 20 s.
- **Muda:** `useDocumento` (avisa os lotes que chegam por `aoMudar`) e `Lousa.tsx` (mostra o aviso com o nome
  do quadro). "Desfazer" manda `remover` com `registrar`, então o Ctrl+Z traz o lote de volta.
- **Testes:** `lotesDoAgente` agrupa por lote e ignora o que é do usuário ou de template.

### T42.6 · Provas

- **Prova nova `agente-escreve`** (estado `agente-escreve`, opção `sem-claude`): o PowerShell do a1 faz o papel do
  Claude e chama as ferramentas com a chave do `a1.mcp.json`, como na prova `pedir-colegas`. A prova confere:
  - o `ler_blocos` traz o bloco e o frame ligados a a1 e não traz o bloco ligado a a2 (outra conta);
  - o `atualizar_blocos` no bloco do usuário é recusado;
  - o `criar_blocos` cria o frame com 4 blocos na tela, e o aviso aparece;
  - "Desfazer" tira tudo;
  - fotos.
- **`contrato-claude`:** abrir `/mcp` (comando da tela do Claude, sem mensagem ao modelo) e conferir que
  `maozinha` está conectado. A entrada nova em `contratoClaude.ts` registra as ferramentas e a versão em que
  isso foi provado.

### T42.7 · Medição real e fechamento

- Um Claude de verdade (conta Pessoal, acordo de 08/11), ligado a um frame vazio, recebe "monte um fluxo de
  onboarding de um app de tarefas". Contar: blocos criados, blocos fora do frame, pares que se sobrepõem,
  chamadas feitas e se ele usou `atualizar_blocos` para corrigir. O resultado vai para o diário.
- Revisão pelo `security-reviewer` e pelo `test-coverage-auditor` (agents) do diff da fatia; corrigir o que for
  real.
- Registrar a D81 em `DECISOES.md`, o cenário novo em `provas/README.md` e uma linha no diário. Atualizar o
  `ESTADO.md` (F6 feita, 0.4.18 pronta para soltar com o ok do Sidney) e o `CODEBASE_MAP.md` (cartógrafo).

## Pronto quando

- `npm run check` verde, e cada arquivo com menos de 350 linhas.
- A prova `agente-escreve` está verde:
  - o `ler_blocos` só vê o alcance de a1;
  - o bloco do usuário é recusado;
  - "Desfazer" tira o lote.
- O teste de criar um esquema do zero dentro do frame passa.
- A `contrato-claude` está verde com o `/mcp`.
- A medição real está no diário.

## Riscos

- **O contrato com o Claude muda a cada versão.** A `contrato-claude` passa a olhar o `/mcp`.
- **Agentes abertos antes da mudança não veem as ferramentas.** É preciso reabrir. Vai na nota da versão.
- **O agente desenhar mal** (sobreposição). Por isso existem o aviso na resposta, a caixa no
  `atualizar_blocos` e a medição.
- **Injeção por texto do usuário.** Mitigada pela frase e pelo alcance: um agente só lê o que o usuário ligou
  a ele.
