# Fatia 38 · F2 · Edição estilo Miro (formas, cores, seleção, desfazer, V, fontes) + fim da nota

Origem: `docs/plano/lousa-planejamento.md` (F2), `docs/discovery/espaco-planejamento/03-arquitetura.md` (2.3, 2.5, 2.6,
F2), `04-experiencia.md` (2.1 a 2.8, 3.1) e `05-decisoes-do-sidney.md` (3.1 tecla V, 3.3 fontes). A F1 (fatia 37)
deixou pronto: tipos com 10 cores e 7 formas, `aplicarOps` com inversas, `blocos.json` no main, `useBlocos` na tela.

Fora desta fatia: conectores e frames de verdade (F3), barra vertical de ferramentas e o grupo de IA da barra
(F4/F5), templates (F5), agente (F6). A barra da seleção desta fatia tem só o lado "contexto" (cor, forma, fonte,
tamanho, duplicar, apagar, frente/trás).

Regras do CLAUDE.md valem inteiras: teto de 350 linhas (`Lousa.tsx` está em 217 e `useBlocos.ts` em 214: **nada
novo entra neles além de uma linha de ligação**; o que crescer vai para hook próprio), `console` só no `log.ts`,
regra em função pura com teste ao lado, IPC na ordem `shared/ipc → handle()+zod → preload`, a tela manda ids e
valores da lista e nunca caminho, conta, comando ou `font-family`.

**Foco na lousa** (vale para V, Delete, Ctrl+Z/Y/C/V/D): a tecla só é da lousa quando o elemento com foco **não** é
`textarea`, `input`, `select`, `[contenteditable]` nem fica dentro de `.xterm`, e nenhuma janela (`[role=dialog]`,
paleta do Ctrl+K) está aberta. Fora disso a tecla segue seu caminho normal (o terminal recebe o "v", o campo recebe
o Ctrl+Z dele).

---

## T38.1 · Modelo: fonte, padrões e o caminho de cada forma (puro)

**Muda `src/shared/blocos.ts`:**

```ts
/** Papel da fonte, nao o nome: trocar a fonte escolhida nao exige migrar dados. */
export type Fonte = 'arial' | 'leitura' | 'serifa' | 'titulo' | 'mono' | 'manuscrita' | 'condensada' | 'arredondada'
export const FONTES: readonly Fonte[]
export const CORES: readonly Cor[]      // a ordem da fileira da barra
export const FORMAS: readonly TipoForma[]
```
- `BlocoSticky`, `BlocoForma` e `BlocoTexto` ganham `fonte?: Fonte` (ausente = padrão do tipo: sticky `manuscrita`,
  forma `leitura`, texto `leitura`). Opcional para o `blocos.json` da F1 continuar válido sem migração.
- `CamposConteudo` ganha `fonte?: Fonte`; `CAMPOS_DO_TIPO` inclui `fonte` em sticky, forma e texto.
- `src/main/blocos/esquema.ts`: `const Fonte = z.enum([...])` usado nos três tipos (`.optional()`) e em `Campos`.

**Nasce `src/renderer/src/lousa/blocos/formas.ts` (+ `formas.test.ts`):**

```ts
/** Caminho SVG da forma numa caixa de largura l e altura a (viewBox 0 0 l a), com folga e para o traço. */
export function caminhoForma(forma: TipoForma, l: number, a: number, e?: number): string
/** Retângulo útil para o texto dentro da forma (losango e elipse têm menos área). */
export function areaTexto(forma: TipoForma, l: number, a: number): { x: number; y: number; largura: number; altura: number }
```
Testes: cada uma das 7 formas devolve caminho fechado (`Z`), sem `NaN`, dentro de `0..l` e `0..a`; `areaTexto` do
losango é menor que a do retângulo; caixa 8×8 não quebra.

**Pronto quando:** `npm run check` verde; `ops.test.ts` tem caso de `atualizar` com `fonte` (e inversa devolvendo a
fonte antiga, inclusive `undefined` quando era o padrão: a inversa precisa conseguir "voltar ao padrão"; se
`aplicarOps` ignora `undefined`, a inversa usa o valor padrão do tipo, explícito).

## T38.2 · As 7 formas, as 10 cores e a fonte na tela

