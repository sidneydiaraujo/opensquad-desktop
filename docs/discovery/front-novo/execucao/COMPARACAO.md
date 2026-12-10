# Comparação final: app × protótipo (F19, 10/12/2026)

Fotos do app: `node provas/rodar.mjs front-fotos` e `front-fotos escuro` (14 fotos cada, janela de 1384×861) no
`494506e`. Referências: `proposta-c/referencias/`. A conferência foto a foto foi feita em cada pedido (histórico do
`PROGRESSO.md`); aqui fica o resumo do conjunto e o que segue diferente. Cada desvio tem o porquê em "Desvios da
referência" do `PROGRESSO.md`.

**Limite desta comparação:** a foto pega estrutura, cor e alinhamento. Não pega animação (luvinha, brilho de quem
trabalha, o sumiço da página do site no arraste), sensação do arraste nem nitidez da letra. Isso fica para o roteiro
de aceite (itens 162 a 182 de `docs/aceite/roteiro.md`). A página dos sites (quadro de Chat de IA) é nativa e não
entra em nenhuma foto.

| Foto do app | Referência | Bate | Diferente (e por quê) |
|---|---|---|---|
| 1-lousa | `inicio.png` | Topo em três ilhas, barra vertical com 2 grupos, zoom com %, cartão "Mapa", aba da conta em cima do quadro, fundo pontilhado, tom do papel | A ilha do meio só mostra as letras das contas quando não há uso nem estado (some o contador); sem a barra de "Cena" (é do protótipo, não do app); a luva do topo é a 3D da F17 |
| 2-lateral | `gaveta-arquivos.png` | Gaveta flutuante por cima da lousa, árvore com bolinha de escrita | Sem o selo "novo"; raiz do repositório visível; botão "Recolher" a mais (F8a) |
| 3-paleta | `paleta.png` | Véu, campo grande, grupos Comandos/Quadros/Arquivos | Os grupos vêm na ordem do melhor resultado; atalhos só no rodapé (F12) |
| 4-novo-quadro | `novo.png` | Três passos (Conta, Pasta, Tipo), cartões, rodapé "Enter abre · Esc cancela", botão de destaque | A mais: abas "Terminal de IA / Chat de IA" (CG-D2) e o cartão largo do Kanban; "Em um ramo" apagado fora de repositório git; abre no centro |
| 5-leitor | `leitor.png` | Cabeçalho, corpo formatado | Caminho embaixo do nome; "Abrir fora" e "Mostrar na pasta" em ícones (F11) |
| 6-quadro-ampliado | `ampliado.png` | O quadro cresce (sem zoom na lousa), véu em volta | Com gaveta aberta começa depois dela; o "+" de abrir ao lado some (F6a, F8c) |
| 7-ilha | `ilha.png` | Painel da ilha com contas e uso | Sem dado de uso mostra só as letras (F7) |
| 8-gaveta-quadros | `gaveta-quadros.png` | Lista por projeto, estado de cada quadro | Repositório compartilhado só leitura; "1 ramo" fixo (F8b) |
| 9-gaveta-historico | `gaveta-historico.png` | Lista de conversas | Sem Hoje/Ontem e sem "Retomar" (F8a) |
| 10-varios | `varios.png` | Vários ampliados lado a lado | Botão ★ a mais na barra de envio (F6a) |
| 11 a 14-ajustes | `ajustes*.png` | Janela com busca e seções, Contas em cartões, Terminal e Agentes | Uma seção por vez; itens que o app não tem ficaram fora (F9a, F9b) |
| escuro, todas | `tema-escuro*.png` | Paleta escura do contrato, contrastes ≥ 4,5:1 (teste), terminal escuro | `--tinta-3` escuro quase igual a `--tinta-2` (F1) |

## Achados desta conferência

1. **Foto e prova dependem do PC.** Com o `opencode` no PATH, a conta padrão "OpenCode" aparece também nas provas
   (Novo quadro com 3 contas, ilha com 3 letras). Não quebra nenhuma prova, mas a foto muda de PC para PC.
2. **Aviso da lousa sob a ilha do meio.** O aviso "Vista "foco" guardada" nasce no centro do topo e fica meio
   coberto pela ilha das contas (foto `1-guardou` da prova `vistas`). **Corrigido depois da F19:** o aviso e a faixa
   de erro da lousa descem para 66 px, abaixo das ilhas, na altura da pilha de avisos.
3. **Provas com arraste sintético.** Seis movimentos de mouse mandados de uma vez, sem pausa, já falhavam às vezes
   no código do pedido 6 (`c689833` e `ecf1a4b`: 80 px numa rodada, 0 px em outra). No código atual falham sempre (0 px em 6 de 6). Com
   movimentos espaçados de 30 ms, como os de uma mão, o mesmo quadro anda 160 px pelo título e 200 px pelo
   cabeçalho. `vistas` e `frames` passaram a arrastar assim.
