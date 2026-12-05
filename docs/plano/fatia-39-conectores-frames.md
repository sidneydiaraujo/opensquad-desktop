# Fatia 39 · F3 · Conectores e frames

Origem: `docs/plano/lousa-planejamento.md` (F3), `docs/discovery/espaco-planejamento/03-arquitetura.md` (tipos,
F3) e `04-experiencia.md` (2.5 Conectar, 2.6 Frame). A F1 e a F2 (fatias 37 e 38) deixaram prontos: `Conector` e
`Ponta` em `src/shared/blocos.ts`, as ops `ligar`/`desligar` com inversas, `remover` que leva junto os conectores do
bloco, `copiarBlocos` que copia conectores entre blocos copiados, o `BlocoFrame` (só tipo e moldura) e o desfazer.

**O que a F3 entrega:** puxar uma linha de qualquer lado de um bloco até outro bloco ou até qualquer quadro (Claude,
Codex, PowerShell); mudar rótulo, cor, estilo, traço e seta da linha; frame com título que, ao ser arrastado, leva os
blocos que estão inteiros dentro dele.

**Fora desta fatia:** frame que acende quando um bloco passa por cima; título do frame em tamanho fixo de tela;
minimapa mostrando só frames; seta solta (conector sempre tem duas pontas); quadro dentro do frame se mover junto
(V1: **não** move, decisão do 03-arquitetura; mover terminal sem querer é pior). Barra vertical de ferramentas (F4/F5).

**Regras do CLAUDE.md valem inteiras.** Teto de 350 linhas: `useLigacoes.ts` está em 210, `Lousa.tsx` em 195,
`useBlocos.ts` em 170, `BarraSelecao.tsx` em 328 (**não cresce**), `QuadroNode.tsx` em 267. O que crescer vai para
arquivo novo. Regra em função pura com teste ao lado. `console` só no `log.ts`. A tela manda ids e valores da lista.

**Três linhas, três desenhos, nunca a mesma linha (04-experiencia 2.5):**

| Entre | O que é | Desenho |
|---|---|---|
| agente ↔ agente, pela bolinha do time | `Ligacao` (time, D39), como hoje | `LinhaTime` |
| bloco ↔ bloco | `Conector` | estilo, cor, traço e seta do conector |
| bloco ↔ quadro (qualquer quadro) | `Conector` com uma ponta `quadro` | tracejada, `--brilho`, rótulo padrão "contexto" |

Quadro ↔ quadro **nunca** vira conector: quem puxa a linha de conector de um quadro e solta em outro quadro recebe o
aviso "Entre terminais a linha é a do time: puxe pela bolinha da direita do agente." e nada é criado.

**Decisão de desempenho (vale para T39.3):** a aresta é "flutuante" sem hook por aresta. Cada bloco e cada quadro
ganham um `Handle` invisível no **centro** (`id="centro"`, `type="target"`, `isConnectable={false}`); toda aresta de
conector vai de `centro` a `centro`, e o React Flow já entrega `sourceX/Y` e `targetX/Y` (os centros). A largura e a
altura das duas pontas vão no `data` da aresta; o `ConectorEdge` corta a linha na borda com `pontas.ts`. Nada de
`useInternalNode`/`useStore` por aresta (250 arestas × cada quadro do arraste).

---

## T39.1 · Modelo: ajustar conector, ponta-quadro conferida e limpeza (puro + main)

**Muda `src/shared/blocos/ops.ts` (+ `ops.test.ts`):**

```ts
export type CamposConector = Partial<Pick<Conector, 'cor' | 'estilo' | 'traco' | 'setas'>> & { rotulo?: string }
// nova op na uniao Op:
| { op: 'ajustarConector'; id: string; campos: CamposConector }
/** quadros: ids dos quadros que existem. Sem ele (tela), ponta-quadro vale sempre (o main ja decidiu). */
export function aplicarOps(doc: DocumentoBlocos, ops: Op[], contexto?: { quadros?: ReadonlySet<string> }): Resultado
```
- `ajustarConector`: conector inexistente → recusa `nao-existe`; inversa = `ajustarConector` com os valores antigos
  dos campos mexidos. `rotulo: ''` **apaga** o rótulo (o campo some do conector); a inversa de um rótulo que não
  existia é `rotulo: ''`. Rótulo acima de `LIMITES_BLOCOS.letras.rotulo` → recusa `limite`.
