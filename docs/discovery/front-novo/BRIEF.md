# Brief: front novo do Mãozinha (duas propostas)

Pedido do Sidney (06/12/2026): duas propostas de front (UX e UI) para o Mãozinha, modernas, com
elementos 3D, barras e configurações redesenhadas com **menu próprio de configuração**, espaço para o
usuário criar à vontade, **identidade própria, ícone novo**, temas novos (**galáxia** e **folha branca
pontilhada**, além de manter um escuro sóbrio), **novos formatos de quadro de terminal** e **ícones
modernos, todos coerentes**. Referência de inspiração: https://www.inspora.design/.

Isto é **protótipo**: nada em `src/` muda. Cada proposta é um HTML único, aberto direto no navegador.

## O que é o Mãozinha (para quem não conhece)

App de desktop (Electron, Windows). Uma lousa infinita (canvas com zoom e arrasto) onde cada **quadro é um
terminal de IA** (Claude Code ou Codex) de uma **conta** (ex.: "Pessoal", "Empresa"). A dor nº 1: usar duas
contas lado a lado sem configuração. O líder (um agente) cria **colegas** (outros quadros) e eles formam um
**time** (cor própria, linhas ligando os quadros). Nome visível: **Mãozinha** (mão que ajuda; IA como mão
extra). Essência: inovação, calma, controle, "minha oficina de agentes".

## Inventário do que existe hoje (tudo precisa ter lugar nas propostas)

- **Barra de cima**: contas (com login/uso da cota de cada uma, % e reset), aparência (tema, tamanho da
  letra, paleta do terminal), fila "prontos" (agentes que terminaram e esperam você), aviso de atualização.
- **Lateral recolhível** (abas): agentes/quadros abertos, histórico de sessões, explorador de arquivos.
- **Leitor de markdown** (abre um .md ao lado).
- **Quadro de terminal**: cabeçalho com nome/papel, conta, pasta do repo, modelo (Opus/Sonnet...),
  esforço (low..max), estado (trabalhando = brilho, esperando você = âmbar, pronto = verde, dormindo/
  hibernado, encerrado), botões: kanban do quadro, celular (mandar prompt pelo app), print, juntar cópia
  (git), ampliar, fechar. Uso de contexto (anel %). Barra de envio de mensagens prontas.
- **Notas** (post-it na lousa), **times** (5 cores), linhas de repasse entre quadros.
- **Paleta de comandos** Ctrl+K, minimapa, zoom.
- **Janelas**: novo quadro (escolher conta, repo, pasta), juntar cópia (diff), pedido de colegas, nova conta.
- Vem aí: **lousa de planejamento** (blocos, modelos, bloco vira agente) — ver `docs/plano/lousa-planejamento.md`.

Visual atual (para fugir dele, não copiar): "Ardósia e giz" (`src/renderer/src/estilos/tokens.css`), azul
ardósia escuro, raios pequenos (4–10px), emoji em alguns botões, configurações espalhadas em popovers da barra.

## Inspiração (Inspora, leitura do relatório)

Úteis: painéis ligados sobre canvas (linked-panels, fabric-map), toasts de agente (agentic-toasts), orbe de
estado (voice-orb), ilha dinâmica (dynamic-island) que expande com o status, textura pontilhada/dither,
dashboard escuro com 1 acento, blur progressivo só em barras, hold-to-delete, micro-motion de entrada,
cartões 3D/holográficos com parcimônia. Evitar: vidro em tudo, 3D decorativo que não informa, blobs de
gradiente genéricos, neon roxo em excesso, ícones "candy" misturados com interface técnica.

## Restrições técnicas que valem para o desenho (não ignore)

1. **GPU**: cada terminal já usa um contexto WebGL (até 14). O navegador tem teto (~16). Um fundo 3D em
   WebGL **por quadro** quebra o app. O 3D tem que ser: CSS 3D (transform/perspective), **um único** canvas
   de fundo pausável, ou 3D só em telas sem terminal (boas-vindas, configurações, ícone). Diga na proposta
   como o 3D se comporta com 12 terminais abertos e com `prefers-reduced-motion`.
2. O texto do terminal precisa de contraste ≥ 4,5:1 em **todo** tema (galáxia e folha inclusive). O fundo
   do terminal é liso; textura e estrelas ficam na lousa, nunca atrás do texto.
3. Dependências hoje na tela: React 19, @xyflow/react 12 (React Flow), xterm 6 (WebGL), markdown-it.
   Sem lib de ícone, animação ou 3D. Lib nova (ex.: `motion`, `lucide-react`, `three`/`@react-three/fiber`)
   entra só registrada em `docs/DECISOES.md`, e nada nativo.

## Regras do protótipo

- Um HTML único por proposta, CSS + JS inline, **sem requisição externa** (sem CDN, sem Google Fonts):
  fontes do sistema (Segoe UI Variable, Bahnschrift, Cascadia Code/Mono) ou SVG embutido.
- Interativo o bastante para julgar: trocar tema ao vivo, abrir o menu de configurações, arrastar/zoom
  simples na lousa, hover nos quadros, estados dos agentes visíveis (pelo menos 4 quadros, 2 contas, 1 time).
- Ícones: SVG de traço único, `stroke: currentColor`, mesma espessura e grade (24px), família coerente.
  Sem emoji na interface.
- Texto em português, tom neutro e instrutivo. Respeitar `prefers-reduced-motion`.
- Gosto do Sidney: `C:\Users\sidne\.claude-pessoal\skills\ux-ui-designer\references\gosto-visual.md`
  (leia inteiro: raios generosos e consistentes, sombra em duas camadas suaves, uma cor de destaque,
  semântica verde/laranja/vermelho, pílulas, movimento sutil).

## Prova (obrigatória antes de dizer pronto)

Print com o navegador sem janela, um por tema, salvo ao lado do HTML:

```
"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --disable-gpu \
  --window-size=1600,1000 --screenshot="C:/caminho/print-galaxia.png" "file:///C:/caminho/index.html#tema=galaxia"
```

(o HTML deve aceitar `#tema=<nome>` e `#config` na URL para os prints mostrarem cada estado). Abra cada
PNG com a ferramenta Read e corrija o que estiver quebrado antes de entregar.
