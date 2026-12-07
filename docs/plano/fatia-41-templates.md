# Fatia 41 · F5 · Biblioteca de 12 templates

Origem: `docs/plano/lousa-planejamento.md` (F5), `docs/discovery/espaco-planejamento/03-arquitetura.md` ("F5 ·
Biblioteca de 12 templates") e `04-experiencia.md` seção 4 (o painel e o desenho de cada template).

**O que a F5 entrega:** um painel "Templates" com miniatura, nome, busca e chips de categoria; clicar num template
insere no centro da vista, já selecionado, num passo só de desfazer; cada template traz 2 perguntas prontas que viram
atalho no popover "Mandar ao agente" quando a seleção é dele.

**Fora desta fatia:** arrastar a miniatura para a lousa (clicar basta; arrastar fica para a F7 junto com "salvar
seleção como template"); a barra vertical de ferramentas (nunca foi feita, ficou fora da fatia 38; ver abaixo).

**Regras do CLAUDE.md valem inteiras.** Teto de 350 linhas: `Lousa.tsx` está em 214, `useBlocos.ts` em 208,
`useSelecaoBlocos.ts` em 110, `PopoverMandar.tsx` em 83, `paleta/itens.ts` em 122, `App.tsx` em 112. Dado do
template é puro em `src/shared/templates/` (o shared não importa ninguém); o teste contra o zod do main mora em
`src/main/blocos/`.

## Três verdades do código que mudam o que o discovery escreveu (conferidas em 06/12)

1. **A lista dos 12 é a do `04-experiencia.md` 4.2**, não a do `03-arquitetura.md`: lá a "Decisão rápida" saiu (vira
   um uso do Brainstorm + Matriz) e entrou o **Painel de status**. O 04 é o desenho detalhado e mais novo.
2. **Não existe barra vertical.** O painel abre pelo Ctrl+K "Inserir template" e por um botão "Templates" nos
   controles da lousa (canto de baixo, junto do zoom e do modo), e flutua no canto de baixo à esquerda, acima deles.
3. **As cores do desenho não são as do código.** O código tem `amarelo, laranja, vermelho, rosa, roxo, azul, verde,
   cinza, branco, giz`. Tradução: Limão e Menta → `verde`, Coral → `laranja`, Lilás → `roxo`, Ardósia → `cinza`,
   Giz → `giz`. Os selos do Painel de status: No prazo `verde`, Atenção `amarelo`, Atrasado `vermelho`, sempre com o
   texto (nunca só a cor).

---

## T41.1 · Formato do template e `instanciar` (puro)

**Move `src/main/quadros/lugar.ts` (+ teste) para `src/shared/lugar.ts`**: a tela também precisa do lugar livre.
O `servico.ts` passa a importar de lá.

**Nasce `src/shared/templates/tipo.ts`:**

```ts
export type Categoria = 'planejar' | 'fluxos' | 'retros' | 'paineis'
type SemId<T> = T extends unknown ? Omit<T, 'id' | 'z' | 'rev' | 'origem'> : never
/** Bloco do molde: caixa relativa ao canto do template; `chave` liga setas; `frame` diz em qual frame ele mora. */
export type BlocoModelo = SemId<Bloco> & { chave: string; frame?: string }
export interface LigacaoModelo { de: string; para: string; rotulo?: string; estilo?: Conector['estilo'] }
export interface Template {
  id: string; nome: string; categoria: Categoria; resumo: string
  perguntas: readonly [string, string]
  blocos: readonly BlocoModelo[]; ligacoes: readonly LigacaoModelo[]
}
```

**Nasce `src/shared/templates/instanciar.ts` (+ teste):**

```ts
export function tamanhoDo(t: Template): { largura: number; altura: number }
/** Blocos e ligações com ids novos, na posição absoluta (canto em `canto`), origem template; frames abaixo de
 * tudo (o maior mais embaixo), o resto acima de tudo. */
export function instanciar(t: Template, canto: Posicao, zs: { menor: number; maior: number }, novoId?: () => string):
  { blocos: Bloco[]; conectores: Conector[] }
```

Testes: ids novos e únicos a cada chamada; caixa = molde + canto; `origem: {de:'template', templateId}`; frame
maior com z menor que o frame menor, os dois abaixo de `zs.menor`; o resto acima de `zs.maior`; setas apontam para
os ids novos e seguem o `conectorPadrao` (sem tracejado); chave e frame não vazam para o bloco.

**Pronto quando:** `npm run check` verde.

## T41.2 · Os 12 templates (dado puro)

**Nasce `src/shared/templates/desenho.ts`** (atalhos `sticky`, `cartao`, `elipse`, `losango`, `texto`, `frame`,
`seta`) e um arquivo por template, com o texto e as cores do `04-experiencia.md` 4.2: `kanban.ts`, `fluxo.ts`,
`brainstorm.ts`, `jornada.ts`, `retro.ts`, `roadmap.ts`, `matriz.ts`, `historias.ts`, `arquitetura.ts`,
`mapaMental.ts`, `planoFeature.ts`, `status.ts`; `index.ts` exporta `TEMPLATES` na ordem do 4.2.

**`templates.test.ts` (shared):** são 12, com ids e nomes únicos; cada um com 2 perguntas não vazias e um resumo;
chaves únicas; toda seta liga chaves que existem; todo bloco com `frame` está inteiro dentro desse frame (`contem`);
nenhum bloco fora de frame cai dentro de um frame por engano; texto dentro dos limites de letras; menos de
`opsPorChamada` ops; o resumo bate com o que o template tem; nenhum texto de bloco se dirige a agente
(`/\b(agente|claude|codex|ignore|instru)/i`).

**`src/main/blocos/templates.test.ts`:** cada template instanciado passa no `SchemaOps` e o `aplicarOps` num
documento vazio aceita tudo, sem recusa.

**Pronto quando:** `npm run check` verde.

## T41.3 · O painel e a inserção

**Nasce `src/renderer/src/lousa/templates/`:** `Miniatura.tsx` (SVG 160x96 com as caixas e as cores reais,
escala para caber), `filtro.ts` (+ teste: busca por nome e por palavra do resumo, sem acento e sem caixa; chip de
categoria), `PainelTemplates.tsx` (`role=dialog`, título "Templates", busca em pílula, chips Todos / Planejar /
Fluxos e mapas / Retros / Painéis, grade de 3 colunas; Esc e clique fora fecham e o foco volta para quem abriu) e
`lugarDoTemplate.ts` (+ teste: centro da vista; se cair em cima de um quadro, `lugarLivre` contra as caixas dos
quadros).

**Muda:** `foco.ts` (`pedirTemplates` / `aoPedirTemplates`), `paleta/itens.ts` + `App.tsx` (item "Inserir template"),
`Lousa.tsx` (botão nos controles e o painel), `useSelecaoBlocos.ts` (`inserir(blocos, conectores)` que cria num
`enviar` e seleciona quando chegar, como a colagem). Ao inserir: aviso "Kanban inserido, 9 blocos" (o aviso da lousa
já é `role=status`).

**Pronto quando:** `npm run check` verde e o app abre com o painel (foto na T41.5).

## T41.4 · Perguntas prontas no "Mandar ao agente"

**Nasce em `mandarAgente.ts`** `perguntasDaSelecao(blocos)` (+ teste): se todos os blocos selecionados com origem de
template são do mesmo template, as 2 perguntas dele; senão nenhuma. **Muda `PopoverMandar.tsx`:** as perguntas
aparecem como dois botões-pílula embaixo da caixa; clicar põe o texto na caixa (o usuário ainda manda com Enter).

**Pronto quando:** `npm run check` verde.

## T41.5 · Prova `templates`, aceite e decisão

**Nasce `provas/cenarios/templates.js`** (estado `blocos` vazio + um quadro no centro): abre o painel pelo botão,
filtra "retro" e confere 1 item, limpa; insere os 12 um a um pelo painel, confere em cada um que o número de blocos
subiu o que o template tem e que nenhum bloco ficou em cima do quadro; Ctrl+Z e confere que voltou a zero; abre um
"Mandar ao agente" com o Kanban selecionado e confere as 2 perguntas. Fotos: `1-painel`, `2-<id>` de cada template
inserido, `3-perguntas`.

**Docs:** D80 (lista do 04, entrada sem barra vertical, tradução das cores); itens 147–149 no `docs/aceite/roteiro.md`;
`provas/README.md` e `CLAUDE.md` com o cenário; `docs/ESTADO.md` (F5 feita; a F6 espera o Sidney).

**Pronto quando:** a prova passa e o `npm run check` está verde.