- `pontaExiste`: com `contexto.quadros`, ponta `quadro` só vale se o id estiver lá. Vale para `ligar` (inclusive a
  inversa que o desfazer manda depois de o quadro fechar: tem que voltar recusada, não criar conector solto).
- `ligar` recusa (`nao-existe`) conector com `de.tipo === 'quadro' && para.tipo === 'quadro'` e conector de um ponto
  a ele mesmo (`de.id === para.id`).

**Nasce `src/shared/blocos/limpeza.ts` (+ `limpeza.test.ts`):**
```ts
/** Ids dos conectores com ponta num quadro que nao existe mais. */
export function conectoresSemQuadro(doc: DocumentoBlocos, quadros: ReadonlySet<string>): string[]
```

**Muda `src/main/blocos/esquema.ts` (+ teste):** `SchemaOps` ganha `ajustarConector` com zod (`cor` do enum de
cores, `estilo`, `traco`, `setas` dos enums, `rotulo` string até 200; `campos` não vazio, `.strict()`).

**Muda `src/main/blocos/servico.ts` (+ `servico.test.ts`):** `DepsServicoBlocos` ganha `quadros?(): string[]`
(como `notas`); `aplicar` passa `{ quadros: new Set(deps.quadros()) }` ao `aplicarOps` quando houver. Nova função
`limparQuadros(): void` no `ServicoBlocos`: aplica `desligar` com `conectoresSemQuadro` (se houver) e avisa a tela
como qualquer op. `carregar()` chama `limparQuadros()` no fim. `CRESCE` inclui `ajustarConector`.

**Muda `src/main/handlers/blocos.ts` e `src/main/index.ts`:** o registro recebe `quadros: () => ids do estado`
(mesmo jeito do `notas`) e devolve `limparQuadros`. Onde o quadro é fechado/apagado no main (procure em
`src/main/quadros/servico.ts` o caminho que tira o quadro do estado), chame `limparQuadros()` depois de salvar.
Não importe o serviço de blocos dentro de `quadros/`: passe um gancho (`aoTirarQuadro?: () => void`) por injeção,
como os outros serviços recebem deps.

**Pronto quando:** `npm run check` verde; testes de `ajustarConector` (cada campo, rótulo apagado e devolvido,
inversa volta o conector idêntico, recusa de conector inexistente e de rótulo longo), de `ligar` quadro↔quadro e
autoligação recusados, de ponta-quadro sumida recusada com `contexto`, de `conectoresSemQuadro`, e do serviço
limpando ao carregar.

## T39.2 · Geometria das pontas (puro)

**Nasce `src/renderer/src/lousa/blocos/pontas.ts` (+ `pontas.test.ts`):**
```ts
import type { Position } from '@xyflow/react'
export interface Retangulo { cx: number; cy: number; largura: number; altura: number } // centro e tamanho
/** Lado do retangulo `de` virado para o centro de `para` (pelo angulo, ponderado pela proporcao da caixa). */
export function ladoMaisPerto(de: Retangulo, para: Retangulo): Lado
/** Meio do lado dado, a `folga` px para fora da borda (folga padrao 2: a ponta da seta nao some sob o bloco). */
export function pontoNoLado(r: Retangulo, lado: Lado, folga?: number): { x: number; y: number }
/** As duas pontas da aresta flutuante: ponto e Position de cada lado (Position e o que os path helpers pedem). */
export function pontasFlutuantes(de: Retangulo, para: Retangulo): { sx: number; sy: number; sPos: Position; tx: number; ty: number; tPos: Position }
```
Testes: `para` à direita → `direita`/`esquerda`; acima → `cima`/`baixo`; diagonal exata decide sempre igual (sem
pisca-pisca entre dois lados: empate vai para o lado horizontal); caixa larga e baixa (quadro 900×500) com o outro
quase em cima escolhe `cima`, não `direita`; retângulos sobrepostos não dão `NaN`; caixa de largura 0 não quebra.

