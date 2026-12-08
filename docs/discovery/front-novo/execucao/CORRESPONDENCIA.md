# Correspondência: protótipo da Proposta C x componentes do app (0.4.20)

Feita em 08/12/2026, só leitura. Caminhos de componente são relativos a `src/renderer/src/`; CSS fica em
`src/renderer/src/estilos/`. Fotos ficam em `docs/discovery/front-novo/proposta-c/referencias/`.
O protótipo está em `proposta-c/` (`index.html`, `estilo.css`, `app.js`, `luva3d.js`; estados pela URL, ver `LEIAME.md`).

Fato que pesa em tudo: o app hoje tem **um único tema escuro** (`tokens.css` declara `color-scheme: dark`) e
acento fixo. O protótipo é claro por padrão, com escuro e 6 cores de destaque em Ajustes.

| Parte do protótipo | Foto de referência | Componente(s) hoje | CSS que pinta (arquivo e classe) | Observação |
|---|---|---|---|---|
| Topo / barra superior (marca, contadores, ilha) | `ilha.png`, `tema-escuro_ilha.png`, `inicio.png` | `topo/BarraTopo.tsx`, `topo/FilaProntos.tsx`, `topo/UsoConta.tsx` | `topo.css` `.topo`; `prontos.css` `.topo-centro`; `uso.css` `.uso-barra` | Hoje: marca em texto ("Mãozinha"), engrenagem e ícone por conta. A "ilha" com contadores e cota aberta não existe; os pedaços (prontos, chamadas, uso) estão espalhados. |
| Marca / luvinha 3D (aberta, fechada, respira) | `marca.png` | `topo/BarraTopo.tsx` (`.topo-marca`, só texto); `lousa/Dormindo.tsx` para o estado dormindo | `topo.css` `.topo-marca` | Sem logo hoje. Protótipo traz `luva3d.js` (SVG calculado) e `#luva-aberta/#luva-fechada`. Código novo. |
| Lateral: moldura, abas e recolher | `gaveta-quadros.png`, `tema-escuro_gaveta-quadros.png` | `lateral/Lateral.tsx`, `lateral/AbasLateral.tsx` | `historico.css` `.abas-lateral`, `.aba-lateral`, `.lateral-recolher`, `.lateral-recolhida` | Hoje a lateral EMPURRA a lousa (flex em `.app-corpo`, `styles.css`) e tem só 2 abas (Pastas, Histórico). No protótipo é gaveta alta POR CIMA da lousa, com 3 gavetas. |
| Gaveta Arquivos (árvore de pastas, bolinha "escrevendo") | `gaveta-arquivos.png` | `explorador/Explorador.tsx`, `explorador/SecaoCompartilhada.tsx` | `explorador.css` `.explorador`, `.arvore`, `.arvore-nome`, `.bolinha-escrevendo` | Árvore e bolinha existem. Muda o contêiner (gaveta) e o visual claro. |
| Gaveta Quadros (lista de quadros) | `gaveta-quadros.png` | Não há lista própria; mais próximo: `lateral/Historico.tsx` e `lousa/Minimapa.tsx` | (nenhum) | Aba "Quadros" não existe hoje. Ver "Sem par hoje". |
| Gaveta Histórico | `gaveta-historico.png` | `lateral/Historico.tsx` | `historico.css` `.historico`, `.historico-item`, `.historico-lista`, `.historico-detalhe` | Existe (D48). Só reestilizar e mover para a gaveta. |
| Lousa: fundo e pontilhado | `inicio.png`, `cena-time.png` | `lousa/Lousa.tsx` (`<Background gap={24} />` do React Flow) | `lousa.css` `.lousa`; tokens `--lousa`, `--lousa-pontos` em `tokens.css` | Pontilhado já existe. Trocar as cores por tema. `--lousa-pontos` entra em `--xy-background-pattern-color` (`tokens.css` linha 78). |
| Zoom (embaixo à esquerda) | `cena-time.png` | `lousa/Lousa.tsx` (`<Controls showInteractive={false} />`) | `lousa.css` (regras `.react-flow__controls` se houver) | Controles padrão do React Flow, sem desenho próprio. Protótipo tem `.zoom` com ajustar/mais/menos. |
| Minimapa (embaixo à direita, minimizável, abas de vistas) | `cena-time.png`, `cena-plano.png` | `lousa/Minimapa.tsx`, `lousa/useVistasSalvas.ts` e `lousa/vistas.ts` (vistas) | `lousa.css` `.minimapa`, `.minimapa .react-flow__minimap`, `.minimapa-recolher`, `.minimapa-bolinha` | Minimapa e recolher existem. As abas Time / Plano / + dentro do minimapa são visual novo (vistas existem como função, prova `vistas`). |
| Quadro de terminal: moldura e cabeçalho (nome, papel, pasta, modelo) | `cena-time.png`, `ampliado.png` | `lousa/QuadroNode.tsx`, `lousa/PapelDoQuadro.tsx`, `lousa/ModeloDoQuadro.tsx` | `cabecalho.css` `.cabecalho-quadro`; `quadro.css` `.quadro-corpo`, `.quadro-modelo` | Mesmo conteúdo. Protótipo tira a fita e põe faixa colorida de estado. |
| Faixa de estado do quadro (trabalhando, esperando, pronto) | `cena-time.png`, `prontos.png` | `lousa/QuadroNode.tsx` (selo `selo.classe`) | `quadro.css` `.selo-agente`, `.selo-trabalhando`, `.selo-esperando`, `.selo-terminou`, `.selo-erro`, `.quadro-chamando` | Hoje é selo em chip no cabeçalho, não faixa. Cores de estado devem ficar fixas nos dois temas. |
| Selo / aba da conta no quadro | `conta.png` | `lousa/ContaDoQuadro.tsx` | `cabecalho.css` `.cabecalho-quadro .quadro-conta`; `contas.css` `.conta-menu*` | Hoje é botão dentro do cabeçalho; protótipo é aba (`.aba`) saindo por cima do quadro, fora do corpo. |
| Botões ampliar, ao lado, fechar, juntar, print, celular | `ampliado.png`, `aolado.png`, `fechar.png`, `celular.png` | `lousa/QuadroNode.tsx` (`.botao-ampliar`), `lousa/BotaoAoLado.tsx`, `lousa/BotaoFechar.tsx`, `lousa/BotaoPrint.tsx`, `lousa/CelularDoQuadro.tsx` | `quadro.css` `.botao-ampliar`, `.botao-juntar`, `.botao-print-caixa`; `blocos.css`/`quadro.css` `.botao-acao*` | Hoje o texto/glifo (⤢) vira ícone Lucide. Fechar segurando 0,7 s: confirmar se já é assim (`.fechar-caixa`, `.fechar-pergunta` sugerem confirmação por clique) e a torrada "Desfazer" é nova. |
| Terminal xterm dentro do quadro | `cena-time.png` | `componentes/Terminal.tsx` (+ `componentes/tema.ts`, `BuscaTerminal.tsx`) | `terminal.css` `.terminal`, `.terminal .xterm`; `desenho.css` | Paleta do terminal é do usuário (`Aparencia`). Protótipo mostra o terminal claro por padrão: precisa decidir se o xterm segue o tema. |
| Busca no terminal (Ctrl+F) | `buscaterm.png` | `componentes/BuscaTerminal.tsx` | `terminal.css` `.busca-terminal` | Existe. |
| Anel de contexto | `cena-time.png` | `lousa/AnelContexto.tsx` | `contexto.css` `.anel`, `.anel-cheio`, `.anel-fundo` | Existe, com pergunta de compactar. Só reestilizar. |
| Respostas rápidas / mensagens prontas e barra de envio | `cena-time.png` | `lousa/MensagensProntas.tsx`, `lousa/BarraEnvio.tsx` | `envio.css` `.barra-envio`; `.prontas`, `.prontas-item` | Existem; o protótipo as mostra como chips no rodapé. |
| Quadro dormindo | `dormindo.png`, `tema-escuro_dormindo.png` | `lousa/Dormindo.tsx` | `quadro.css` `.quadro-dormindo`, `.quadro-dormindo-icone`; `.quadro-capa` | Existe (hibernar). Falta ligar à luva fechada no topo. |
| Quadro ampliado | `ampliado.png` | `lousa/useAmpliar.ts` + `lousa/Lousa.tsx`; botão `.botao-ampliar` em `QuadroNode.tsx` | `quadro.css` `.botao-ampliar` | Ampliar é só mover o viewport (sem componente/classe próprios). O protótipo tem `.veu-amp`. Ver Dúvidas. |
| Vários selecionados / abrir ao lado | `varios.png`, `aolado.png` | `lousa/BotaoAoLado.tsx`; seleção em `lousa/Lousa.tsx` | `quadro.css`; `barra-selecao.css` | Barra "vários" (`.varios-barra`) do protótipo não tem componente equivalente claro. |
| Leitor de arquivo (markdown / código) | `leitor.png` | `leitor/Leitor.tsx` | `leitor.css` `.leitor`, `.leitor-md`, `.leitor-codigo`, `.leitor-topo`, `.leitor-alca` | Existe. Protótipo põe ao lado da gaveta Arquivos. |
| Paleta Ctrl+K | `paleta.png` | `paleta/Paleta.tsx` | `paleta.css` `.paleta-fundo`, `.paleta`, `.paleta-campo`, `.paleta-lista` | Existe. Comandos, quadros e arquivos: confirmar se os arquivos já aparecem. |
| Janela Novo quadro | `novo.png`, `novo_pastaampla.png` | `lousa/NovoQuadro.tsx`, `lousa/PastasRecentes.tsx`, `lousa/PastaAmpla.tsx`, `lousa/BotoesNovo.tsx`, `componentes/PastaLivre.tsx` | `novo.css` `.novo-quadro`, `.novo-pastas`, `.novo-opcoes`, `.novo-aviso-ampla`; `contas.css` `.janela`, `.janela-fundo` | Existe, inclusive pasta ampla e "Livre". Reestilizar. |
| Janela Novo quadro: templates | `templates.png` | `lousa/templates/PainelTemplates.tsx`, `Miniatura.tsx`, `useTemplates.tsx` | `templates.css` `.templates`, `.templates-grade`, `.templates-cartao` | Existe. |
| Lousa vazia ("Por onde começamos?") | `cena-vazia.png` | `lousa/Lousa.tsx` linha 234 (`<p className="lousa-vazia">`) | `lousa.css` `.lousa-vazia` | Hoje é uma frase: "Dê duplo clique...". O protótipo tem título, cartões e a luvinha. Código novo. |
| Bloco sticky / texto livre | `cena-plano.png` | `lousa/blocos/BlocoNode.tsx` (+ `useBlocos`, `BolinhasBloco.tsx`) | `blocos.css` `.bloco`, `.bloco-sticky`, `.bloco-livre`, `.bloco-texto`, `.bloco-md`; `alca-bloco.css` | Existem. Paleta de cores de bloco precisa de versão por tema. |
| Bloco forma | `cena-plano.png` | `lousa/blocos/BlocoForma.tsx`, `formas.ts` | `blocos.css` `.bloco-forma-svg`, `.bloco-forma-texto` | Existe. |
| Frame (Kanban, "criado pelo Arquiteto") | `cena-plano.png` | `lousa/blocos/FrameNode.tsx`, `lousa/KanbanDoQuadro.tsx`, `lousa/blocos/GrupoAgente.tsx` | `blocos.css` `.bloco-frame`, `.bloco-frame-titulo`, `.bloco-frame-borda` | Frame existe. O selo de autoria "criado pelo..." precisa ser confirmado em `GrupoAgente`/`AvisoLote`. |
| Conectores e menu da linha | `conector.png` | `lousa/blocos/ConectorEdge.tsx`, `MenuConector.tsx`, `useMenuConector.tsx`, `PontaCentro.tsx`, `lousa/MenuLinha.tsx` | `menu-conector.css` `.menu-conector`, `.menu-conector-grupo`; `blocos.css` `.rotulo-conector` | Existem (tipo, traço, ponta, cor). Linha de repasse tracejada: `lousa/LinhaTime.tsx`, `BolinhasTime.tsx`. |
| Barra da seleção e "Mandar para..." | `cena-plano.png` | `lousa/blocos/BarraSelecao.tsx`, `PopoverMandar.tsx` | `barra-selecao.css` `.barra-selecao`, `.barra-item` | Existem. A própria matriz do protótipo marca o "T" das fontes como pendente (fatia 43). |
| Aviso "Arquiteto criou 7 blocos · Desfazer" | `cena-plano.png` | `lousa/blocos/AvisoLote.tsx` | `blocos.css` / `barra-selecao.css` (confirmar) | Existe. |
| Barra de ferramentas vertical (modo, criar, templates, desfazer) | `cena-plano.png`, `inicio.png` | `lousa/barra/BarraFerramentas.tsx`, `lousa/barra/IconesBarra.tsx`, `lousa/BotaoModo` (via `useModoLousa`) | `barra-ferramentas.css` `.barra-ferramentas`, `.barra-ferramentas-botao`, `.ativa` | Existe. No protótipo as listas (quadros, histórico, arquivos) sobem para o topo dela: abre as gavetas. |
| Ajustes: janela e navegação (Aparência, Contas, Terminal, Agentes, Atalhos, Atualização) | `ajustes.png`, `ajustes-contas.png`, `ajustes-terminal.png`, `ajustes-agentes.png`, `ajustes-atalhos.png`, `ajustes-atualizacao.png` | `topo/PainelContas.tsx` (engrenagem), `topo/Aparencia.tsx`, `topo/ContextoConfig.tsx`, `topo/UsoConfig.tsx`, `componentes/CartaoConta.tsx`, `GitDaConta.tsx`, `RepoCompartilhado.tsx` | `contas.css` `.painel-contas*`; `aparencia.css` `.aparencia*`; `contexto.css` `.contexto-config` | Hoje é UM painel (suspenso) com seções empilhadas, sem navegação lateral nem busca. Protótipo: janela com `.cfg-nav`. Atalhos e Atualização: ver "Sem par hoje". |
| Aparência e tema (claro/escuro, cor de destaque) | `tema-escuro.png`, `cor-roxo.png`, `ajustes.png` | `topo/Aparencia.tsx` é só aparência do TERMINAL (fonte, tamanho, paleta); `componentes/tema.ts` | `aparencia.css` `.aparencia` | Tema da interface e cor de destaque NÃO existem hoje. |
| Tokens de cor e CSS | `tema-escuro.png`, `inicio.png` | `estilos/tokens.css` (`:root`), `styles.css` | `tokens.css`: `--fundo`, `--painel`, `--cartao`, `--borda`, `--texto`, `--apagado`, `--lousa`, `--lousa-pontos`, `--quadro`, `--brilho`, `--destaque`, `--ambar`, `--ok`, `--perigo`, `--principal` | Protótipo usa outros nomes: `--chao`, `--ponto`, `--papel`, `--papel-2/3`, `--tinta-*`, `--linha`, `--r-objeto` etc. em `body[data-tema=...]`. Fazer tabela de renome na execução. Regra do projeto: cor solta fora de `tokens.css` é barrada pelo grep da T21.1. |
| Tipografia | `inicio.png` | `styles.css` (`'Segoe UI'`), `estilos/fontes.css`, `lousa/blocos/fontes/` | `fontes.css` | Protótipo: Bahnschrift (títulos), Segoe UI Variable (corpo), Cascadia Mono. Hoje só Segoe UI + fontes embutidas dos blocos. |
| Ícones | `marca.png` | `topo/Simbolos.tsx`, `topo/IconeConta.tsx`, `lousa/barra/IconesBarra.tsx`, `lousa/blocos/BarraSelecao.icones.tsx`; muitos botões ainda usam glifos (▤ ⏱ ⤢ ×) | (inline, `currentColor`) | Protótipo: sprite Lucide com ~60 símbolos (`#i-*`). Sem sprite hoje; cada área desenha o seu. Criar um único componente de ícone. |
| Ilha aberta, fila de prontos e avisos | `ilha.png`, `prontos.png`, `avisos.png` | `topo/FilaProntos.tsx`, `lousa/MensagensProntas.tsx`, `lousa/AvisoBranches.tsx`, `lousa/PedidoColegas.tsx` | `prontos.css` `.fila-prontos`, `.topo-prontos`; `aviso-branches.css`; `pedidos.css` | Fila de prontos existe (mão que pisca). Avisos como lista única: ver "Sem par hoje". |
| Pedido de colegas | `colegas.png` | `lousa/PedidoColegas.tsx` | `pedidos.css` `.janela-pedido`, `.pedido-lista` | Existe. |
| Juntar a cópia (diff) | `juntar.png` | `lousa/JanelaJuntar.tsx`, `JanelaJuntarTime.tsx`, `VistaDiff.tsx` | `quadro.css` `.janela-juntar`, `.juntar-arquivos`; `juntar.css` | Existe. "Juntar o time" não será desenhado (decisão na MATRIZ). |
| Papel do quadro (editar) | `papel.png` | `lousa/PapelDoQuadro.tsx` | `cabecalho.css` `.papel-quadro`; `.papel-quadro-campo` | Existe. |
| Abertura do app / carregando | `carregando.png` | Nenhum componente dedicado (a tela monta direto em `main.tsx` / `App.tsx`) | (nenhum) | Ver "Sem par hoje". |
| Aviso de versão nova | `atualizacao.png` | `topo/AvisoAtualizacao.tsx` | `topo.css` `.topo-atualizacao` | Existe. |
| Conta: janela de login/nova conta | `conta.png` | `componentes/NovaConta.tsx`, `JanelaLogin.tsx`, `PassosLogin.tsx`, `CartaoConta.tsx` | `login.css`; `contas.css` | Existem. |

