# Viabilidade técnica do front novo (vale para as propostas A "Órbita" e B "Ateliê")

Estudo de 06/12/2026, só leitura: nada em `src/` nem no `package.json` mudou e nada foi instalado. As versões
foram conferidas agora no registro npm (`npm view <pacote> version`). Os tamanhos **gzip são estimativas**
(nada foi instalado para medir). A fatia que trouxer a lib mede o tamanho real com `npm run build`, comparando
com o bundle de hoje, que eu medi: `out/renderer/assets/index-*.js` = **2,08 MB** minificado, CSS = 98 KB.

Resumo em três linhas:
1. **O 3D da lousa sai em CSS, sem WebGL.** Cada canvas WebGL disputa os 16 contextos com os terminais, e
   animação contínua faz a janela inteira ser recomposta 60 vezes por segundo, com 12 terminais dentro.
2. **Tema é contrato de variáveis, com a paleta escrita em TypeScript e testada.** O contraste vira teste. A
   paleta atual já reprova num ponto: o cinza `brightBlack` dá 3,16:1.
3. **Poucas libs: ícones sim (lucide-react). O resto é a plataforma** (`<dialog>`, `popover`, `@starting-style`,
   CSS 3D), que o Chromium do Electron 41 já tem. three/R3F ficam fora.

---

## 0. Fatos do código que mudam a conversa (achados agora)