**Pronto quando:** `npm run check` verde.

## T39.3 · Conectores na tela (só desenho)

**Nasce `src/renderer/src/lousa/blocos/arestasConectores.ts` (+ teste):**
```ts
export interface DadosConector extends Record<string, unknown> {
  conector: Conector
  de: { largura: number; altura: number }
  para: { largura: number; altura: number }
  contexto: boolean // uma ponta e quadro: desenho de "contexto"
}
export type ArestaConector = Edge<DadosConector, 'conector'>
/** Uma aresta por conector cujas duas pontas estao em `tamanhos`; reusa a anterior quando nada mudou. */
export function montarArestasConectores(
  doc: DocumentoBlocos,
  tamanhos: ReadonlyMap<string, { largura: number; altura: number }>,
  anteriores?: ReadonlyMap<string, ArestaConector>,
): ArestaConector[]
/** Tamanho de cada no (blocos e quadros) a partir dos nos do React Flow (measured > width/height > style). */
export function tamanhosDosNos(nos: NoLousa[]): Map<string, { largura: number; altura: number }>
```
- `source`/`target` = ids das pontas, `sourceHandle`/`targetHandle` = `'centro'`, `id` = id do conector,
  `type: 'conector'`, `zIndex` abaixo dos quadros, `markerEnd`/`markerStart` conforme `setas` (objeto
  `{ type: MarkerType.ArrowClosed, color }` com a cor resolvida; `contexto` usa a cor do `--brilho`).
- Conector com ponta que não está em `tamanhos` não vira aresta (quadro ainda não montado não quebra a tela).
- Teste: reuso do objeto quando conector e tamanhos são os mesmos (identidade); cada `setas` dá os markers certos.

**Nasce `src/renderer/src/lousa/blocos/ConectorEdge.tsx`:** `memo`; monta os dois `Retangulo` com o centro vindo de
`sourceX/Y`/`targetX/Y` e o tamanho do `data`; `pontasFlutuantes`; caminho por estilo: `reto` → `getStraightPath`,
`curvo` → `getBezierPath`, `cotovelo` → `getSmoothStepPath`. `BaseEdge` com `interactionWidth={12}`, traço
`tracejado` com `strokeDasharray`. Rótulo (ou "contexto") numa pílula no meio via `EdgeLabelRenderer`, classe
`nodrag nopan`. Selecionada: traço mais grosso e `--destaque`.

**Nasce `src/renderer/src/lousa/blocos/useConectores.ts`:** recebe `{ doc, nos }`; `tamanhos` num `useMemo` sobre
uma chave de texto dos tamanhos (não sobre `nos`: o arraste muda posição, não tamanho, e as arestas não podem ser
remontadas a cada quadro do arraste); devolve `arestas`. `useBlocos` chama e devolve `conectores` (uma linha).

**Handles do centro:** `BlocoNode.tsx` e `QuadroNode.tsx` ganham `<Handle type="target" id="centro"
position={Position.Top} isConnectable={false} className="ponta-centro" />` com CSS `left:50%; top:50%;
opacity:0; pointer-events:none; width:1px; height:1px`. `QuadroNode` cresce no máximo 3 linhas.

**Muda `Lousa.tsx`:** `edgeTypes` fixo fora do componente com `time` e `conector` (tire o `edgeTypes` de dentro do
`useLigacoes` e exporte `LinhaTime` de lá ou importe direto); `edges={[...time.flow.edges, ...blocos.conectores]}`
num `useMemo`. Nada além de ligação.

**Pronto quando:** `npm run check` verde; com conectores criados por `window.lousa.blocos.aplicar` (bloco→bloco e
bloco→quadro), a lousa desenha as duas linhas presas à borda certa e elas acompanham o arraste. Foto em
`provas/saida/` anexada no diário (a prova completa é a T39.7; aqui basta rodar o cenário dela incompleto ou um
script de um uso).

## T39.4 · O gesto: puxar do bloco ou do quadro (despacho time × conector)

