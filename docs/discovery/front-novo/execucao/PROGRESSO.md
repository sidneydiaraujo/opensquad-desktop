# Progresso do front novo (Proposta C)

Memória entre os pedidos. Cada pedido ("segue a próxima fatia") começa lendo este arquivo e termina
atualizando ele (passo a passo em `roteiro-da-vez.md`).

- **Próximo pedido:** 2 (F1 ∥ F3 ∥ F4)
- **Branch:** `main`, commits locais (sem push)

## Fatias

| Fatia | Estado | Commit | Observação |
|---|---|---|---|
| F0 Fundação | feita | 98632bb | D84–D89, `front-fotos`, `CORRESPONDENCIA.md`, fotos do antes em `antes/` |
| F1 Temas por contrato | a fazer | | pode virar F1a/F1b |
| F2 Cor de destaque | a fazer | | |
| F3 Ícones próprios | a fazer | | |
| F4 Dividir o quadro | a fazer | | |
| F5 Quadro no desenho da B | a fazer | | |
| F6 Estados do quadro | a fazer | | |
| F7 Ilha no topo | a fazer | | |
| F8 Barra vertical e gavetas | a fazer | | |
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

## Bloqueios

(Comando, saída e o que foi tentado. O mesmo erro duas vezes na mesma fatia vira bloqueio.)

## Histórico dos pedidos

| Pedido | Data | Fatias | Resultado |
|---|---|---|---|
| 1 | 08/12/2026 | F0 | feita; fotos do antes em `antes/`; 5 dúvidas no fim de `CORRESPONDENCIA.md` para a F1 |