**Nasce `src/renderer/src/lousa/blocos/BlocoForma.tsx`:** desenha a forma com `<svg>` (`caminhoForma`) no tamanho do
nó, preenchida com a cor e contornada com a `borda`; o texto vai num `div` posicionado em `areaTexto`, centrado.
`BlocoNode.tsx` passa a usar `BlocoForma` para `tipo: 'forma'` (sai o `div` com `forma-*` de CSS).

**Muda `src/renderer/src/estilos/blocos.css`:** as 10 cores como variáveis (`--bloco-amarelo` …), claras com texto
escuro `#141b24` (tabela da 04-experiencia 2.3; as que faltam lá, laranja, vermelho, rosa, roxo, verde, cinza e
branco, seguem a mesma regra: fundo claro, contraste AA com o texto escuro e ≥ 3:1 contra a lousa `#0f1720`; anote o
contraste no comentário do CSS). Classes `fonte-<papel>` com a pilha de cada papel (até a T38.8 todas caem em
fontes do sistema: `leitura` = Segoe UI, `serifa` = Georgia, `titulo` = Bahnschrift, `mono` = Cascadia Mono/Consolas,
`manuscrita` = Segoe Print, `condensada` = Bahnschrift Condensed, `arredondada` = Segoe UI; `arial` = Arial).

**Muda `BlocoNode.tsx`:** `NodeResizer` com o mínimo do tipo (sticky 80×80, forma 80×48, texto 120×40, frame
240×160). Classe `fonte-*` no conteúdo de sticky, forma e texto.

**Pronto quando:** check verde; prova `blocos-300 base` ainda `ok: true` (a forma em SVG não pode piorar o arraste:
compare `arraste20.p95_ms` com o da D77 e anote no diário).

## T38.3 · Desfazer e refazer

**Nasce `src/renderer/src/lousa/blocos/pilha.ts` (+ `pilha.test.ts`):** pura, imutável.

```ts
export interface Passo { fazer: Op[]; desfazer: Op[]; chave?: string } // chave: junta edições seguidas do mesmo texto
export interface Pilha { feitos: Passo[]; desfeitos: Passo[] }
export const PILHA_VAZIA: Pilha
export const MAX_PASSOS = 100
/** Guarda o que acabou de ser aceito (desfazer = inversas da resposta). Limpa os desfeitos. Mesma `chave` do topo
 * em até 2 s (`agora`) junta: fica o `desfazer` do primeiro e o `fazer` do último. */
export function registrar(p: Pilha, passo: Passo, agora: number): Pilha
export function paraDesfazer(p: Pilha): { pilha: Pilha; passo: Passo } | null  // tira do topo dos feitos
export function paraRefazer(p: Pilha): { pilha: Pilha; passo: Passo } | null
/** Depois que o main respondeu ao desfazer: as inversas dessa resposta viram o `fazer` do refazer. */
export function aposDesfazer(p: Pilha, passo: Passo, inversas: Op[]): Pilha
export function aposRefazer(p: Pilha, passo: Passo, inversas: Op[]): Pilha
```
Testes: 101 passos guardam 100; desfazer→refazer→desfazer volta ao mesmo doc (use `aplicarOps` de verdade num doc
de 3 blocos); edição de texto em 3 salvamentos seguidos vira 1 passo; passo com rev velho (outro mexeu no bloco
depois) é recusado pelo `aplicarOps` e o resto do passo vale.

**Muda `useBlocos.ts` (só o necessário):** `enviar(ops, { registrar?: boolean; chave?: string })` devolve a
`RespostaAplicar`; quando `registrar` (padrão: sim), o passo `{ fazer: ops, desfazer: resposta.inversas }` entra na
pilha (só se houve inversas). O texto salvo usa `chave: 'texto:' + id`.

**Nasce `src/renderer/src/lousa/blocos/useDesfazer.ts`:** guarda a pilha num `useRef`, expõe `desfazer()` e
`refazer()`; manda o passo por `enviar(..., { registrar: false })`; se veio recusa, avisa "Parte não pôde ser
desfeita: o bloco mudou depois". Ctrl+Z, Ctrl+Y e Ctrl+Shift+Z pelo `teclasLousa.ts` (T38.6 traz o arquivo; nesta
tarefa crie-o já com a função de foco).