## Sem par hoje (o protótipo tem, o app não)

- Tema claro, tema escuro como escolha, e as 6 cores de destaque (turquesa, azul, roxo, rosa, verde, grafite). O app tem um escuro único.
- Luvinha 3D (`luva3d.js`) e a marca ligada ao estado (gira, fecha, respira).
- Ilha no topo com contadores e cota; hoje há peças soltas.
- Gaveta "Quadros" e o formato de gaveta alta por cima da lousa (a lateral atual empurra).
- Janela de Ajustes com navegação lateral e busca, e as seções Atalhos e Atualização como páginas (hoje há só painel com seções).
- Abas das vistas dentro do minimapa e zoom com desenho próprio.
- Faixa colorida de estado e aba da conta fora do quadro.
- Lousa vazia com "Por onde começamos?" e cartões.
- Abertura (`#carregando`), lista única de avisos, torrada "Quadro fechado · Desfazer", barra "vários selecionados" (`.varios-barra`).
- Sprite único de ícones; tipografia Bahnschrift.
- Barra "Só no protótipo" (demo): NÃO vai para o app, de propósito.

## Sem par no protótipo (o app tem, o protótipo não mostra)

- Painel de Git da conta (`componentes/GitDaConta.tsx`) e repositório compartilhado (`RepoCompartilhado.tsx`): a MATRIZ diz que estão em `#ajustes=contas`; conferir se a foto `ajustes-contas.png` cobre os dois.
- Barras de uso por conta e "zera em..." (`topo/UsoConta.tsx`, `UsoConfig.tsx`): só aparecem no protótipo como "barras de uso no topo".
- Aparência do terminal (fonte, tamanho, entrelinha, paleta Abyss etc.): coberta em `ajustes-terminal.png`, mas as paletas do app não estão no protótipo.
- Desenho livre (`lousa/blocos/CamadaDesenho.tsx`, `estilos/desenho.css`) e a alça de redimensionar de blocos (`alca.css`, `alca-bloco.css`).
- `lousa/AvisoBranches.tsx` (aviso de branches diferentes), `lousa/ModeloDoQuadro.tsx` (troca de modelo/esforço, só chip no protótipo), `lousa/KanbanDoQuadro.tsx` (botão do Kanban), `lousa/JanelaJuntarTime.tsx` (função mantida, sem desenho), `lousa/MenuLinha.tsx`.
- Janela de login e passos (`JanelaLogin`, `PassosLogin`, `NovaConta`): só `conta.png` cobre.
- `componentes/PastaLivre.tsx` e `lousa/PastasRecentes.tsx` (existem no `#novo` como atalhos, conferir).
- Estado do quadro encerrado (`.quadro-encerrado`): MATRIZ diz que fica sem faixa.

