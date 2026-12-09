# Geometria combinada do pedido 4 (F6a, F6b, F7, F8a, F8b rodam juntos)

Vale para todos os briefs do pedido 4. Cada fatia cuida só da sua parte; este acordo evita que uma pise na outra.

- **Topo (F7):** o `<header className="topo">` deixa de ser faixa e passa a flutuar **por cima** da lousa
  (`position: absolute; top: 0; left: 0; right: 0`, fundo transparente, `pointer-events: none` no header e
  `auto` nas ilhas). São três ilhas de 44 px de altura, a 14 px do topo e das bordas (foto `inicio.png`):
  esquerda (luvinha + "Mãozinha" + chip da pasta), centro (contadores + uso das contas), direita (buscar
  Ctrl K, avisos, atualização, ajustes). A lousa passa a ocupar a janela inteira, de y = 0.
- **Conteúdo à esquerda (F8):** a barra vertical de ferramentas fica em `left: 14px; top: 74px` (60 px de
  topo + 14). A gaveta aberta fica colada nela (`left: 64px; top: 74px; bottom: 62px; width: ~292px`),
  **por cima** da lousa, sem empurrar. O zoom fica embaixo à esquerda (F10, não mexa).
- **Ninguém deste pedido toca** em `App.tsx` nem em `styles.css`, salvo quem o brief manda: só a F7 toca
  `App.tsx` (uma prop para abrir a paleta) e só a F8a toca `styles.css` (a lateral deixa de empurrar a
  lousa). `Lousa.tsx` é só da F6a. `quadro-estados.css` é só da F6a.