**Nasce `src/renderer/src/lousa/teclasLousa.ts` (+ `teclasLousa.test.ts`):**

```ts
export interface AlvoTecla { tag: string; editavel: boolean; dentroDeXterm: boolean; janelaAberta: boolean }
/** A tecla é da lousa? Puro: quem chama monta o AlvoTecla a partir do document.activeElement. */
export function teclaDaLousa(alvo: AlvoTecla): boolean
export function alvoDoFoco(doc: Document): AlvoTecla
export type AcaoTecla = 'desfazer' | 'refazer' | 'apagar' | 'copiar' | 'colar' | 'duplicar' | 'alternarModo' | null
/** Tecla + modificadores → ação (Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z, Delete, Backspace, Ctrl+C, Ctrl+V, Ctrl+D, V). */
export function acaoDaTecla(e: { key: string; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean }): AcaoTecla
```
Um único `keydown` na janela (`useTeclasLousa.ts`, nasce aqui) chama `acaoDaTecla` e `teclaDaLousa`, e só então
`preventDefault` + ação. Testes: textarea, input, xterm e janela aberta → não é da lousa; `body` e nó da lousa → é;
"v" com Ctrl é `null`; Backspace também apaga.

**Pronto quando:** check verde; na prova (T38.9) criar → mudar cor → Ctrl+Z volta a cor → Ctrl+Y refaz.

## T38.4 · Apagar, copiar, colar, duplicar, frente e trás

**Nasce `src/renderer/src/lousa/blocos/colar.ts` (+ `colar.test.ts`):**

```ts
/** Cópias dos blocos com ids novos, deslocadas (+24, +24) por vez, em cima de tudo (z a partir de zAcima),
 * rev 0, origem usuario. Conectores entre blocos copiados viram conectores entre as cópias (os outros não). */
export function copiarBlocos(blocos: Bloco[], conectores: Conector[], vez: number, zAcima: number, novoId?: () => string):
  { blocos: Bloco[]; conectores: Conector[] }
/** Ops de "trazer para frente" / "mandar para trás": z acima do maior / abaixo do menor, mantendo a ordem relativa. */
export function opsOrdem(doc: DocumentoBlocos, ids: string[], para: 'frente' | 'tras'): Op | null
```
Testes: ids novos e diferentes dos originais; colar duas vezes desloca 24 e depois 48; conector com uma ponta fora
da seleção não é copiado; `opsOrdem` com 3 blocos preserva a ordem entre eles.

**Nasce `src/renderer/src/lousa/blocos/useSelecaoBlocos.ts`:** lê os nós selecionados de tipo `bloco` e oferece
`apagar()`, `copiar()`, `colar()`, `duplicar()`, `frente()`, `tras()`, `mudar(campos)` (cor, forma, fonte, tamanho
para todos os selecionados que têm o campo; uma chamada `aplicar` = um passo de desfazer). A área de cópia é a
memória da sessão (não a área de transferência do Windows; colar texto de fora fica para depois). Depois de colar ou
duplicar, a seleção passa para as cópias.
- **Delete com terminal na seleção:** apaga só os blocos e avisa "Terminais não são fechados pelo Delete". Delete com
  só terminais na seleção não faz nada. `deleteKeyCode: null` continua no React Flow.
- Apagar avisa "3 blocos apagados · Ctrl+Z desfaz" (o aviso que já existe, por 6 s), sem `confirm()`.

**Pronto quando:** check verde; prova: Delete com foco num terminal não apaga nada; Ctrl+D duplica 2 blocos.

## T38.5 · Barra da seleção

**Passo 1 · desenho (Opus, skill ux-ui-designer):** antes do código, o desenho da barra em `04-experiencia.md` 3.1
(lado "contexto") vira um esboço ASCII com medidas e estados no topo de `BarraSelecao.tsx` (comentário curto) ou no
diário; vidro igual à barra de cima (`--vidro`, `--vidro-filtro`), 36 px de altura, ícones de 18 px, 12 px acima da
seleção, tamanho fixo de tela.

