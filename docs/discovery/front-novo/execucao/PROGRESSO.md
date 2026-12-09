# Progresso do front novo (Proposta C)

Memória entre os pedidos. Cada pedido ("segue a próxima fatia") começa lendo este arquivo e termina
atualizando ele (passo a passo em `roteiro-da-vez.md`).

- **Próximo pedido:** 5 (F9a ∥ F11 ∥ F12)
- **Branch:** `main`, commits locais (sem push). Pedidos 2, 3 e 4 feitos na cópia `lousa/claude-53` e juntados no main por fast-forward.

## Fatias

| Fatia | Estado | Commit | Observação |
|---|---|---|---|
| F0 Fundação | feita | 98632bb | D84–D89, `front-fotos`, `CORRESPONDENCIA.md`, fotos do antes em `antes/` |
| F1 Temas por contrato | feita | 15c6368, 179c211 | F1a tokens e contrato; F1b janela, xterm, React Flow, cor solta → token |
| F2 Cor de destaque | feita | 0eef002 | 6 cores em `temas/destaque.ts`; escolha na tela fica para a F9 |
| F3 Ícones próprios | feita | 40a96b9 | 64 ícones em `componentes/icones.ts` (Lucide ISC + 5 à mão) |
| F4 Dividir o quadro | feita | 00e4656 | `quadro.css` em 4 arquivos; `CabecalhoQuadro.tsx` |
| F5 Quadro no desenho da B | feita | 00854c6, 1c9117f, 3a27ad1 | F5a moldura, aba, cabeçalho, faixa; F5b rodapé, segurar para fechar, dormindo |
| F6 Estados do quadro | feita | 2278234, 9c6a23a | F6a ampliado e vários; F6b ao lado, busca no terminal, papel |
| F7 Ilha no topo | feita | 33ececb | 3 ilhas flutuantes; a paleta abre por `usePaleta().abrir` |
| F8 Barra vertical e gavetas | feita | 753a665, 1fbd4e3 | F8a casca, barra, Arquivos, Histórico; F8b gaveta Quadros (um commit só: `lateral.js` e `GavetaQuadros` são das duas) |
| F9a Configurações (estrutura) | a fazer | | |
| F9b Configurações (seções e popovers saindo) | a fazer | | |
| F10 Minimapa, vistas e zoom | a fazer | | |
| F11 Leitor | a fazer | | |
| F12 Paleta | a fazer | | |
| F13 Lousa vazia e cenas | a fazer | | |
| F14 Janelas de criar | a fazer | | |
| F15 Juntar, celular, conector, barra da seleção | a fazer | | |
| F16 Avisos e atualização | a fazer | | |
| F17 Luvinha e abertura | a fazer | | |
| F18a Cores e contornos dos blocos, o "T" com as 8 fontes | a fazer | | |
| F18b Fatia 43 (posição do texto, forma antes de desenhar) | a fazer | | |
| CG-A Selo GRÁTIS / PAGO | a fazer | | |
| CG-D1 Quadro de site (main) | a fazer | | revisão de segurança obrigatória |
| CG-D2 Quadro de site (tela) | a fazer | | |
| CG-B Provedor OpenCode | a fazer | | teste à mão feito: 4 variáveis XDG, roda sem login |
| CG-C Provedor Antigravity | bloqueada | | `agy` não instalado (teste à mão de 08/12); não trava a fila |
| F19 Conferência final e roteiro de aceite | a fazer | | |

Estados possíveis: `a fazer`, `em andamento`, `feita`, `bloqueada`.

## Decisões do Sidney durante a execução

- 08/12: o terminal segue o tema da tela por padrão; a paleta escolhida à mão em Ajustes continua valendo (F1).
- 08/12: os tokens adotam os nomes do protótipo (`--chao`, `--papel`, `--tinta`…) (F1).

## Desvios da referência

(Onde o app ficou diferente da foto em `proposta-c/referencias/` e por quê. Uma linha por desvio, com a fatia.)