**Nasce `src/renderer/src/lousa/despachoLinha.ts` (+ teste), puro:**
```ts
export type DonoDaLinha = 'time' | 'conector'
/** Quem cuida da linha que comecou neste no e neste handle: so a bolinha de saida do time e 'time'. */
export function donoDaLinha(tipoNo: string | undefined, handleId: string | null | undefined): DonoDaLinha
export type FimConector =
  | { faz: 'nada' }
  | { faz: 'avisar'; texto: string }   // quadro -> quadro
  | { faz: 'ligar'; para: Ponta }
  | { faz: 'sticky'; ponto: Posicao }   // soltou no vazio: sticky novo ligado, ja em edicao
/** O que fazer quando a linha de conector e solta. `sobre`: no debaixo do ponteiro (id e tipo) ou null. */
export function fimDoConector(de: Ponta, sobre: { id: string; tipo: 'bloco' | 'quadro' } | null, ponto: Posicao, arrasto: number): FimConector
```
Regras e testes: arraste menor que 10 px é `nada`; solta no próprio ponto de partida é `nada`; quadro→quadro é
`avisar`; bloco→bloco, bloco→quadro e quadro→bloco são `ligar`; vazio é `sticky`. **Teste obrigatório
(04-experiencia):** do agente pela bolinha de saída o dono é `time` (no vazio vira colega, como hoje); do bloco no
vazio vira sticky.

**Bolinhas do bloco:** nasce `src/renderer/src/lousa/blocos/BolinhasBloco.tsx` com 4 `Handle type="source"`
(`id` = `cima|baixo|esquerda|direita`, prefixo `conector-`), 10 px, `--destaque`, visíveis só com o mouse sobre o
bloco ou com ele selecionado (CSS), escondidas no frame enquanto o título estiver em edição. `BlocoNode` desenha.

**Handle "bloco" do quadro:** um `Handle type="source" id="conector"` discreto no meio da borda de baixo de **todo**
quadro (agente ou não), visível com o mouse sobre o quadro, `title="Puxe até um bloco: ele vira contexto deste
terminal"`. Não pode cair em cima da bolinha do time (essa fica na direita) nem do campo de digitação.

**Nasce `src/renderer/src/lousa/blocos/useGestoConector.ts`:** `onConnectStart` guarda o ponto e a ponta de origem;
`onConnectEnd` acha o nó sob o ponteiro (`elementFromPoint(...).closest('.react-flow__node')`, tipo pelo
`react-flow__node-bloco`/`-quadro`) e segue `fimDoConector`. `ligar` → `enviar([{ op: 'ligar', conector }])` com
padrão: `estilo: 'curvo'`, `traco: 'cheio'`, `setas: 'fim'`, `cor: 'cinza'`, `origem: usuario`; se uma ponta for
quadro, `traco: 'tracejado'`. `sticky` → **um só** `enviar` com `criar` (sticky 200×200 centrado no ponto, cor do
bloco de origem se for sticky, senão amarelo) e `ligar` (um Ctrl+Z desfaz os dois). Conector repetido (mesmas pontas
na mesma direção) não é criado: aviso "Essas duas já estão ligadas.".

**Despacho em `Lousa.tsx` via `src/renderer/src/lousa/fluxoLinhas.ts` (novo):** junta `time.flow` e o gesto do
conector num só conjunto de props do `<ReactFlow>`: `onConnectStart`/`onConnectEnd` chamam o do dono
(`donoDaLinha(fromNode.type, fromHandle.id)`); `onConnect` só existe para o time (para o conector devolve sem fazer
nada: quem decide é o `onConnectEnd`); `isValidConnection` devolve `false` quando o dono é `conector` (o React Flow
não gruda em handle nenhum; a ponta é decidida por geometria) e delega ao time no resto; `onEdgeClick` vai ao time
só para arestas `type: 'time'`. `useLigacoes.ts` **não** muda de regra: no máximo perde o `edgeTypes` (T39.3).

**Pronto quando:** `npm run check` verde; prova `juntar-time` verde (rode e anote no diário); à mão no `npm run dev`
ou na prova da T39.7: bloco→bloco, bloco→terminal PowerShell, terminal→bloco, bloco→vazio (sticky ligado em edição),
terminal→terminal pelo handle novo (aviso, nada criado), agente→agente pela bolinha (time, como antes).

## T39.5 · Selecionar e mudar a linha