**Nasce `src/renderer/src/lousa/blocos/BarraSelecao.tsx`:** usa o `NodeToolbar` do React Flow 12
(`nodeId={ids}`, `position={Position.Top}`, `offset={12}`) para ficar sobre a caixa da seleção sem escalar com o
zoom. Some enquanto arrasta (`isVisible` falso se algum selecionado tem `dragging`). Itens, da esquerda:
- **Cor:** bolinha da cor atual (mista = bolinha listrada) → fileira das 10 (`CORES`), teclas 1–9 e 0 com a fileira
  aberta. Em forma, um segundo controle troca a **borda** (mesmas cores).
- **Forma** (só se todos são forma): ícone da atual → as 7.
- **Fonte** (sticky, forma, texto): nome do papel escrito na própria fonte → lista das 8.
- **Tamanho** (texto): P, M, G, Título.
- **Duplicar**, **Frente**, **Trás**, **Apagar**.
Cada clique chama `useSelecaoBlocos.mudar(...)` etc. Botões com `title` e `aria-label` em português; `role=toolbar`.
Com 2+ terminais e nenhum bloco na seleção, a `BarraEnvio` de hoje segue sozinha (04, risco 8).

**Pronto quando:** check verde; prova: selecionar 2 blocos, trocar a cor pela barra, os dois mudam e um Ctrl+Z volta
os dois.

### Desenho da barra (Opus, ux-ui, 05/12) · siga este, não invente outro

Só a metade "contexto" do 04 §3.1 entra na F2; a metade da IA (Pesquisar, Criar, Mandar para) é da F4 e não deixa
lugar vazio agora.

```
          sticky ×2 (cores iguais)                          forma ×1                       mistos (sticky + texto)
┌───────────────────────────────────────┐  ┌──────────────────────────────────────────┐  ┌──────────────────────────┐
│ ● ▾ │ Aa Manuscrita ▾ ║ ⧉  ⤒  ⤓  🗑 │  │ ● ▾ ◌ ▾ │ ◇ ▾ │ Aa Leitura ▾ ║ ⧉ ⤒ ⤓ 🗑 │  │ ◐ ▾ │ Aa — ▾ ║ ⧉ ⤒ ⤓ 🗑 │
└───────────────────────────────────────┘  └──────────────────────────────────────────┘  └──────────────────────────┘
  cor        fonte            ações           cor borda forma   fonte                       cor mista  fonte mista
```

- **Caixa:** altura 36 px, padding 0 4 px, `border-radius: var(--raio-g)`, borda 1 px `var(--borda-forte)`,
  sombra `0 6px 20px rgb(0 0 0 / 35%)` (tokens: se não houver sombra em tokens.css, crie `--sombra-flutuante` lá).
  Vidro **num ::before** (`var(--vidro)` + `var(--vidro-filtro)`), nunca no próprio elemento (topo.css explica: o
  backdrop-filter vira caixa dos filhos fixed e o menu aberto some).
- **Botão:** 28×28 px, ícone SVG de 18 px traço 1,75 `currentColor`, cor `var(--apagado)`; hover fundo
  `color-mix(in srgb, var(--texto) 8%, transparent)` e cor `var(--texto)`; `:focus-visible` contorno 2 px
  `var(--destaque)`. Separador `│` = linha 1×20 px `var(--borda)`; `║` (antes das ações) = 12 px de vão + a linha.
- **Cor:** bolinha 16 px com borda 1 px `rgb(0 0 0 / 30%)` na cor do bloco (a mesma variável do blocos.css); mista =
  `conic-gradient` das duas primeiras cores. `▾` = seta 10 px. Na forma, o segundo controle é um **anel** 16 px
  (borda 3 px na cor da borda, miolo vazio) com title "Cor da borda".
- **Fonte:** "Aa" + nome do papel (Leitura, Serifa, Título, Mono, Manuscrita, Condensada, Arredondada, Arial), 13 px,
  **escrito na própria fonte** (classe `fonte-<papel>`), largura máx. 120 px com reticências. Mista = "—".
- **Ações:** Duplicar (⧉, "Duplicar (Ctrl+D)"), Frente ("Trazer para a frente"), Trás ("Mandar para trás"),
  Apagar (lixeira, hover cor `var(--perigo)`, "Apagar (Delete)").
