# Fatia 44 · Melhorias vistas no uso da 0.5.0

Pedido do Sidney em 11/12/2026, depois de testar a 0.5.0 no dev ("junte essas melhorias, planeje como ficaria e
implemente"). Antes disso, a 0.4.20 foi isolada: branch `versao/0.4.20` (na tag `v0.4.20`) e o instalador com o hash
em `C:\Users\sidne\pessoal\lousa-ia-versoes\0.4.20\`, fora da limpeza automática do `release/`.

## O que o usuário vê

1. **Ícone novo (D95).** O atalho da área de trabalho, a barra de tarefas, o instalador e a janela passam a mostrar a
   luvinha do app (a mesma da F17, aberta, parada no ângulo de descanso), no lugar do monitor anos 80 da D51. Em
   24 px ou menos entra o desenho simplificado da própria luva (`modeloPara`).
2. **Uso das contas PRO no topo.** A ilha do meio deixa de mostrar a letra de toda conta. Ao lado da ilha dos
   contadores entra uma **tag flutuante** por conta PRO: o ícone do provedor (o Claude, no caso dele) e duas barras
   finas empilhadas, a de cima a sessão (5 h) e a de baixo a semana, nas cores de nível (normal, alerta, perigo).
   Sem legenda fixa: ao passar o mouse aparece "Pessoal · Claude — Sessão 2% · zera em 4h47 / Semana 0% · zera sex
   03:00 · visto agora". O clique abre o mesmo balão da conta de hoje; arrastar para a lousa abre um quadro nela.
3. **"Uso das contas" no painel da ilha só com as PRO.** Conta PRO = conta com dado de limite de uso (sessão ou
   semana) que o Claude mandou (`vistaDoUso` não nulo). Empresa sem uso ainda, OpenCode e Codex somem da coluna.
   Sem nenhuma PRO: "Nenhuma conta PRO em uso".
4. **Novo quadro pela barra da esquerda.** Um botão "Novo quadro" (terminal ou chat) no alto do grupo de
   ferramentas abre a mesma janela do duplo clique, com o quadro nascendo no centro da vista (no lugar livre).
   Dica: "Novo quadro (ou dois cliques na lousa)", para ensinar o atalho.
5. **Alfinete no leitor de arquivos.** No cabeçalho do leitor, ao lado de "Ver código", o alfinete das gavetas.
   Fixo: o leitor fica aberto e a lousa começa depois dele (os quadros não ficam por baixo), como a gaveta fixa; a
   escolha fica guardada neste PC e vale para o próximo arquivo. Solto: flutua por cima da lousa, como hoje.
6. **Apagar vista salva no minimapa.** Cada pílula do cartão "Mapa" ganha um "×" que aparece ao passar o mouse;
   o clique apaga a vista (o mesmo `vistas.remover` do Ctrl+K) com o aviso "Vista X apagada".
7. **Sem o chip da pasta no topo.** A ilha da esquerda fica só com a luvinha e "Mãozinha": com vários terminais
   em pastas diferentes, o chip não dizia nada.

## Regras

- Nenhuma dependência nova. O ícone é gerado por script (o Electron do projeto desenha a luva e tira a foto; o ICO
  é montado com o `zlib` do Node, como o `gerar-icone.mjs` já faz).
- "Conta PRO" é uma função pura com teste (`ehContaPro`), usada pela tag e pelo painel.
- O teto de 350 linhas vale; a tag vira um componente próprio (`TagUsoPro.tsx`).
- A tela continua sem importar Node nem Electron; o alfinete do leitor é estado da tela (localStorage), como o da
  gaveta.

## Tarefas (três frentes, sem arquivo em comum)

- **T44.1 · Ícone** (`scripts/`, `build/`): o gerador desenha a luvinha e grava `build/icon.png` (512) e
  `build/icon.ico` (256, 64, 48, 32, 24, 16). Amostras conferidas em foto.
- **T44.2 · Topo** (`src/renderer/src/topo/`, CSS do topo): tag PRO com as duas barras e a dica, painel só com
  as PRO e sem o chip da pasta.
- **T44.3 · Lousa** (barra da esquerda, minimapa, leitor): botão Novo quadro, "×" das vistas e alfinete do
  leitor.

## Pronto quando

`npm run check` verde, `npm run smoke` verde, as provas `ferramentas`, `minimapa`, `vistas`, `lateral`,
`front-fotos` (claro e escuro) e `uso` ok, fotos conferidas, e os itens de aceite 185 a 191 no roteiro.