**Nasce `src/renderer/src/lousa/blocos/MenuConector.tsx`:** abre no clique da linha (ou do rótulo), no ponto do
clique, como o `MenuLinha` do time (mesmo CSS de menu flutuante; se o `MenuLinha` tiver CSS reaproveitável, reuse a
classe). Itens: estilo (curva, reta, cotovelo), seta (nenhuma, fim, início, as duas), traço (cheio, tracejado),
cor (as 10, bolinhas como a fileira da barra), "Escrever rótulo" (abre um `input` no menu; Enter guarda, Esc
cancela, vazio apaga) e "Apagar linha". Cada item manda **uma** op `ajustarConector` (ou `desligar`) pelo `enviar`
do desfazer. Sai da linha com Esc ou clique fora.

**Duplo clique no rótulo (ou na linha):** abre o mesmo menu já no campo do rótulo.

**Delete e Ctrl+Z:** aresta de conector selecionada (o React Flow marca `selected` com clique) + Delete com foco na
lousa → `desligar`. Use a regra de foco já existente (`useTeclasLousa`); `planoApagar` passa a receber também as
arestas selecionadas e devolve `{ ids, conectores, aviso }` (teste: "1 linha apagada", "2 blocos e 1 linha
apagados"). Aresta de time selecionada **não** é apagada pelo Delete (sem mudança de comportamento do time).

**Pronto quando:** `npm run check` verde; trocar estilo, seta, cor, traço e rótulo grava no documento e um Ctrl+Z
volta cada troca; Delete apaga a linha e Ctrl+Z a devolve.

## T39.6 · Frames

**Nasce `src/renderer/src/lousa/blocos/frames.ts` (+ `frames.test.ts`), puro:**
```ts
/** Ids dos blocos inteiros dentro do frame (caixa contida, inclusive frames menores e o que esta dentro deles). */
export function dentroDoFrame(frame: Bloco, blocos: Bloco[]): string[]
/** Mudancas de posicao extras: quando um frame anda, os de dentro andam o mesmo delta (os ja selecionados nao). */
export function comFilhosDoFrame(
  mudancas: NodeChange<NoLousa>[],
  nos: NoLousa[],
  filhos: ReadonlyMap<string, string[]>, // frameId -> ids dentro (guardado no comeco do arraste)
): NodeChange<NoLousa>[]
/** zIndex dos frames: sempre atras dos outros blocos; frame maior atras do menor (aninhados). */
export function ordemDosFrames(blocos: Bloco[]): Map<string, number>
```
Testes: bloco 1 px para fora não está dentro; quadro nunca está (a função só vê blocos); frame dentro de frame leva
o que está dentro dele; `comFilhosDoFrame` gera `position` com o mesmo `dragging` do frame (o `dragging: false` final
faz o `moverDoQueMudou` mandar frame e filhos numa op só); filho já selecionado não ganha mudança extra (o React Flow
já o move); dois frames arrastados juntos com um bloco dentro dos dois não o movem duas vezes.

**Muda `nosDeBlocos.ts` (+ teste):** frames usam `ordemDosFrames` (faixa abaixo de `Z_BASE` dos outros blocos, ex.
-3000 a -2001), os outros seguem como estão.

**Nasce `src/renderer/src/lousa/blocos/FrameNode.tsx`:** substitui a função `Frame` de `BlocoNode.tsx` na tabela
`CONTEUDO`. Moldura com fundo `--painel` a 70%, borda da cor do frame, raio 20 px, título **fora da caixa, em cima à
esquerda**, 15 px Bahnschrift. Duplo clique no título edita (`useTextoSalvo` → `salvarTexto`, campo `titulo`, até 120).
**Miolo vazio não pega clique** (04-experiencia 2.6): CSS no nó do frame com `pointer-events: none`, e
`pointer-events: auto` no título, numa faixa de 8 px da borda e nos controles do `NodeResizer`. Assim o laço e o
clique dentro do frame chegam à lousa e aos blocos de dentro. Marque o nó com `className` vindo do `montarNosDeBlocos`
(`bloco-no-frame`) para o CSS achar sem `:has()`.

**Arrastar leva os de dentro:** `useBlocos` expõe `expandirMudancas(m)`; `Lousa.tsx` faz
`const aoMudarTudo = (m) => { const m2 = blocos.expandirMudancas(m); aoMudar(m2); blocos.aoMudarNos(m2) }`.
O começo do arraste de um frame (primeira `position` com `dragging: true`) guarda `dentroDoFrame` daquele frame
num `useRef`; o fim (`dragging: false`) limpa. Se `useBlocos` passar de ~200 linhas, isso vai para
`useArrastarFrame.ts`.

**Criar:** Ctrl+K "Novo frame" (mesmo caminho do "Novo sticky": `TipoBlocoNovo` ganha `'frame'`, `NOVO.frame` =
800×500, título "Frame" já em edição, cor `cinza`, `z` abaixo de todos). Frame novo **não** adota o que já estava
debaixo dele de forma especial: a pertença é só geometria na hora do arraste.

**Barra da seleção:** frame selecionado mostra só cor e apagar (confira `propsDaBarra`; se já for assim, nada muda).
Apagar frame **não** apaga os de dentro.

**Pronto quando:** `npm run check` verde; à mão ou na prova: arrastar o frame pelo título leva os 5 blocos de dentro
e não leva o quadro que está dentro dele; um Ctrl+Z volta o frame e os 5 de uma vez; laço dentro do frame seleciona
só os de dentro; clique no miolo vazio não seleciona o frame.

## T39.7 · Provas, medição e fechamento

**Nasce `provas/cenarios/conectores.js`** (estado `casa`, com um quadro PowerShell `t1`), passos:
1. dois stickies e um frame por `aplicar`; puxa da bolinha da direita do bloco A até o bloco B por eventos de mouse
   (`prova.eventos`); o documento tem 1 conector bloco→bloco;
2. puxa do bloco B até o corpo do terminal t1; conector bloco→quadro com `traco: 'tracejado'`; a aresta tem a classe
   de contexto;
3. puxa do bloco A para o vazio: sticky novo ligado; Ctrl+Z tira os dois;
4. puxa do handle "conector" do t1 até um segundo terminal: aviso de terminal, nenhum conector;
5. clica na linha A→B, troca estilo para reta e seta para as duas pelo menu; documento confere; Ctrl+Z volta a seta;
6. 5 blocos dentro do frame e o t1 movido para dentro dele; arrasta o frame pelo título 200 px: os 5 andaram 200 e o
   t1 não; um Ctrl+Z volta os 6;
7. fecha o t1: o conector bloco→quadro some do documento;
8. espera a gravação e confere o `blocos.json` em `saida/<rodada>/dados/` (a prova não reabre a janela; anote como
   na `blocos`).
Fotos: `1-linhas`, `5-menu`, `6-frame`. Linha no `provas/README.md` e o nome na lista de cenários do `CLAUDE.md`.

**Medição:** `blocos-300.js` ganha a opção `conectores` (250 conectores com semente fixa entre os 300 blocos, 20 deles
bloco→quadro) e a opção `frame` (um frame com 20 blocos dentro, mede o arraste dele como o arraste de 20). Rode
`node provas/rodar.mjs blocos-300 conectores frame` e compare com as metas da F1 (D77): arraste p95 < 17 ms, pan/zoom
p95 < 33 ms, eco p95 < 50 ms. Se uma meta cair, **pare** e registre no `ESTADO.md` (Bloqueios) com os números.

**Regressões obrigatórias:** `juntar-time`, `blocos nota`, `vistas`, `atalhos`, `minimapa`, `npm run smoke`.

**Fechamento:** `docs/CODEBASE_MAP.md` (arquivos novos), `docs/ESTADO.md` (F3 feita, próxima F4), diário, item de
aceite no `docs/aceite/roteiro.md` (linhas e frames).

**Pronto quando:** tudo acima verde e os números da medição no diário.

---

## Ordem e dono

T39.1 → T39.2 → T39.3 → T39.4 → T39.5 → T39.6 → T39.7, um commit por tarefa, Sonnet implementa, o Opus confere cada
entrega (diff, `npm run check` rodado por ele e, nas T39.4, T39.6 e T39.7, a prova).