- **Menus (popover abaixo do botão, 6 px de vão):** mesmo vidro e borda da barra, raio `var(--raio)`, padding 6 px.
  Cores: grade 5×2 de bolinhas 22 px com 6 px de vão; a atual com anel 2 px `var(--destaque)` e `aria-pressed`;
  número 1…9, 0 em 10 px `var(--apagado-2)` no canto de baixo de cada bolinha (as teclas valem com a fileira aberta).
  Formas: grade 4+3 de ícones 32 px desenhados com o próprio `caminhoForma` (viewBox 24×16). Fontes: lista vertical
  de 8 linhas de 30 px, cada nome na sua fonte, ✓ à direita na atual. Esc ou clique fora fecha; setas andam no menu.
- **Estados:** some enquanto arrasta; com o zoom < 0,35 continua do mesmo tamanho (é de tela); sem bloco na seleção
  não aparece; com bloco e terminal juntos, aparece só para os blocos e a `BarraEnvio` de cima segue.
- **Sem emoji na tela:** os símbolos acima são só do esboço; na tela tudo é SVG próprio (`BarraSelecao.icones.tsx`
  se passar de 350 linhas).

## T38.6 · Tecla V: seta e mãozinha

**Nasce `src/renderer/src/lousa/useModoLousa.ts`:** `modo: 'mover' | 'selecionar'` (padrão `mover`, o de hoje), não
salvo entre sessões. Devolve as props do React Flow:
- `mover`: arrastar no vazio move a vista, Shift+arrastar seleciona (o de hoje).
- `selecionar`: `selectionOnDrag`, `panOnDrag={[1, 2]}` (meio e direito movem); Shift+arrastar também seleciona.
Alternado pela ação `alternarModo` do `useTeclasLousa` (só com foco na lousa) e por um `ControlButton` dentro do
`<Controls>` com o ícone do modo atual (seta ou mão) e `title` "Selecionar (V)" / "Mover a vista (V)". Cursor da
lousa acompanha (`cursor: default` / `grab`).

**Pronto quando:** prova: "v" digitado num terminal aparece no terminal e não muda o modo; "v" num bloco em edição
fica no texto; "v" com foco na lousa troca o ícone e o modo.

## T38.7 · Notas viram blocos de texto; a nota sai

**Nasce `src/shared/blocos/migrar.ts` (+ `migrar.test.ts`):**

```ts
/** Cada nota vira bloco `texto` com o mesmo id, caixa e texto, tamanho 'm', rev 0, origem usuario, z em sequência. */
export function notasParaBlocos(notas: Nota[], zInicial: number): BlocoTexto[]
/** Junta as notas ao documento se ainda não foram (`notasMigradas`); id que já existe não duplica. */
export function migrarNotas(doc: DocumentoBlocos, notas: Nota[]): { doc: DocumentoBlocos; mudou: boolean }
```
Testes: mesma caixa/texto/id; nota com caixa menor que o mínimo do texto (120×40) cresce até o mínimo; segunda
chamada não duplica; `notasMigradas: true` mesmo com zero notas.

**Muda o main:** ao abrir o documento (`servico.ts`, no carregamento) chama `migrarNotas` com `estado.notas` e grava
se `mudou`. **`estado.notas` não é apagado** (instalador antigo ainda vê as notas; limpeza numa versão futura).

**Sai** (e tudo o que só eles usavam): `NotaNode.tsx`, `useNotas.ts`, `notas.ts` (o tipo `NoLousa` vai para
`nos.ts` ou um `tipos.ts` da lousa), `nota.css`, `src/main/notas/`, `src/main/handlers/notas.ts`, canais `notas:*`
em `ipc.ts` e no preload, o "+ Nota" (`BotaoNota`), o "➤ Mandar" e o item "Nova nota" do Ctrl+K (o "Novo texto" da
F1 fica). O main continua **lendo** `estado.notas` (esquema) para a migração; `salvarLayout`, vistas e
`quadros/servico.ts` param de tratar nota como nó (a nota não está mais na tela). Minimapa sem a cor de nota; bloco
ganha cor no minimapa (a cor do bloco, a 60%).

**Furo assumido:** entre a F2 e a F4 não há como mandar o texto de um bloco a um terminal (o "Mandar para ▾" da barra
é F4). Registrar no diário e no `ESTADO.md` como item aberto.

**Muda** a prova `provas/cenarios/notas.js` → `blocos.js` (T38.9) e as provas `atalhos.js`, `fatia8.js` e `vivo.js`
deixam de clicar em `.botao-nova-nota` ou ler `.nota` (rode cada uma depois).

