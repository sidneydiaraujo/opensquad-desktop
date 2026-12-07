# Lousa de planejamento: plano de execução (A34, A35, F1 a F6)

Preparado em 04/12/2026 pelo gestor do time, a pedido do Sidney ("prepara tudo para iniciar o desenvolvimento
completo"). Ele respondeu: começar por A34 e A35, e **não** atualizar o protótipo (ir direto à implementação).
O "porquê" está em `docs/discovery/espaco-planejamento/` (`00-plano.md`, `03-arquitetura.md`, `04-experiencia.md`,
`05-decisoes-do-sidney.md`). Este arquivo é o "como e em que ordem". Nada aqui foi implementado.

## Regras de execução (valem para todas as fatias)

1. **Uma fatia por conversa.** Ao fechar: `npm run check` verde, linha no diário do mês, ESTADO se mudou, um commit
   por tarefa. Conversa com mais de ~35% de contexto: atualizar o ESTADO e abrir outra.
2. **No máximo 4 colegas por fatia**, sempre pelo Mãozinha (`criar_colegas`), nunca por Agent/Task. O líder confere
   cada entrega (rodar teste, ver diff ou print) antes de repassar "pronto".
3. **Modelo (avaliado em 04/12, ver "Sonnet consegue?" abaixo):** o Opus escreve o arquivo da fatia
   (`docs/plano/fatia-NN-*.md`, com assinaturas, testes e "pronto quando") numa conversa curta; o Sonnet implementa
   numa conversa nova, seguindo o arquivo à risca. Haiku só para listar e conferir.
4. **Parar e perguntar** antes de: dependência nativa ou troca de versão (React Flow fica na 12.12 mesmo que a doc
   cite a 13), qualquer coisa que enfraqueça o isolamento entre contas, push e versão (sempre pedem ok).
5. **Visual:** o Sidney decide o gosto. Como ele dispensou nova rodada de protótipo, cada fatia visual termina com
   print real da tela (Chrome ou prova `provas/`) e ele aprova no aceite; ajuste visual pedido por ele não conta
   como retrabalho.
6. **Teto de 350 linhas** por arquivo. `Lousa.tsx` (236) e `useLigacoes.ts` (210) são os de risco: dividir antes.
7. Prova de tela nova em `provas/cenarios/`, sem reescrever `src/`. Provas com Claude de verdade seguem o acordo
   de 08/11 (sem ok, uma mensagem curta).
8. **Compactação automática em 35%** (`.claude/settings.json` do projeto: janela de 200 mil, compacta perto de
   70 mil). Para a compactação não custar acerto: cada tarefa da fatia fecha com commit e linha no diário antes de
   começar a próxima, e o ESTADO diz a tarefa em andamento. Depois de compactar, reler o arquivo da fatia e o
   `git log -5` antes de seguir.

## Sonnet consegue? (avaliação do Opus, 04/12)

Sim, em todas as fatias, **com uma condição: o arquivo da fatia já escrito com as assinaturas**. O que quebra com
Sonnet não é escrever o código, é decidir no meio da implementação o que o plano deixou aberto. O histórico do projeto
confirma: D70, A33/D71 e a D73 foram feitos pelo Sonnet, com `npm run check` verde; os tropeços foram de ferramenta
(formatação, `sed` em regex), pegos pelo check, não de desenho.

| Fatia | Quem escreve o plano | Quem implementa | Onde o Sonnet pode errar | Rede de proteção |
|---|---|---|---|---|
| A34, A35 | este arquivo basta | Sonnet | Esquecer uma prova que usava o botão | Lista das 5 provas acima; check |
| F1 | Opus | Sonnet | Gravação agrupada perder dado; operação inversa errada; tipos frouxos | Teste com relógio falso; teste "aplicar e desfazer volta igual" para toda op; `blocos.json` apagado abre vazio |
| F2 | Opus (+ ux para a barra) | Sonnet | V ou Delete roubando tecla do terminal; migração da nota | Prova "v no terminal escreve v"; nota de teste vira bloco igual |
| F3 | Opus | Sonnet | Quebrar o gesto do time ao mexer no `useLigacoes` | Prova `juntar-time` verde é condição |
| F4 | Opus | Sonnet | Contexto montado fora do teto; colagem longa | `security-reviewer` (agent) antes do commit; `contrato-claude` real |
| F5 | Sonnet (dado puro do protótipo) | Sonnet | Template com texto dirigido ao agente | Teste que barra |
| F6 | **Opus** | **Opus** | Contrato MCP com o Claude e escopo por quadro (isolamento) | `security-reviewer` e `test-coverage-auditor`; é a única fatia que fica com o Opus inteira |

"Sem nenhum tipo de problema" ninguém garante. O que se garante é que o problema aparece no teste ou na prova antes
do commit, e para isso as redes acima são obrigatórias, não opcionais.

## Ordem e dependências

```
A34 minimapa ─┐
A35 sem "+ Novo quadro" ─┴─ (independentes, saem já)
F1 espinha + medição ──► F2 edição + fim da nota + V + fontes ──► F3 conectores/frames ──► F4 bloco→agente
                                                                                    └──► F5 templates ──► F6 agente escreve
```
F1 é a porta: se a medição reprovar, o plano B (recorte de blocos visíveis) entra antes da F2.
F4 e F5 não dependem uma da outra depois da F3 e podem trocar de ordem. F6 só depois de F4 em uso real
(decisão do Sidney: "sim, depois").

## Mapa de fontes de saber (o que consultar e quando)

| Fonte | Para quê | Onde entra |
|---|---|---|
| Código do app (`CODEBASE_MAP.md`, `Lousa.tsx`, `layout.ts`, `esquema.ts`, `alvo.ts`) | Pontos de encaixe e o que briga | Toda fatia: o mapeador confere antes de escrever |
| Documentação oficial do React Flow ([guia de desempenho](https://reactflow.dev/learn/advanced-use/performance)) | `memo`, `nodeTypes` estável, não ler o array de nós inteiro durante o arraste, `onlyRenderVisibleElements` com medição | F1 (e arraste rápido, pedido 2) |
| Medição na janela real (`provas/cenarios/blocos-300.js`, `desempenho.js`) | Único jeito de saber se arrasta rápido: o protótipo não prova | F1, repetida em F3 e F5 |
| Licença das fontes (OFL, [FAQ](https://openfontlicense.org/ofl-faq/)) | Pode embutir no instalador, mas é preciso levar o texto da licença de cada família | F2 (fontes) |
| Claude Code e Codex reais (`contrato-claude`, colagem de 12 mil letras) | Como cada um recebe colagem longa | F4 |
| Docs do Claude Code sobre MCP e `--append-system-prompt` | Ferramentas de blocos e `REGRA_BLOCOS` | F6 |
| Referências de produto (Miro, Mural, FigJam; `01-referencias.md`) | Gestos e templates | F2, F5 |
| `security-reviewer` (agent) e `test-coverage-auditor` | Segunda opinião sem viés | F4 e F6 |

**Lacuna da pesquisa que o Sidney pediu fechar:** a doc do React Flow só cita a versão 13 como possível ganho; o
projeto fica na 12.12 e só se discute 13 se a F1 reprovar mesmo com memo e plano B (aí vira pergunta a ele, porque
é troca de versão).

---

## A34 · Minimapa transparente e minimizável

- **Time:** `dev-product-builder` (Sonnet) → `qa-engineer`. Visual: print real, aceite do Sidney.
- **Entrega:** o minimapa fica translúcido (opacidade baixa) e firme só com o mouse em cima; um botão pequeno o
  minimiza a uma bolinha no canto e a escolha é lembrada entre aberturas. Minimizado, não captura cliques fora do
  botão. Hoje ele cobre o campo de digitação do terminal.
- **Onde:** `Minimapa()` em `src/renderer/src/lousa/Lousa.tsx:93-105`; CSS em `estilos/lousa.css`. A escolha mora em
  preferência da tela (ver como a lateral recolhível da A32 lembra a escolha e usar o mesmo mecanismo; não inventar
  canal novo se já existir um).
- **Cuidado:** o `MiniMap` do React Flow tem `pointer-events` próprio; minimizado, desmontar o mapa (não só esconder)
  para não gastar redesenho.
- **Pronto quando:** `npm run check` verde; prova (cenário novo `minimapa.js` ou extensão de `lateral`) confirma:
  opacidade baixa sem o mouse, firme com o mouse, minimiza, reabrir o app lembra, e um clique na posição onde ele
  estava chega ao terminal por baixo; print antes/depois.
- **Aceite:** item novo no `docs/aceite/roteiro.md`.

## A35 · Sem "+ Novo quadro"; recado do duplo clique

- **Time:** `dev-product-builder` (Sonnet) → `qa-engineer`.
- **Entrega:** sai o botão `botao-novo-quadro`; o recado "Dê duplo clique na tela para abrir um terminal" aparece
  **só quando não há nenhum terminal na lousa**.
- **Onde:** `Lousa.tsx:108-119` (`BotoesCriar`), `Lousa.tsx:148-152` (texto da lousa vazia), `estilos/lousa.css:207-224`
  (`.botao-novo-quadro`), `Explorador.tsx:189` (texto "+ Novo quadro"), `useNovoQuadro.ts` (comentários e
  `abrirNoCentro`, que o Ctrl+K segue usando). **Provas que citam o botão ou o texto** (conferir uma a uma e migrar
  para o duplo clique): `copias.js`, `juntar.js`, `kanban.js`, `livre.js`, `pasta-ampla.js`, `provas/README.md`.
- **Furo a corrigir junto:** hoje `vazia = quadros.length === 0 && !notas.length`. O pedido é "nenhum terminal":
  com notas e sem quadros o recado precisa aparecer. A condição passa a ser só `quadros.length === 0`. O "+ Nota"
  fica até a F2 (decisão da F2).
- **Descoberta do gesto:** sem o botão, só o recado ensina. Acrescentar uma dica curta no Ctrl+K ("Novo quadro")
  já existe como item; conferir que o texto dele diz o gesto.
- **Pronto quando:** `npm run check` verde; provas que usavam o botão migradas para o duplo clique ou para o
  Ctrl+K (nenhuma prova some); prova nova: lousa sem quadro mostra o recado, com 1 quadro não mostra, duplo clique
  abre a janela de novo quadro.
- **Fecha com:** D75 curta em `DECISOES.md` (A34 e A35 juntas), diário, ESTADO.

---

## F1 · Espinha e medição

- **Time:** `system-architect` (Opus, só para travar tipos e arquivos; o desenho já está no `03-arquitetura.md`) →
  `dev-product-builder` (Opus: ops, armazém, gravação) → `qa-engineer` (Sonnet: provas e medição). 3 colegas.
- **Briefs:** o plano de fatia vai para `docs/plano/fatia-37-blocos-espinha.md` no início da conversa da F1, com
  arquivos e assinaturas do `03-arquitetura.md` seção 6 e a tabela abaixo de medição.
- **Entrega:** Ctrl+K "Novo sticky/forma/texto"; arrastar, redimensionar, editar; fechar e reabrir mantém tudo;
  `blocos.json` próprio com o main dono.
- **Medição (corrige a lacuna "arraste rápido", pedido 2):** além das metas do arquiteto, medir o arraste de 1 bloco e
  de 20 com 300 e 1000 blocos e 6 terminais (do `pointerdown` ao próximo quadro), e o custo por quadro de
  `requestAnimationFrame`. Meta de partida: arraste de 1 bloco com intervalo p95 abaixo de 17 ms (60 fps) com 300
  blocos; o número final sai da medição e vai a `DECISOES.md` (D82 do rascunho, renumerar).
- **Otimizações previstas antes de medir** (da doc do React Flow): `memo` em todo componente de bloco, `data`
  estável (`juntarComAtuais`), `nodeTypes` fora do componente, nenhum `useNodes()`, posição ao main só ao soltar,
  markdown fora do arraste.
- **Porta de saída:** prova imprime os números e falha acima das metas. Reprovou: plano B (recorte da vista) entra
  antes da F2; se ainda reprovar, pergunta ao Sidney sobre React Flow 13.
- **Pronto quando:** como no `03-arquitetura.md` (F1); `blocos.json` apagado abre vazio; `estado.json` antigo igual.

## F2 · Edição estilo Miro, fim da nota, tecla V, fontes

- **Time:** `ux-ui-designer` (Opus: só barra da seleção e mostruário de fontes, a partir do protótipo aprovado) →
  `dev-product-builder` → `qa-engineer`. 3 colegas.
- **Entrega:** 7 formas, 10 cores, barra da seleção (com fonte), Delete só em blocos, copiar/colar/duplicar,
  Ctrl+Z/Y, notas viram blocos de texto (sai "+ Nota" e "➤ Mandar"), **tecla V** alterna seta e mãozinha, 8 fontes.
- **V (pedido 1):** só vale com o foco na lousa; prova automática de que digitar "v" no terminal escreve "v" e em
  bloco em edição escreve "v".
- **Fontes (pedido 3), passos:** (1) mostruário numa única tela com as candidatas, o Sidney escolhe 7; (2) conferir
  licença de cada família e levar o `OFL.txt` junto; (3) `.woff2` latino no app, nunca CDN; (4) lista fechada como
  `z.enum` no main; (5) esperar a fonte carregar antes de medir o texto do bloco (`document.fonts.ready`) para o
  bloco não pular de tamanho. Candidatas a mostrar: uma de leitura limpa (Inter), uma com serifa (Lora), uma de
  título (Oswald), uma monoespaçada (JetBrains Mono), uma manuscrita (Caveat), uma condensada, uma arredondada
  (Nunito); licença de cada uma a confirmar na etapa 2, nenhuma está confirmada ainda.
- **Pronto quando:** como no `03-arquitetura.md` (F2) mais as provas de V e de fonte (bloco muda de fonte, reabre
  igual, enum recusa valor fora da lista).
- **Aceite do Sidney:** escolha das fontes (pergunta dele, uma vez).

## F3 · Conectores e frames

- **Time:** `dev-product-builder` → `qa-engineer`. Medição da F1 repetida com 250 conectores.
- **Pronto quando:** como no `03-arquitetura.md` (F3); prova `juntar-time` verde; arraste de frame sem queda
  acima da meta da F1.

## F4 · Bloco → agente

- **Time:** `dev-product-builder` → `security-reviewer` (**agent**, antes do commit) → `qa-engineer`.
- **Entrega:** "Mandar ao agente" com a seleção, "Abrir agente" num bloco (janela com conta e pasta sugeridas).
- **Verificações que o discovery deixou em aberto:** colagem de 12 mil letras no Claude real e no Codex real;
  texto com `ESC` já limpo pela D73. Se uma das duas falhar, baixar o teto e registrar o número.
- **Pronto quando:** como no `03-arquitetura.md` (F4); `contrato-claude` verde.

## F5 · 12 templates

- **Time:** `ux-ui-designer` → `dev-product-builder` → `qa-engineer`. O protótipo e o `04-experiencia.md` são a base.
- **Pronto quando:** como no `03-arquitetura.md` (F5); teste que nenhum template tem texto dirigido ao agente.

## F6 · Agente escreve e cria esquemas (MCP, só Claude)

- **Time:** `system-architect` → `dev-product-builder` → `security-reviewer` (**agent**) →
  `test-coverage-auditor` (**agent**). 4 colegas, o limite.
- **Entrega:** ler o que está ligado a ele; criar um **frame novo ligado ao quadro dele** e montar o esquema com
  o vocabulário da tela (formas, cores nomeadas, fontes, templates), tudo num lote desfazível.
- **Medição de risco:** pedido real ("monte um fluxo de onboarding") e contar blocos fora de lugar ou sobrepostos;
  resultado vai ao diário.
- **Pronto quando:** como no `03-arquitetura.md` (F6) mais o teste de criar esquema do zero dentro do frame.
- **Porta:** só começa se a F4 virar uso real.

---

## Versões (pedido do Sidney, 06/12)

Em vez de uma versão só no fim, três: cada uma entrega uma parte que funciona sozinha, o Sidney usa e passa o aceite,
e só então sai a seguinte. As fatias já estavam prontas na branch `lousa/claude-49`; o main avança até o fim de cada
parte (avanço rápido, sem reescrever a história).

| Versão | O que leva | Corte na branch | Aceite |
|---|---|---|---|
| 0.4.18 (MVP) | A34, A35, D76, anel do contexto, F1 a F4: blocos, edição, conectores, frames e bloco → agente | `a2172b7` (T40.5) | 141 a 146, 150 a 153 |
| 0.4.19 | F5: os 12 templates e as perguntas prontas no "Mandar ao agente"; barra de ferramentas vertical e anel com a parte fixa (A36), pedidos em 07/12 | `c25c980` | 147 a 149, 153 a 155 |
| 0.4.20 | F6: o agente lê e desenha na lousa por MCP, também no frame vazio do usuário (D81) | `0e70398` | novo item da F6 |

Por que o MVP não é menor:
- **Só a F1 não serve:** sem a F2 não há apagar, desfazer nem cor; o bloco ficaria pela metade.
- **F1 a F3 seriam uma perda:** a F2 transforma as notas em blocos e tira o "mandar a nota ao terminal". Esse
  caminho só volta com a F4 ("Mandar ao agente"). Soltar antes da F4 tiraria uma função que o Sidney já tinha.
- **F3 não dá para separar sem reescrever:** conectores e frames vêm antes da F4 na branch. Tirar a F3 exigiria
  refazer a ordem dos commits. O ganho seria pequeno e o risco, alto.

Isto também conserta a porta da F6 ("só começa se a F4 virar uso real"). A F6 foi construída antes de a F4 ser
usada. Agora ela só sai depois do aceite da F4 e da F5.

## Renumeração e documentação

- Decisões do rascunho (D73 a D82 do arquiteto) viram a partir da **D75** (D73 e D74 já existem). Cada fatia grava a
  sua e o nome da prova nova em `provas/README.md`.
- Cada fatia atualiza: diário do mês, `docs/ESTADO.md` (só se a próxima tarefa mudou), roteiro de aceite, e
  `docs/CODEBASE_MAP.md` ao fim da F2 e da F6 (skill `cartografo`, mudança grande de estrutura).

## Riscos que o líder vigia

1. Arrastar não ser tão rápido quanto o protótipo (HTML puro, 15 elementos): só a F1 diz.
2. `Lousa.tsx` e `useLigacoes.ts` passarem de 350 linhas.
3. V ou Delete roubarem teclas do terminal.
4. Fonte com licença que não permite embutir.
5. F6 depender de contrato do Claude Code que muda a cada versão (rodar `contrato-claude` a cada atualização).
6. Escopo crescer: o que não está acima vai para F7 ou para `ESTACIONAMENTO.md`.