- F1: `--marca` claro #0E8F9B → #0D838E (branco sobre ele 3,87 → 4,51); `--marca-hover` claro #0B737D.
- F1: `--tinta-3` claro #7A7D88 → #666972 e escuro #85827B → #9C9A94 (passam 4,5:1); no escuro fica quase igual a `--tinta-2`.
- F1: `--marca` como texto só passa 4,5:1 sobre `--papel`; bordas translúcidas e `--ponto` ficam fora dos pares de contraste.
- F1: paleta ANSI do terminal claro é nossa (cada cor ≥ 4,28:1, `brightBlack` 5,0:1); o protótipo não dá valores.
- F1: ficaram fixas (decidir na F18a/F15): `--bloco-*` pastéis em `blocos.css`, cores dos conectores (`arestasConectores.ts`), `Minimapa.tsx`, `corNoMapa.ts`, fallback em `QuadroNode.tsx`, fundo de modal (`contas.css`, `paleta.css`).
- F3: claude, codex, pasta-aberta, frente e trás desenhados à mão no traço Lucide; a engrenagem do topo virou o ícone "ajustes" (sliders), como no protótipo; tamanhos de 14 e 10 px dos lugares antigos mantidos.
- F5: o chip do modelo mostra a versão ("Opus 5.5"); a foto mostra só "Opus". 5 níveis de esforço em 4 barrinhas (xhigh e max acendem as 4).
- F5: a cor da conta saiu do quadro (fica nos menus); quem paga é dito pela letra e pelo nome da aba.
- F5: o brilho girando de quem trabalha continua (D36); a foto não tem.
- F5: o "+" (abrir ao lado) fica no cabeçalho; na foto ele aparece fora do cartão ao passar o mouse.
- F5: terminal comum ganha faixa só quando um agente dentro dele avisa estado (a prova `fatia8` exige); terminado e não visto tem contorno verde (`--ok`), antes âmbar.
- F5: bolinha da aba cheia = conta pessoal, vazada = trabalho, adivinhado pelo NOME do perfil (empresa, trabalho, cliente...). É chute: falta o perfil guardar quem paga (decisão do Sidney).
- F6a: o ampliado é por zoom da vista (a letra cresce), não por crescer o quadro; os quadradinhos de redimensionar aparecem; botão ★ a mais na barra de envio; com uma gaveta aberta o ampliado começa depois dela (x = 388); a aba da conta encosta na ilha do topo.
- F6b: a busca começa no achado mais novo; contorno do achado de 1,5 px; o contorno usa `registerDecoration` (API experimental do xterm).
- F7: a versão fica num texto escondido (o smoke a procura); sem o ícone de avisos (fica para a F16); os contadores da ilha somem quando zerados; sem dado de uso a ilha mostra só as letras das contas.
- F8a: sem o botão >_; a gaveta Arquivos abre por padrão (a foto mostra fechada: decisão do Sidney); sem o selo "novo"; bolinha de escrita com anel na cor da conta; raiz do repositório visível; histórico sem Hoje/Ontem e sem Retomar; botão de texto "Recolher" (fecha as pastas) a mais; barra com 2 traços.
- F8b: o destaque de foco só aparece depois de um pedido de foco; o repositório compartilhado é só leitura, sem campo; "1 ramo" fixo; erro com bolinha `--perigo`.
- F7/F8: a lousa agora vai de y=0 e x=0 com o topo e a gaveta por cima: quem tinha a vista salva perto da origem vê os quadros sob as ilhas e a gaveta e precisa arrastar a lousa uma vez. As provas começam com a vista em (380, 74) (`estados.mjs`). Decisão do Sidney: ajustar a vista uma vez na atualização?
- F5: o cabeçalho e a faixa comem ~60 px: o mesmo quadro mostra menos linhas (380 px: 18 → 16; 300 px: 13 → 9). As provas passaram a usar quadros mais altos (`estados.mjs`).

## Bloqueios

- Provas que já falham no código anterior (não são do front): `escrevendo` e `kanban`
  (precisam do Claude de verdade fora da pergunta de confiança), `aparencia` (letra 11px em vez de 14px: a
  nitidez por zoom, A14). A `hibernar` passa: ela pede `sem-claude sono-rapido` (a nota antiga dizia que falhava
  porque rodava sem as opções).
- Primeira abertura com tema escuro salvo só na tela (sem `aparencia.json`): a janela pisca clara uma vez.

(Comando, saída e o que foi tentado. O mesmo erro duas vezes na mesma fatia vira bloqueio.)

## Histórico dos pedidos

| Pedido | Data | Fatias | Resultado |
|---|---|---|---|
| 1 | 08/12/2026 | F0 | feita; fotos do antes em `antes/`; 5 dúvidas no fim de `CORRESPONDENCIA.md` para a F1 |
| 2 | 08/12/2026 | F4, F3, F1a, F1b | feitas; fotos claro e escuro conferidas com `inicio.png` e `tema-escuro.png` (paleta; o layout é das próximas fatias) |
| 3 | 08–09/12/2026 | F2, F5a, F5b | feitas; fotos conferidas com `inicio.png`, `cor-roxo.png`, `dormindo.png`; provas `modelo`, `time`, `conectores` ajustadas à altura nova do quadro |
| 4 | 09/12/2026 | F6a, F6b, F7, F8a, F8b | feitas; fotos conferidas com `ampliado.png`, `varios.png`, `inicio.png`, `gaveta-*.png`; 18 provas verdes (a `selecao` voltou a passar com a vista nova); `ampliar`, `historico`, `envio`, `ferramentas`, `fatia8`, `atualizar` ajustadas ao topo e à gaveta flutuantes, sem afrouxar |