**Pronto quando:** check verde; smoke verde; prova: um `estado.json` de teste com uma nota abre com um bloco de texto
no mesmo lugar e com o mesmo texto, e `estado.notas` ainda está no arquivo.

## T38.8 · Fontes (mostruário, arquivos, licença)

1. **Mostruário:** `docs/discovery/espaco-planejamento/mostruario-fontes.html`, página solta (abre no navegador, sem
   rede: as fontes vêm de `../../../src/renderer/src/assets/fontes/`). Para cada papel, 2 ou 3 candidatas OFL
   escrevendo a mesma frase em português com acentos ("Ação rápida: já é possível planejar ç ã õ é"), num sticky
   amarelo, numa forma azul e num texto em ardósia. Candidatas: leitura Inter / Source Sans 3; serifa Lora / Merriweather;
   título Oswald / Archivo; mono JetBrains Mono / IBM Plex Mono; manuscrita Caveat / Patrick Hand; condensada Barlow
   Condensed / Roboto Condensed; arredondada Nunito / Quicksand.
2. **Arquivos:** `.woff2` só do subconjunto latino, peso 400 (e 600 onde o cartão usa negrito), baixados uma vez do
   pacote `@fontsource/<nome>` do npm pelo jsDelivr (`cdn.jsdelivr.net/npm/@fontsource/<nome>/files/<nome>-latin-400-normal.woff2`)
   e comitados em `src/renderer/src/assets/fontes/`. **Nada vai como dependência do npm e nada carrega da rede em
   tempo de uso.** Junto, `OFL.txt` de cada família (`<nome>-OFL.txt`), copiado do repositório oficial da fonte.
3. **Padrão provisório** até o Sidney escolher: a primeira candidata de cada papel. `src/renderer/src/estilos/fontes.css`
   com os `@font-face` (`font-display: block`) e as classes `fonte-*` passam a apontar para elas.
4. **Esperar a fonte:** `useBlocos` só faz a primeira montagem dos nós depois de `document.fonts.ready` (ou 1 s, o que
   vier antes), para o texto não pular de tamanho ao abrir.
5. **D78 em `docs/DECISOES.md`:** papéis, famílias, licença de cada uma (OFL 1.1, com link), tamanho somado dos
   arquivos, por que não CDN; e "escolha final do Sidney: pendente" até ele responder.

**Pronto quando:** check verde; `npm run build` empacota os `.woff2` (confira em `out/`); prova de fonte (T38.9).

## T38.9 · Provas e fechamento

**Nasce `provas/cenarios/blocos.js`** (substitui `notas.js`; estado de teste com 2 terminais e uma nota antiga no
`estado.json`):
1. a nota antiga aparece como bloco de texto, mesmo lugar e texto;
2. Ctrl+K "Nova forma" cria; a barra troca para losango e para a cor rosa; a fonte vira `serifa` e o
   `getComputedStyle(...).fontFamily` do texto contém a família da serifa e `document.fonts.check('16px <família>')` é true;
3. Ctrl+D duplica; Delete apaga a cópia; Ctrl+Z volta a cópia; Ctrl+Y apaga de novo;
4. foco num terminal: Delete e Ctrl+Z não mexem em bloco nenhum; "v" escreve "v" no terminal e o modo não muda;
5. bloco em edição: "v" fica no texto; foco na lousa: "v" troca o modo (ícone do `ControlButton`);
6. selecionar 2 blocos, cor pela barra, os dois mudam; um Ctrl+Z volta os dois;
7. reabrir a janela: o que ficou está igual (cor, forma, fonte, lugar).
Fotos em 2, 3 e 6 para o Sidney ver.

**Fechamento:** `npm run check` e `npm run smoke` verdes; `blocos-300 base` e `blocos-300 brilho seis` com `ok: true`;
provas `vistas`, `atalhos`, `fatia8`, `minimapa` passando; `docs/CODEBASE_MAP.md` atualizado (skill `cartografo`);
linha no diário; `ESTADO.md` com a próxima (F3) e o item aberto "escolha das fontes" e "mandar bloco ao terminal só
na F4".

**Aceite do Sidney:** a escolha das 7 fontes no mostruário (o resto não espera por ela).
