# Lentidão do Mãozinha: cenário de 20/12/2026 (para a próxima leva)

Pedido do Sidney: "performance do mãozinha está muito ruim". Ele quer uma solução definitiva, não um remendo.
Este arquivo guarda o que ele viu, o PC dele e as primeiras pistas. Nada foi mudado no código ainda.

## O que acontece (palavras do Sidney)

1. **Tela branca:** depois de muitos cliques, a tela do Mãozinha fica branca e o Windows mostra que espera o app responder.
2. **Mão de agarrar lenta:** ao trocar da seta para a mão (para arrastar a lousa), a mão demora muito a aparecer.
3. **Arquivo citado no terminal demora (anotado em 22/12):** quando o agente lista arquivos (ex.: "Os arquivos estão em
   C:\...\docs:" e, abaixo, só os nomes `- NOME.md`), demora muito até o nome virar clicável e o arquivo abrir.

## O PC (medido em 20/12, com o Mãozinha 0.5.9 instalado e aberto)

| Item | Valor |
|---|---|
| Processador | Intel Core i7-1255U (notebook de baixo consumo, 10 núcleos e 12 threads) |
| Memória | 23,7 GB no total, 8,7 GB livres na medição |
| Placa de vídeo | Só a integrada: Intel Iris Xe (driver 32.0.101.7088) |
| Telas | Duas, de tamanhos diferentes: 1920x1080 (principal) e 1366x768 |
| Windows | 11 Home 10.0.26300; ligado sem reiniciar desde 12/11 (mais de um mês) |
| Energia | Na tomada, bateria em 100% |
| Junto no PC | Chrome (cerca de 1 GB nos dois processos maiores), Docker Desktop, Logi Options+, 6 `claude.exe`, 2 `codex.exe` e 2 `node.exe` |

## O Mãozinha nesse momento

| Item | Valor |
|---|---|
| Lousa | 5 quadros de agente (1 dormindo), 4 vistas, 0 notas, 0 sites, 0 ligações; 34 repositórios salvos |
| Terminais abertos | 4 (cada um é um PowerShell com o agente dentro) |
| Aberto havia | cerca de 47 h (desde 18/12, 21:14) |
| Memória | tela 172 MB, GPU 167 MB, main 117 MB (pouco) |
| CPU gasta desde que abriu | tela ~21.900 s, GPU ~18.900 s, main ~8.700 s |
| CPU parado (15 s sem mexer) | main 4% de um núcleo, tela 0,5%, GPU 0,1% |
| Log | sem erro de travamento; só avisos comuns ("terminou", "dormiu") e 4 canais que falharam por repositório ou arquivo que sumiu |

Leitura: a lousa é **pequena** (5 quadros), então a lentidão não vem da quantidade de coisas. Parado, o app quase não gasta.
Mas a tela e a GPU somam umas 11 horas de CPU em 47 horas: o custo aparece quando ele **usa** (clica, arrasta, dá zoom).
O main gasta 4% mesmo parado, sinal de leitura periódica (vigias de agente, kanban ao vivo, uso), que vale medir.

## Primeiras pistas (não confirmadas; conferir antes de mexer)

1. **Cada terminal tem um WebGL próprio** (`src/renderer/src/componentes/desenhista.ts`) numa GPU integrada, com
   histórico de 10.000 linhas por terminal (`Terminal.tsx`, `HISTORICO`). Ao mover ou dar zoom na lousa, todos se redesenham.
2. **Trocar seta e mão muda o estado da lousa inteira** (`modoLousa.ts`, `propsDoModo`): se isso redesenha todos os
   quadros (com os terminais), explica a mão demorar. Medir com o Profiler do React quantos componentes renderizam na troca.
3. **Tela branca = a tela travou** (o processo da tela ficou ocupado demais para pintar). Pode ser trabalho síncrono
   acumulado por clique (renderização em cascata) ou muitas mensagens do main de uma vez. Medir com uma gravação de
   desempenho do DevTools no momento do clique repetido.
4. **Duas telas com tamanhos diferentes** podem forçar o Chromium a refazer as texturas ao mudar a janela de tela.
5. **PC ligado há mais de um mês** com Chrome e Docker abertos: descartar com um teste depois de reiniciar, para separar o
   que é do Mãozinha do que é do PC.

## Como analisar (para a solução definitiva)

- Reproduzir com a prova `node provas/rodar.mjs desempenho` e criar um cenário com 5 quadros de agente vivos,
  medindo o tempo da troca seta/mão e de 30 cliques seguidos.
- Gravar o desempenho no DevTools da tela durante os dois casos e anotar o que ocupa o tempo.
- Só depois decidir a solução (exemplos: não redesenhar os quadros na troca de modo, pausar o desenho dos terminais
  fora da vista ou durante o arraste, dividir o WebGL, reduzir as leituras periódicas do main).

## Pista forte do caso 3 (lida no código em 22/12; ainda não medida)

Para sublinhar um nome de arquivo, a tela pergunta ao main se ele existe (`links.ts`, `paraXterm` → `arquivos:resolver`).
Se o nome não é um caminho da pasta do quadro (caso do print: só o nome, e a pasta citada em outra linha), o main
`resolver` (`src/main/arquivos/servico.ts`) chama `acharUnicoPeloFim` (`src/main/arquivos/busca.ts`), que **varre a pasta
inteira com `readdirSync` (síncrono), até 20.000 itens, no processo main**. Isso acontece para cada nome, a cada linha
que o mouse passa, sem guardar o resultado. Enquanto varre, o main não responde a mais nada: também pode ser a causa
da **tela branca** (caso 1), porque a janela espera o main. Em pasta grande (ou em quadro aberto numa pasta ampla) piora.

Caminhos para a solução definitiva (decidir depois de medir): fazer a busca fora do main ou assíncrona, guardar o
resultado por nome até a pasta mudar (a vigia de arquivos já avisa), aproveitar a pasta citada na linha anterior, e
não perguntar de novo a cada movimento do mouse.

## Resultado (23/12/2026, D104)

A pista do caso 3 foi medida e corrigida. Cada nome de arquivo citado fazia o main ler a pasta inteira de uma vez, com a
janela parada: 336 ms por nome na `lousa-ia` e 1.197 ms na `pessoal`. Com a lista de arquivos guardada e lida sem
bloquear, a maior parada caiu para 9 ms e 45 ms.

| Queixa | Depois da correção | Quanto dá para confiar |
|---|---|---|
| Clique em link falhando | 20 de 20 cliques com a tela redesenhada a cada 50 ms | Medido na janela de prova |
| Tela branca com muitos cliques | A causa mais forte saiu | Pela leitura do código e pelas medições; **a tela branca em si não foi reproduzida** |
| Seta para mão demorando | 10 ms com 6 quadros trabalhando | Medido, mas sem a placa de vídeo: a janela de prova fica escondida |

Se a tela branca voltar, o registro do dia agora diz o que segurou o app por 200 ms ou mais (`travadas.ts`). Não foram
medidos: o PC com duas telas de tamanhos diferentes e o PC ligado há mais de um mês.