## Dúvidas para quem executar

1. **Zoom:** `<Controls />` usa o CSS padrão do React Flow; não achei regra própria dele. O pontilhado está resolvido (`tokens.css` linha 78, `--xy-background-pattern-color`).
2. **Quadro ampliado:** sem componente nem classe próprios; só move o viewport (`useAmpliar.ts`). O `.veu-amp` do protótipo exige decidir se ampliar vira camada nova ou continua só zoom.
3. **Xterm no tema claro:** a paleta do terminal é escolha do usuário. O protótipo mostra terminal claro por padrão; falta decidir se o terminal segue o tema da interface (afeta `componentes/tema.ts` e a prova `desenho`). **Decidido (Sidney, 08/12):** segue o tema da tela por padrão; a escolha manual da paleta do terminal em Ajustes continua valendo por cima.
4. Os nomes de tokens do protótipo (`--chao`, `--papel`, `--tinta`) diferem dos do app (`--fundo`, `--cartao`, `--texto`); definir o renome antes de mexer em `tokens.css`. **Decidido (Sidney, 08/12):** o app adota os nomes do protótipo; a F1 faz a tabela de renome (antigo → novo) e troca todos os usos de uma vez.
5. Vistas: hook `lousa/useVistasSalvas.ts` e puro `lousa/vistas.ts` (confirmados); a UI de abas no minimapa não existe hoje.
