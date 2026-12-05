# Fatia 37 · F1 · Blocos: espinha e medição

Origem: `docs/plano/lousa-planejamento.md` (F1) e `docs/discovery/espaco-planejamento/03-arquitetura.md` (2.1 a 2.6,
4, 6). Esta fatia não traz cores, conectores, frames, desfazer na tela, migração da nota nem barra de seleção: tudo
isso é F2 e F3. O que entra é o **esqueleto** (tipos, operações, arquivo, canal, nó na lousa) e a **medição** que
decide se o React Flow aguenta.

Regras do CLAUDE.md valem inteiras: teto de 350 linhas, `console` só no `log.ts`, regra em função pura com teste,
IPC na ordem `shared/ipc → handle()+zod → preload`, a tela manda ids e valores e nunca caminho, conta ou comando.

## T37.1 · Tipos e operações puras (shared)

**Nasce `src/shared/blocos.ts`:** os tipos da seção 2.1 do 03-arquitetura, **sem** `Template` (é F5). Mais as
constantes de limite (2.4):

```ts
export const LIMITES_BLOCOS = {
  blocos: 2000, conectores: 3000, opsPorChamada: 200, bytesDocumento: 8 * 1024 * 1024,
  coordenada: 1_000_000, ladoMinimo: 8,
  letras: { sticky: 1000, forma: 2000, texto: 20000, frame: 120, rotulo: 200 },
} as const
export function novoIdBloco(): string // 'b_' + 10 letras de crypto.getRandomValues
export function documentoVazio(): DocumentoBlocos // { versao: 1, blocos: [], conectores: [] }
```

**Nasce `src/shared/blocos/ops.ts` (+ `ops.test.ts`):**

```ts
export type Op =
  | { op: 'criar'; bloco: Bloco }
  | { op: 'atualizar'; id: string; revBase: number; campos: CamposConteudo } // texto, cor, forma, borda, tamanho, titulo
  | { op: 'mover'; caixas: Array<{ id: string; caixa: Caixa }> }
  | { op: 'remover'; ids: string[] }
  | { op: 'ordem'; zs: Array<{ id: string; z: number }> }
  | { op: 'ligar'; conector: Conector }
  | { op: 'desligar'; ids: string[] }
export interface Recusa { indice: number; motivo: 'nao-existe' | 'rev-velha' | 'ja-existe' | 'limite'; atual?: Bloco }
export function aplicarOps(doc: DocumentoBlocos, ops: Op[]): { doc: DocumentoBlocos; inversas: Op[]; recusadas: Recusa[] }
```

- Nunca muta `doc`. Op recusada não para as outras. `inversas` vem na ordem de desfazer (a última op primeiro).
- `atualizar` sobe `rev` em 1; `mover` e `ordem` não sobem. `revBase` diferente do atual = `rev-velha` com `atual`.
- `remover` de bloco também remove os conectores que apontam para ele, e a inversa os religa.
- `criar` com id repetido = `ja-existe`; passar de 2000 blocos = `limite`.
- **Testes:** para cada op, "aplicar e depois aplicar as inversas volta igual" (`toEqual` no doc); `rev` sobe só
  com conteúdo; recusa por `rev` velha devolve o atual; remover leva conectores e a inversa traz de volta; doc
  original intacto (`Object.freeze` profundo no teste); limite de blocos.

## T37.2 · Esquema e arquivo (main)

**Nasce `src/main/blocos/esquema.ts` (+ test):**

- zod dos tipos com os limites; texto passa por `semControles` (`src/shared/digitar.ts`, D73) **antes** de guardar.
- `SchemaOps = z.array(SchemaOp).min(1).max(200)` para o canal.
- `lerBlocos(bruto: unknown): { doc: DocumentoBlocos; soLeitura: boolean; descartados: number }`: leitura
  tolerante item a item (bloco fora do formato sai, como no `esquema.ts` do estado); `versao > 1` → `soLeitura:
  true` com o doc lido do jeito que der (ou vazio), **nunca** gravado por cima. `migrarBlocos(bruto)` existe e hoje
  só aceita a versão 1.
- **Testes:** item ruim sai e o resto fica; texto com ESC chega limpo; versão 2 = só leitura; caixa 7×7 recusada,
  8×8 aceita; coordenada `Infinity` e `1e7` recusadas.

**Nasce `src/main/blocos/arquivo.ts` (+ test):**

```ts
export interface DiscoBlocos { ler(): Promise<string | null>; gravar(texto: string): Promise<void>; isolar(): Promise<void> }
export function discoReal(caminho: string): DiscoBlocos   // .tmp + rename com fs.promises; isolar = .corrompido-<ms>
export function criarGravador(o: { disco: DiscoBlocos; esperaMs?: number; agora?: () => number;
  agendar?: (f: () => void, ms: number) => unknown; aoGravar?: (ms: number, bytes: number) => void }):
  { marcar(texto: () => string): void; despejar(): Promise<void> }
```