| Fato | Onde | Consequência |
|---|---|---|
| Até **14** contextos WebGL do xterm, e o Chromium derruba o mais velho no 17º | `componentes/desenhista.ts` (`LIMITE_WEBGL = 14`) | Qualquer canvas WebGL do tema ocupa uma vaga de terminal. Com fundo WebGL ligado, o limite tem que cair para 13 |
| A CSP do build tem `worker-src 'none'` | `electron.vite.config.ts` | **OffscreenCanvas em worker é bloqueado** por regra de segurança (R2.8). Para usar, seria preciso abrir a CSP, o que é decisão de segurança e não de estética |
| O `app.asar` leva cópia crua de `react-dom` (8,1 MB), `@xterm` (8,8 MB), `markdown-it`, `@xyflow`… (~21 MB), que **já estão dentro** do bundle | `release/win-unpacked/resources/app.asar` (lido o cabeçalho) | Toda lib da tela posta em `dependencies` engorda o instalador pelo tamanho **desempacotado**: `lucide-react` são 37 MB, `three` 21 MB. Lib da tela tem que ir em `devDependencies` (o Vite já a embute) |
| O `brightBlack` da paleta `lousa` (#5d6b7d sobre #131c27) dá **3,16:1**, e `--apagado-2` sobre a lousa dá 3,32:1 | `componentes/tema.ts`, `estilos/tokens.css` | O critério ≥4,5:1 já reprova no tema de hoje. É no `brightBlack` que o Claude escreve dicas e texto apagado |
| O xterm 6 tem `minimumContrastRatio`, e o app não usa | `node_modules/@xterm/xterm/typings/xterm.d.ts:207` | Rede de segurança de graça: o xterm clareia ou escurece na hora a cor que um programa escolher mal |
| `quadro.css` está em **350/350** linhas | `estilos/quadro.css` | "Novos formatos de quadro" exigem dividir esse arquivo **antes** de mexer |
| `colorMode: 'dark'` fixo e o seletor `.react-flow.dark` | `lousa/Lousa.tsx:42`, `tokens.css` | O tema folha precisa trocar o `colorMode` |
| A janela nasce com `backgroundColor: '#111318'` fixo, no main | `src/main/window.ts:48` | No tema folha a janela abre preta e depois fica branca (um piscar). O main precisa saber o tema |
| 583 usos de `var(--…)` nos CSS e só 14 cores soltas fora dos tokens (10 delas são as cores dos blocos) | `estilos/*.css` | A base para temas está boa: trocar valores dá conta de quase tudo |
| O Ctrl+K já existe, com busca própria (`shared/pontuar.ts`) | `paleta/` | `cmdk` resolveria um problema que o app já resolveu |
| Já existe um gerador de ícone sem dependência (PNG e ICO montados com o zlib do Node) | `scripts/gerar-icone.mjs` | O ícone novo não precisa de lib |
| O `@xyflow/react` 13.0.3 já saiu (o app usa a 12.12.0) e o `@react-three/fiber` 9.8.2 exige React `>=19 <19.4` | npm | Não misturar a migração do React Flow com o front. O R3F trava o React numa faixa |

---

## 1. Bibliotecas candidatas

Legenda: **Usar** · **Talvez** (só se a fatia provar que precisa) · **Não usar**.

| Lib | Versão (npm, 06/12) | gzip estimado na tela | O que resolve | Custo e risco | Recomendação |
|---|---|---|---|---|---|
| `motion` (ex-framer-motion; depende de `framer-motion` 15.0.1) | **15.0.1** | `m` + `LazyMotion` + `domAnimation` ≈ 18–20 KB. O componente `motion` completo ≈ 34 KB | Animação de layout com mola (a ilha dinâmica que cresce, o dock que abre, `layoutId` entre estados), saída animada (`AnimatePresence`) | **Nunca animar o nó do React Flow**: ele já controla o `transform` do quadro, e os dois brigam (tremida, arrasto quebrado). Estilos inline exigem `style-src 'unsafe-inline'`, que já está liberado | **Talvez.** CSS faz 80% (`transition`, `@starting-style` para a entrada, `interpolate-size` para altura automática). Entra só na fatia da ilha ou do dock, se a mola em CSS ficar dura, e só com `LazyMotion` |
| `lucide-react` | **1.88.0** (37 MB desempacotado, ~0,3–0,5 KB por ícone usado) | ~40 ícones ≈ 6–8 KB | Família de ícones de traço único, grade 24, `stroke="currentColor"`, espessura ajustável (`strokeWidth`). É o pedido do BRIEF ao pé da letra. Licença ISC | Barril grande: no `npm run dev` o Vite pré-empacota (`optimizeDeps`), sem custo no build. **Tem que ir em `devDependencies`**, senão são 37 MB no instalador | **Usar.** Um único arquivo `icones.ts` importa da lib e reexporta com nome em português. O resto do app só conhece esse arquivo, e trocar de família depois é editar um lugar só |
| `@phosphor-icons/react` | 2.1.10 | ~1–2 KB por ícone (cada ícone carrega os 6 pesos se importado da raiz) | Seis pesos (fino até duotone), visual mais "simpático" | Desenhada em grade 256, e o peso "regular" não fecha 100% com a grade 24 do BRIEF. Mistura pesos com facilidade, e isso é o "candy" que o BRIEF quer evitar | **Não usar** (é a reserva se o Sidney quiser o duotone) |
| `@tabler/icons-react` | 3.55.0 | ~0,4 KB por ícone | 5.900 ícones, traço 2, grade 24, MIT | Igual ao Lucide em formato. Desenho um pouco mais "técnico" e menos coeso entre ícones de autores diferentes | **Não usar** (é a segunda opção, se faltar um ícone no Lucide: dá para copiar só aquele SVG, com crédito) |
| `three` | 0.187.0 | ~150–180 KB | Cena 3D de verdade | Pesado e quase não encolhe com tree-shaking. Ocupa um contexto WebGL. Não informa nada num app de terminais | **Não usar** na lousa. Admissível no futuro **só** na tela de boas-vindas (sem terminal aberto), com import dinâmico |
| `@react-three/fiber` | 9.8.2 | ~40–50 KB + `three` | three em JSX | Exige React **`<19.4`**: trava a atualização do React. Traz `zustand`, `its-fine` e um `scheduler` 0.28 próprio | **Não usar** |
| `@react-three/drei` | 10.7.9 | varia por helper (puxa `three-stdlib`) | Atalhos de cena (estrelas, câmera, texto 3D) | Mesmo custo do R3F, e mais | **Não usar** |
| `ogl` | 1.0.11 (423 KB desempacotado) | ~9–12 KB | WebGL mínimo: um shader de fundo (estrelas, ruído, nebulosa) num canvas só | Ocupa **um** contexto WebGL (o limite dos terminais cai para 13). API pequena e estável, sem dependências | **Talvez**, só na fatia opcional "fundo vivo" (seção 2), e só se a versão em CSS for reprovada no olho |
| `radix-ui` (pacote único) / `@radix-ui/react-dropdown-menu` / `-dialog` / `-tabs` | 1.8.3 / 2.2.3 / 1.3.3 / 1.2.3 | dropdown ≈ 15–20 KB (traz floating-ui); dialog ≈ 8–10 KB; tabs ≈ 4 KB | Menus acessíveis: foco preso, setas, busca por letra, `aria-*` corretos | Mais uma família de dependências para um app que hoje tem 10. O Chromium 14x já tem `<dialog>` (foco preso e Esc), `popover` e `anchor-name`/`position-anchor` (menu ancorado sem JS) | **Não usar agora.** O menu de configurações é um `<dialog>` nativo. Se um menu suspenso com setas e busca por letra ficar ruim no teste de teclado, entra **só** `@radix-ui/react-dropdown-menu` |
| `cmdk` | 1.1.1 (depende de `@radix-ui/react-dialog`) | ~5 KB + dialog | Paleta de comandos | O Ctrl+K já existe, testado (`paleta/itens.test.ts`) | **Não usar** |
| `sonner` | 2.0.8 (sem dependências) | ~9–10 KB | Toasts empilhados com `aria-live`, expandir ao passar o mouse, ação no toast ("Ir ao quadro") | Injeta CSS inline (permitido pela CSP). Com 12 agentes vira ruído: precisa de regra de quando avisar | **Talvez. Prefiro escrever o nosso** (~120 linhas e uma regra pura testada), porque o toast tem que nascer da fila `prontos` (`topo/prontos.ts`), que é a fonte da verdade. Se o empilhamento animado custar mais que uma fatia, usar sonner |
| `@xyflow/react` (já existe) | instalado **12.12.0**; atual 13.0.3 | — | A lousa | A 13 é versão maior. Migrar junto com o tema mistura dois riscos | **Manter a 12.** A migração para a 13 vira tarefa própria, depois do front |
| `@xterm/xterm` + `@xterm/addon-webgl` (já existem) | 6.0.0 / 0.19.0 (são as atuais) | — | Terminal | Nenhum novo. Ligar `minimumContrastRatio: 4.5` | **Manter**, e ligar o contraste mínimo |

**Regra de pacote (vale para todas):** lib usada só pela tela vai em `devDependencies` com versão fixa (sem
`^`), como o resto do `package.json`. A limpeza das que já estão em `dependencies` (react, react-dom, xterm,
xyflow, markdown-it) tira ~21 MB do instalador, mas é decisão à parte (ver seção 7): pede `npm run dist` e
`npm run smoke` para provar que o main não precisava de nenhuma delas. `zod` e `node-pty` ficam onde estão
(o main usa).

---

## 2. Orçamento de GPU

### Quanto custa hoje (estimativa com conta, não medição)

Um terminal com WebGL gasta duas coisas na placa:
- **área de desenho**: largura × altura × escala² × 4 bytes, vezes 2 (o quadro da frente e o de trás). Um
  quadro de 900×560 em tela 125% dá 1125×700 px ≈ 0,79 Mpx ≈ 3,2 MB × 2 = **6,3 MB**;
- **atlas de letras** (a textura com as letras já desenhadas): de 1 a 4 MB por contexto. O xterm compartilha o
  atlas na memória comum, mas cada contexto sobe a própria cópia para a placa.

Isso dá **~10 MB por terminal** e **~140 MB com 14**. Numa placa integrada (o caso comum de notebook) a
memória
de vídeo é a RAM do PC, então isso cabe. **O gargalo não é memória: é composição.** Se qualquer coisa anima,
o Chromium recompõe a janela inteira a cada quadro, com todas as camadas de terminal dentro.

### Fundo WebGL em tela cheia (o que a proposta "Órbita" tentaria)

- 1920×1080 a 125% = 2400×1350 ≈ 3,2 Mpx → 26 MB em resolução cheia; **6,5 MB a meia resolução**.
- O shader de estrelas a meia resolução custa menos de 1 ms numa placa integrada. Barato.
- O caro: animação contínua = **60 recomposições por segundo da janela com 12 terminais**, para sempre. Isso
  esquenta, liga a ventoinha e gasta bateria, num app que fica aberto o dia todo. E ainda ocupa a 15ª vaga
  de WebGL.

### A regra do 3D (proposta, com números)

**Nível 0, padrão: CSS, zero contexto WebGL.**
- Galáxia = 2 ou 3 camadas de estrelas em imagem pré-gerada (PNG ou SVG em mosaico, ~30–80 KB no total,
  dentro do bundle, porque `img-src 'self' data:` permite). Atrás de `.react-flow__renderer`, com
  `pointer-events: none`.
- Paralaxe: o `onMove` do React Flow muda o `background-position` de cada camada pelo deslocamento × 0,1 /
  0,2 / 0,35. Custo: pintar uma camada só **durante** o arrasto. Parado, custa zero.
- "Brilho" das estrelas: no máximo 1 animação CSS de `opacity` numa camada pequena, com `will-change: opacity`.
  Ou nenhuma.
- Ilha dinâmica, dock, cartões: `transform`, `perspective`, sombra em duas camadas. **Nenhum quadro com
  terminal inclina ou gira em 3D**: canvas WebGL debaixo de `rotateX/Y` é reamostrado e a letra borra,
  desfazendo o trabalho de `componentes/nitidez.ts`. Profundidade no quadro só por sombra, elevação e escala
  2D. Inclinação 3D (≤ 6°) fica nos cartões sem terminal: notas, blocos, a capa do agente dormindo, os itens
  do dock.

**Nível 1, opcional, "fundo vivo" (só se o Sidney pedir depois de ver o nível 0): um canvas `ogl` único.**
Ele só anima quando **todas** estas condições valem; senão congela no último quadro (para o
`requestAnimationFrame`):

| Condição | Valor |
|---|---|
| Janela com foco e visível | `document.visibilityState === 'visible'` e `hasFocus()` |
| Ninguém arrastando, dando zoom ou redimensionando | do `onMoveStart` do React Flow até 300 ms depois do `onMoveEnd` |
| Terminais **visíveis na tela** | **≤ 4** (com 5 ou mais, a recomposição pesa mais que o enfeite) |
| Taxa | **30 fps** no máximo, meia resolução (`dpr × 0,5`) |
| Movimento reduzido | `prefers-reduced-motion` **ou** a opção do app "Movimento: reduzido" → quadro fixo |
| Vagas de WebGL | com o fundo ligado, `LIMITE_WEBGL = 13`. Se um terminal precisar da vaga, o fundo **solta o contexto** (`WEBGL_lose_context`) e volta para a imagem do nível 0. **O terminal sempre ganha** |
| Placa sem aceleração | `app.getGPUFeatureStatus().webgl2` diferente de `enabled*`: fundo vivo desligado e escondido na config |

Essa política é uma função pura (`politicaDoFundo(sinais) → 'anima' | 'congela' | 'solta'`), com teste de cada linha
da tabela.

**OffscreenCanvas: não.** Exigiria abrir `worker-src` na CSP, o contexto continua contando no limite, e o
ganho (tirar o desenho da linha principal) não vale aqui: com o fundo congelado na maior parte do tempo, não
há o que tirar.

**Como medir de verdade** (na fatia 10, antes de decidir): ampliar a prova `desempenho` para abrir 12
quadros, contar fps por `requestAnimationFrame` durante um arrasto programado e ler `app.getAppMetrics()`
(memória do processo de GPU), com o fundo desligado, no nível 0 e no nível 1. Para aceitar: **arrasto ≥ 55
fps no nível 0**, e o processo de GPU com **≤ +40 MB** no nível 1.

### Com 12 terminais abertos e com movimento reduzido (o BRIEF pede que se diga)

- **12 terminais**: nível 0, a paralaxe só mexe enquanto você arrasta. O nível 1 congela, porque mais de 4
  estão visíveis, a não ser que você aproxime o zoom num canto com ≤ 4. Sobram 2 vagas de WebGL (1 se o
  fundo vivo estiver ligado).
- **Movimento reduzido**: estrelas paradas, sem paralaxe, sem inclinação, sem mola. Transição de cor de no
  máximo 120 ms (cor não causa enjoo). O brilho de "trabalhando" vira borda fixa, como já faz o
  `quadro.css:48`.

### O que das ideias 3D NÃO vale a pena (crítica)

- **Cena 3D na lousa (three/R3F, órbitas, planetas, câmera em perspectiva):** não informa nada, ocupa vaga de
  terminal e trava o React numa faixa. O usuário passa 95% do tempo lendo texto de terminal. **Cortar.**
- **Quadros inclinados em 3D, ou o quadro "virando" para mostrar o verso:** borra a letra (canvas reamostrado)
  e briga com o `transform` do React Flow. **Cortar.** Um verso de quadro, se existir, é uma troca 2D
  (cruzar a opacidade).
- **Vidro (blur) em cima dos quadros:** `backdrop-filter` sobre canvas WebGL refaz o desfoque a cada quadro
  de saída do terminal. O `tokens.css` já proíbe ("nunca os quadros", T21.2). Manter: blur só na barra e
  nos menus.
- **Orbe de estado em WebGL por quadro:** 12 orbes = 12 vagas. Fazer em CSS (gradiente radial + `scale` em
  `@keyframes`) ou em SVG.
- **O que vale:** profundidade por sombra e elevação, paralaxe da lousa em CSS, o ícone do app com volume
  (é uma imagem, custo zero), inclinação leve em notas e blocos, e a ilha dinâmica que cresce (layout 2D).

---

## 3. Arquitetura de temas

### Hoje
Um `:root` só (`tokens.css`), escuro. Paleta do terminal separada (`tema.ts`: `lousa` | `abyss`), em
`localStorage` (`lousa.aparencia`). React Flow com `colorMode: 'dark'` fixo.

### Proposta: o tema é um contrato de variáveis; os valores ficam em TypeScript

```
src/renderer/src/temas/
  contrato.ts        // NOMES das variáveis de UI (as ~55 de hoje) + tipo Tema
  escuro.ts          // valores: UI + xterm (ITheme) + lousa (pontos, gap, colorMode)
  galaxia.ts
  folha.ts
  contraste.ts       // razão de contraste WCAG (puro) + pares obrigatórios
  contraste.test.ts  // todo tema × toda paleta de terminal passa nos pares
  aplicar.ts         // escreve as variáveis no <html>, põe data-tema, avisa os ouvintes
  preferencias.ts    // ler/validar/guardar (mesmo padrão de tema.ts: campo ruim volta ao padrão)
estilos/tokens.css   // só o que NÃO muda com o tema: raios, sombras-base, fontes, espaços
```

- **Por que TypeScript e não três arquivos CSS?** Porque o contraste vira teste do `vitest` sem precisar ler
  CSS, a paleta do xterm (que é TS, `ITheme`) mora junto da UI do mesmo tema, e o compilador acusa o tema
  que esquecer uma variável (`Record<NomeVariavel, string>`).
- **Seletor:** `<html data-tema="galaxia">`. O CSS dos componentes continua igual (`var(--texto)`). O
  `data-tema` serve só para os poucos estilos que mudam de forma, não de cor: as estrelas (`[data-tema=galaxia]
  .lousa-fundo`) e a textura de papel.
- **Sem piscar ao abrir:** a CSP proíbe script inline, então `aplicar()` roda síncrono no `main.tsx`, antes do
  `createRoot().render`. A cor da janela nativa vem do main (canal novo `app:aparenciaJanela`, seção 4), que
  lembra o último tema para a próxima abertura.
- **Paleta do xterm por tema:** cada tema traz a sua (`escuro` = a `lousa` de hoje corrigida). A escolha do
  usuário vira `paleta: 'do-tema' | 'lousa' | 'abyss' | …`, com padrão `'do-tema'`. **Decisão do Sidney:** na
  folha, o terminal fica claro (paleta `folha`) ou fica escuro, como um bloco de código num caderno? O
  escuro dentro da folha é mais bonito e mais fácil de ler por horas. Recomendo deixar as duas opções e o
  padrão escuro.
- **`minimumContrastRatio: 4.5`** em todos os terminais. Rede de segurança para programa que pinta amarelo
  claro em fundo claro.
- **React Flow:** `colorMode` vem do tema (`folha` → `'light'`). O bloco `.react-flow.dark { --xy-… }` vira
  `.react-flow { --xy-…: var(--…) }`, sem depender da classe. Pontilhado: `escuro` = o de hoje (gap 24); `folha`
  = pontos `#d4d0c4`, gap 24, tamanho 1,2 (papel pontilhado); `galaxia` = pontos quase invisíveis (gap 32),
  e as estrelas fazem o trabalho.
- **Cores que dependem do fundo e precisam de versão por tema:** as 5 cores de time (`--time-1..5`), as 10 dos
  blocos (`blocos.css`, cujas notas de contraste foram calculadas contra #0f1720), o âmbar, o verde e o
  vermelho de estado. Na folha, todas escurecem.

### Paletas de terminal conferidas (razão de contraste calculada agora)

| Tema | Fundo do terminal | Texto | Pior cor ANSI | Observação |
|---|---|---|---|---|
| escuro (hoje) | #131c27 | 12,05 | `brightBlack` #5d6b7d = **3,16** ✗ | Corrigir para **#7d8a9c = 4,90** ✓ |
| galáxia (proposta) | #0b0d1a (liso, sem estrela) | 15,96 | `brightBlack` #7a82a6 = 5,13 ✓ | `black` = 1,17, aceitável: na convenção ANSI é cor de fundo em tema escuro |
| folha (proposta) | #fbfaf6 | 15,13 | `green` #1a7f37 = 4,86 ✓ | Todas as 16 ≥ 4,5. `white` e `brightWhite` foram **escurecidos** (#57606a / #3d444d), porque programa que escreve em "branco" some no papel. Usar a Abyss na folha daria 1,1:1 no amarelo |

Valores completos propostos (para o `folha.ts` e o `galaxia.ts`):
- **folha:** foreground #1f2328, black #24292f, red #b42318, green #1a7f37, yellow #8a5a00, blue #0b5cad, magenta
  #8e3ab8, cyan #0f6e7a, white #57606a, brightBlack #626b75, brightRed #a40e26, brightGreen #116329,
  brightYellow #7a4d00, brightBlue #0a4b8f, brightMagenta #7a2da0, brightCyan #0b5a63, brightWhite #3d444d.
- **galáxia:** foreground #e6e9f5, black #1a1d33, red #ff8f9c, green #8fe3b0, yellow #f5d48a, blue #8fb4ff,
  magenta #d4a5ff, cyan #7fe0e8, white #c9cde0, brightBlack #7a82a6, brightRed #ffb0ba, brightGreen #b2f0c9,
  brightYellow #ffe4a8, brightBlue #b0caff, brightMagenta #e3c2ff, brightCyan #a6eef3, brightWhite #ffffff.

**Pares obrigatórios no teste** (≥ 4,5 para texto, ≥ 3 para borda e ícone): `texto`/`fundo`, `texto`/`painel`,
`texto`/`cartao`, `apagado`/`painel`, `cabecalho-texto`/`quadro`, `texto-no-ambar`/`ambar`,
`principal-texto`/`principal`, `nota-texto`/`nota-fundo`, o `foreground` e as 15 cores ANSI (menos `black` em
tema escuro) contra o `background` do terminal, e o texto do bloco contra cada cor de bloco. `--apagado-2`
(3,32 hoje) **ou sobe, ou fica restrito** a texto desabilitado e números de linha, que a WCAG dispensa. O
teste traz a lista de exceções escrita, e nada passa calado.

---

## 4. Menu próprio de configurações

### Componentes (pasta nova `src/renderer/src/config/`, cada arquivo bem abaixo de 350 linhas)

```
config/
  MenuConfig.tsx      // <dialog> nativo (showModal: foco preso, Esc fecha, ::backdrop com blur)
  NavConfig.tsx       // lista de seções à esquerda, setas ↑↓ (roving tabindex), busca no topo
  secoes.ts           // PURO: lista de seções e campos + busca (reusa shared/pontuar.ts) → secoes.test.ts
  useMenuConfig.ts    // abrir/fechar, seção atual, abrir por #config/<secao> (para as provas e os prints)
  SecaoAparencia.tsx  // tema da lousa (cartões com miniatura), movimento, fundo vivo; reusa as Opcoes de topo/Aparencia
  SecaoContas.tsx     // reusa PainelContas, CartaoConta, GitDaConta, NovaConta, PastaLivre
  SecaoUso.tsx        // reusa topo/UsoConfig
  SecaoContexto.tsx   // reusa topo/ContextoConfig
  SecaoAtalhos.tsx    // só leitura, gerado da tabela de componentes/teclas.ts
  SecaoSobre.tsx      // versão, atualização, abrir registros
```

- **Como abrir:** a engrenagem da barra, `Ctrl+,` (em `teclas.ts`) e um item "Configurações" no Ctrl+K.
- **Onde mora o estado:**
  - **Preferência do PC** (tema, paleta, fonte, movimento, fundo vivo, densidade): na tela, em `localStorage`,
    pelo módulo `temas/preferencias.ts`, que generaliza o padrão do `tema.ts` (`ler` valida e põe padrão,
    `guardar` avisa os ouvintes, e os terminais trocam na hora). Uma chave só, `lousa.preferencias`, que migra
    `lousa.aparencia` na primeira leitura. Na migração, `paleta: 'lousa'` vira `'do-tema'`.
  - **Coisa de conta** (login, git, pasta livre, uso): continua no main, pelos canais que já existem. A tela
    só mostra.
  - Estado do menu (aberto, seção): local no `App.tsx`, como a `Paleta` hoje.

### Canais IPC

**Já existem e o menu reusa:** `app:info`, `app:atualizacao`, `app:instalarAtualizacao`,
`app:atualizacaoMudou`, `app:abrirRegistros`, `perfis:listar`, `perfis:renomear`, `perfis:atualizarConta`,
`perfis:criar`, `perfis:definirGit`, `perfis:definirPastaLivre`, `perfis:uso`, `perfis:usoMudou`,
`repos:escolherPasta`, `repos:adicionar`, `repos:remover`, `compartilhado:*`.

**Novos (só a lista; cada um nasce primeiro em `src/shared/ipc.ts`, depois `handle()` + zod, depois o preload):**

| Canal | Direção | Conteúdo | Por quê |
|---|---|---|---|
| `app:aparenciaJanela` | tela → main | `{ tema: 'escuro' \| 'galaxia' \| 'folha' }` (enum, **nunca** uma cor solta) | O main chama `setBackgroundColor` com a cor do tema, ajusta `nativeTheme.themeSource` (barra de rolagem e diálogos nativos claros na folha) e guarda o tema para a janela da próxima abertura (fim do piscar) |
| `app:gpu` | tela → main (pergunta) | devolve `{ webgl2: boolean }` de `app.getGPUFeatureStatus()` | Decidir se a opção "fundo vivo" aparece. Só necessário na fatia 10 |

Nada mais. Fonte, paleta, tema e movimento não precisam do main.

---

## 5. Ícone do app

**O que precisa sair:**
- `build/icon.ico` com **16, 20, 24, 32, 40, 48, 64, 96 e 256** px (o de hoje tem 16, 24, 32, 48, 64 e 256). O
  Windows usa 20 e 40 na barra de tarefas em escala de 125%; sem eles, reduz o de 24/48 e borra. O
  electron-builder exige o de 256. PNG dentro do ICO em todos os tamanhos (funciona desde o Vista, e o de
  hoje já é assim).
- `build/icon.png` com 512 (as notificações e a janela usam), e de preferência também 1024 como mestre.
- O mesmo desenho em SVG para a tela (o logo na barra, a tela de boas-vindas), importado de `assets/`.

**Como, sem dependência nativa:**
1. **Fonte da verdade em SVG**: `build/icone.svg` (grande) e `build/icone-pequeno.svg` (simplificado, para ≤ 32
   px). A regra atual do `gerar-icone.mjs` continua: detalhe pequeno vira borrão.
2. **Rasterizar com o próprio Electron**, que já é devDependency e tem versão fixa: um script
   `scripts/gerar-icone.mjs --svg` abre uma janela escondida, `offscreen: true`, fundo transparente, carrega
   o SVG em cada tamanho e usa `webContents.capturePage()` → PNG. Melhor que o Edge headless, que se
   atualiza sozinho: o mesmo SVG daria pixels diferentes em semanas diferentes.
3. **Montar o ICO** com o empacotador que já existe no script (zlib do Node, cabeçalho ICO escrito à mão).
4. Prova: ler o cabeçalho do ICO e conferir os 9 tamanhos (o mesmo `readUInt16LE` que usei aqui). Abrir o
   PNG de 256 e o de 16 com a ferramenta de imagem antes de dizer "pronto".

Alternativa sem SVG: continuar com as distâncias com sinal do script atual. Funciona, mas cada mudança de
desenho é código, e o designer não consegue mexer.

---

## 6. Plano de migração em fatias

Cada fatia entrega algo que se vê, cabe num commit, passa `npm run check` e tem prova na janela quando
mexe na tela. Ordem pensada para que o risco venha cedo e o enfeite venha tarde.

| # | Fatia | O que se vê | Teste puro novo | Arquivos (teto 350) |
|---|---|---|---|---|
| 1 | **Temas por contrato, visual igual** | O texto cinza do Claude fica legível (brightBlack 4,90) | `contraste.test.ts` (todos os pares), `preferencias.test.ts` (migração de `lousa.aparencia`) | `temas/contrato.ts`, `escuro.ts`, `contraste.ts`, `aplicar.ts`, `preferencias.ts`. `tokens.css` encolhe |
| 2 | **Tema folha** | Papel pontilhado, terminal escuro ou claro, janela sem piscar | Pares da folha; `colorModeDoTema()` | `temas/folha.ts`, canal `app:aparenciaJanela` (ipc → handler → preload), `Lousa.tsx` (colorMode). Prova nova `temas`, com print por tema |
| 3 | **Tema galáxia (nível 0, CSS)** | Estrelas em camadas com paralaxe; paradas com movimento reduzido | `deslocamentoParalaxe(viewport, fator)` | `temas/galaxia.ts`, `lousa/FundoLousa.tsx`, `estilos/fundo.css`, imagens em `assets/` |
| 4 | **Ícones** (decisão: lucide-react em devDependencies) | Todos os emojis e símbolos soltos viram uma família só | `icones.test.ts`: cada nome usado existe no mapa | `componentes/icones.ts` (único import da lib); substitui `topo/Simbolos.tsx` |
| 5 | **Dividir `quadro.css`** (está em 350) por costura: moldura / cabeçalho / estados | Nada muda (pré-requisito da 8). Prova `cabecalho` e `fatia8` verdes | — | `estilos/quadro-moldura.css`, `quadro-estados.css` |
| 6 | **Menu de configurações** | Um lugar só para tudo, `Ctrl+,`, busca nas configurações | `secoes.test.ts` (busca, abrir por `#config/x`) | pasta `config/` (seção 4). Os popovers da barra saem |
| 7 | **Barra nova / ilha dinâmica** | Um resumo vivo: "3 trabalhando · 1 esperando você" que cresce ao passar o mouse | `resumoDaIlha(estados)` (contagem, prioridade âmbar > verde > brilho) | `topo/Ilha.tsx`, `topo/ilha.ts`. `motion` **só se** a mola em CSS for reprovada |
| 8 | **Novos formatos de quadro** (o que a proposta escolhida definir) | Moldura, cabeçalho e estados novos | Se houver variante por tamanho: `formatoDoQuadro(largura, zoom)` | CSS das fatias 5; `QuadroNode.tsx` (269 linhas: extrair `CabecalhoQuadro.tsx` antes) |
| 9 | **Avisos de agente (toasts)** | "Agente X terminou · Ir ao quadro", empilhados, no máximo 3 | `deveAvisar(evento, focado, recentes)`: não avisa quem está em foco, junta avisos em sequência de até 5 s | `topo/Avisos.tsx`, `topo/avisos.ts` (próprio; sonner é o plano B) |
| 10 | **Ícone do app** | Ícone novo na barra de tarefas e no instalador | Conferir os 9 tamanhos do ICO (script) | `build/icone*.svg`, `scripts/gerar-icone.mjs --svg` |
| 11 | *(opcional)* **Fundo vivo (nível 1)** | Galáxia que se move devagar com a lousa parada | `politicaDoFundo(sinais)`, cada linha da tabela da seção 2 | `lousa/FundoVivo.tsx` (ogl), `desenhista.ts` (limite dinâmico), canal `app:gpu`, prova `desempenho` ampliada |

Fora do plano, de propósito: migrar o `@xyflow/react` para a 13 (tarefa própria, depois) e a lousa de
planejamento (`docs/plano/lousa-planejamento.md`), que deve **nascer** já no contrato de temas da fatia 1.
Se ela andar antes, os blocos novos usam `var(--…)` e não cor solta.

---

## 7. Riscos e decisões para o Sidney

Não escrevi em `docs/DECISOES.md`. A última é a D82. Se o Sidney concordar, cada item abaixo vira uma
decisão (sugiro D83 a D88).

| # | Decisão | Minha recomendação | Risco se ignorar |
|---|---|---|---|
| D83 | **Regra do 3D**: CSS por padrão; WebGL só num canvas único de fundo, pausável, que **sempre cede** a vaga ao terminal; nada de three/R3F na lousa; quadro com terminal nunca inclina | Aprovar | Terminal perde o WebGL sem aviso (letra pior, desenho mais lento) e notebook esquenta |
| D84 | **Libs novas**: `lucide-react` (fixa, em devDependencies). `motion` e `ogl` só se a fatia provar a necessidade. Não: three, R3F, drei, cmdk, phosphor, tabler; radix só o dropdown, se o teclado reprovar o nativo | Aprovar | Bundle e instalador inchados, React travado numa faixa |
| D85 | **Lib da tela em devDependencies** (inclusive mover react, react-dom, xterm, xyflow e markdown-it), provado com `dist` e `smoke` | Aprovar, como tarefa própria antes da fatia 4 | Cada lib nova entra no instalador duas vezes: lucide = +37 MB, three = +21 MB. Hoje já são ~21 MB a mais |
| D86 | **Contraste é teste**: ≥ 4,5 em todo par de texto, `minimumContrastRatio: 4.5` no xterm, correção do `brightBlack` de hoje | Aprovar | Tema bonito que ninguém lê; regressão silenciosa |
| D87 | **Terminal na folha**: escuro (bloco de código no caderno) ou claro | Escuro como padrão, claro como opção | — (é gosto) |
| D88 | **CSP fica como está** (`worker-src 'none'`): sem OffscreenCanvas | Manter | Abrir a CSP por enfeite |

**Riscos técnicos que ficam mesmo com tudo aprovado:**
- **Provas que dependem de nome de classe CSS** (armadilha 6 do `CODEBASE_MAP`): renomear classes na troca de
  visual quebra cenários. Regra: a fatia renomeia a classe **e** o cenário no mesmo commit, e roda a prova.
- **`React StrictMode` + listeners do tema**: `aplicar()` com ouvintes tem que ser idempotente, como o
  `aoMudarAparencia` de hoje.
- **Fontes do sistema**: Segoe UI Variable e Bahnschrift existem no Windows 11. No Windows 10, a Variable cai
  para a Segoe UI, que funciona mas fica menos elegante. Cascadia já vem em `assets/fontes`.
- **Estimativas de tamanho e de VRAM nesta página são conta, não medição.** A fatia 4 mede o bundle real; a
  fatia 11 mede a GPU. Se o número real passar da meta da seção 2, a fatia volta.

**Onde este estudo é fraco (autocrítica):** não medi GPU de verdade (o print headless roda com
`--disable-gpu`, e eu não podia abrir o app com 12 terminais sem mexer em `src/`). Os tamanhos gzip são de
memória de uso das libs, conferidos só pela ordem de grandeza do tamanho desempacotado. E as paletas folha e
galáxia passaram na conta de contraste, mas ninguém olhou para elas ainda numa saída real do Claude (diff,
tabela, cores do `git`). Isso é trabalho da fatia 2, com a prova `contrato-claude` mostrando a saída real.