- No máximo uma gravação a cada 300 ms; uma por vez; se marcou durante a gravação, grava de novo no fim com o
  texto mais novo. `despejar()` grava o que está pendente na hora (usado no `before-quit`).
- `aoGravar` recebe ms e bytes; o serviço manda para `log()` (`blocos: gravou 152 KB em 4 ms`).
- **Testes com relógio falso:** 10 marcas em 100 ms = 1 gravação; marca durante gravação lenta = 2 gravações, a
  segunda com o texto novo; `despejar` sem pendência não grava; erro no disco não perde a próxima marca.
- **Teste com disco real** (pasta temporária do sistema): doc de 1000 blocos gerado com semente, mediana de 5
  gravações < 30 ms (meta da seção 4). Imprime o número com `expect` e mensagem; não use `console`.

## T37.3 · Serviço, canal e preload

**Nasce `src/main/blocos/servico.ts`:** dono do documento em memória.

```ts
export function criarServicoBlocos(o: { disco: DiscoBlocos; avisar(ops: Op[]): void; gravador?: ... }):
  { carregar(): Promise<{ aviso: string | null }>; listar(): { doc: DocumentoBlocos; soLeitura: boolean };
    aplicar(ops: Op[]): { inversas: Op[]; recusadas: Recusa[] }; despejar(): Promise<void> }
```

- `carregar`: arquivo ausente = vazio sem aviso; JSON estragado = `isolar()` + vazio + aviso "o arquivo de blocos
  estava estragado e foi guardado à parte". Só leitura: `aplicar` recusa tudo com aviso.
- `aplicar`: valida, chama `aplicarOps`, checa o teto de 8 MB pelo `JSON.stringify` (recusa a chamada inteira
  acima), avisa a tela só com as ops aceitas (`blocos:mudou`) e marca o gravador.
- Teste do serviço com disco em memória (não precisa de arquivo de teste separado se couber no `arquivo.test.ts`;
  se não couber, `servico.test.ts`).

**Nasce `src/main/handlers/blocos.ts`:** `registrarHandlersBlocos(caminho)` com `handle(IPC.blocosListar, z.object({}),
...)` e `handle(IPC.blocosAplicar, z.object({ ops: SchemaOps }), ...)`; avisa por `enviarParaJanelas(IPC.blocosMudou,
{ ops })`. Devolve `{ despejar }` para o `index.ts`.

**Nasce `src/shared/ipcBlocos.ts`** (o `ipc.ts` está com 338 linhas): `ApiBlocos { listar(); aplicar(ops); aoMudar(cb) }`.
No `ipc.ts` só entram as 3 linhas dos canais (`blocosListar: 'blocos:listar'`, `blocosAplicar: 'blocos:aplicar'`,
`blocosMudou: 'blocos:mudou' // evento main -> tela`) e `blocos: ApiBlocos` na API. Se passar de 350, mova outro
grupo de tipos para um arquivo irmão, como o `ipcCompartilhado.ts`.

**Muda `src/main/index.ts`:** registra em `registrarCanais` com `join(app.getPath('userData'), 'blocos.json')`, chama
`carregar()` antes de a janela pedir `listar` (o handler espera a carga), e `despejar()` no `before-quit` (com
`event.preventDefault()` só se houver pendência, e `app.quit()` depois; sem laço).

**Muda `src/preload/index.ts`:** `blocos: { listar, aplicar, aoMudar }` no padrão de `notas`.

## T37.4 · Blocos na lousa

**Nasce `src/renderer/src/lousa/blocos/`:**

- `nosDeBlocos.ts` (+ test): `montarNosDeBlocos(doc): BlocoNo[]` com `type: 'bloco'`, `zIndex` abaixo dos quadros
  (blocos de -1000 a -1; quadros ficam no padrão), `dragHandle` nenhum (o bloco inteiro arrasta), `data: { bloco }`.
  `mesclarOps(doc, ops)` usa o mesmo `aplicarOps` (ignora recusas: o main já aceitou). Testes: ordem por `z`,
  `data` estável quando o bloco não mudou (mesmo objeto), mover não troca o `data`.
- `useBlocos.ts`: carrega com `listar`, ouve `aoMudar`, guarda o doc em estado, monta os nós num `useMemo` **separado**
  dos quadros. `criarNoCentro(tipo)` usa `screenToFlowPosition` do centro da área (como `useNotas`). Arraste: ao soltar
  (`dragging` passa a `false` no `onNodesChange`) manda **uma** op `mover` só com os ids que mudaram. Redimensionar:
  idem, no fim do `NodeResizer`. Texto: `atualizar` com `revBase` depois de 500 ms parado ou ao sair do campo
  (o `useTextoSalvo` da nota serve de modelo). Recusa `rev-velha`: troca pelo texto atual e avisa.
- `BlocoNode.tsx` com `memo`: sticky (fundo amarelo fixo nesta fatia, texto simples num `textarea` só ao editar com
  duplo clique), forma (retângulo com borda, texto centrado), texto (markdown por `renderizarMarkdown`, igual à
  nota, e `textarea` ao editar). `NodeResizer` só com o bloco selecionado. Contêiner do campo com `nodrag nowheel`.
  Se passar de ~150 linhas, um componente por tipo numa tabela `tipo → componente` (sem `switch`).
- Estilo em `src/renderer/src/estilos/blocos.css` usando as variáveis do tema; sticky com a cor `--giz-amarelo` se
  existir, senão um amarelo suave do tema "Ardósia e giz" (D36).

**Muda:**
- `Lousa.tsx`: `nodeTypes` ganha `bloco: BlocoNode` (fora do componente); os nós de bloco entram junto com os de quadro
  e nota no `setNos`, sem refazer os de quadro quando só um bloco muda; `Delete` continua desligado (é F2).
- `notas.ts`: `NoLousa = QuadroNo | NotaNo | BlocoNo`.
- `useSalvarLayout.ts`: `layoutDosNos` filtra `type === 'quadro' || type === 'nota'` (nota ainda vive no `estado.json`
  até a F2). Bloco nunca vai ao `salvarLayout`.
- `useVistasSalvas.ts`: vista guarda e restaura só quadros e notas (blocos ficam onde estão).
- Ctrl+K: `foco.ts` ganha `pedirNovoBloco(tipo)` / `aoPedirNovoBloco` (padrão do `pedirNovaNota`); `paleta/itens.ts`
  ganha "Novo sticky", "Nova forma", "Novo texto" (`tipo: 'novoBloco'`, chave `acao:bloco:<tipo>`); `App.tsx` chama
  `pedirNovoBloco`.

## T37.5 · Prova `blocos-300` (medição)

**Nasce `provas/cenarios/blocos-300.js`** (`// estado: casa`, rodar com a opção `brilho`; a opção `mil` troca 300
por 1000). **Muda `provas/estados.mjs`:** a opção `seis` no `casa` acrescenta um `t6`, para dar 6 terminais; 2 deles
com o brilho e o `t2` com a saída contínua do `desempenho.js`.

1. Apaga os blocos que existirem (`listar` + `remover`) e cria 300 (200 sticky, 60 forma, 40 texto com markdown) com
   semente fixa, em lotes de 200 ops pelo `window.lousa.blocos.aplicar`, espalhados numa grade em volta dos terminais.
2. Mede, com `requestAnimationFrame` registrando o intervalo entre quadros:
   - **arraste de 1 bloco:** `prova.eventos` com `mouseDown` num sticky, 30 `mouseMove` de 8 px, `mouseUp`;
     intervalo p95 durante o arraste;
   - **arraste de 20 blocos:** seleciona 20 com Ctrl+clique (`modifiers`), arrasta um deles; maior intervalo;
   - **pan e zoom programáticos:** `setViewport` em 60 passos com `duration` (ou rodinha por `prova.eventos`);
     intervalo p95;
   - **eco da tecla** no `t1` com o `t2` jorrando (a mesma conta do `desempenho.js`, 40 letras);
   - **ida e volta do `aplicar`** de um `mover` de 1 bloco (p95);
   - `performance.memory.usedJSHeapSize` em MB, se existir.
3. Confere que o nó arrastado foi salvo: depois do `mouseUp`, `listar` mostra a caixa nova.
4. `r.ok` = todos os números dentro das metas abaixo. A prova imprime todos, passe ou não.

| Medida | Meta (300 blocos, 6 terminais, 2 com brilho) |
|---|---|
| Arraste de 1 bloco, intervalo p95 | < 17 ms |
| Arraste de 20 blocos, maior intervalo | < 50 ms |
| Pan/zoom, intervalo p95 | < 33 ms |
| Eco da tecla, p95 | < 50 ms |
| Ida e volta do `aplicar` (mover 1), p95 | < 20 ms |
| Gravação do `blocos.json` (teste de disco do T37.2 e linha do `log`) | < 30 ms |

Com 1000 blocos a prova roda igual e **não** falha por meta (serve para achar o joelho): só imprime.

## Pronto quando

- `npm run check` verde; `npm run smoke` verde.
- `node provas/rodar.mjs blocos-300 brilho seis` passa; com `mil` imprime os números.
- `node provas/rodar.mjs notas` e `vistas` continuam passando (nota e vista não podem quebrar).
- Ctrl+K cria sticky, forma e texto no centro; arrastar, redimensionar e editar ficam salvos ao fechar e reabrir.
- `blocos.json` apagado abre vazio sem erro; `estado.json` antigo abre igual (nenhum campo novo nele).
- Números no diário e na **D77 · Orçamento de desempenho** em `DECISOES.md`. Reprovou: o diário diz quais e o plano
  B (recorte da vista ampliada em 50%, função pura com teste) entra antes da F2.
