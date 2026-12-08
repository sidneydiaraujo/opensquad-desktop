# Proposta C: lousa clara com a luvinha

Protótipo estático (`index.html`, sem dependências). Abra direto no navegador ou com
`python -m http.server` nesta pasta.

## Decisões (08/12/2026)

- **Logo:** uma luvinha branca de 5 dedos, com contorno preto (#16171A) e sombra suave. Não usa a cor de
  destaque: ela é sempre branca.
  - **Aberta e girando** enquanto algum terminal está acordado: dá uma volta em 3D a cada 7 s e fica parada
    no resto do tempo (sobe um pouco ao girar). É um modelo 3D de verdade em `luva3d.js`: palma em placa
    com espessura e cinco dedos roliços (cápsulas), projetados em perspectiva e redesenhados em vetor (SVG) a
    cada quadro, com luz fixa e sombra no chão. Por isso não serrilha nem mostra "fatias" de lado, como a
    versão antiga de 4 camadas em CSS. Pose de descanso em três quartos, sem punho.
  - Em 24 px ou menos os dedos abrem mais e engrossam (tamanho óptico); em 16 px não gira.
  - **Fechada** quando todos os terminais dormem: não gira, só "respira" devagar.
  - Com `prefers-reduced-motion`, nada se mexe.
- **Tema:** o claro é o padrão. O escuro fica em Ajustes > Aparência. A Galáxia saiu.
- **Cor de destaque:** turquesa é o padrão (#0E8F9B no claro, #2CC5D2 no escuro). Em Ajustes dá para trocar
  por azul, roxo, rosa, verde ou grafite. Ela vale para os botões, a ferramenta ativa e o foco. As cores de
  estado (trabalhando, esperando, pronto) são fixas.
- **Fundo:** pontilhado simples, sem galáxia.
- **Ícones:** Lucide, desenhados à mão no sprite.
- **Quadros:** o quadro do Designer B ficou sem fita.

## Estados para abrir pela URL

| Endereço | Mostra |
|---|---|
| `index.html` | Lousa no tema claro, turquesa, terminais ativos |
| `#tema=escuro` | Tema escuro |
| `#cor=roxo` (ou azul, rosa, verde, grafite) | Outra cor de destaque |
| `#dormindo` | Todos os terminais dormindo, com a luva fechada no topo. A pergunta do Designer B some até ele acordar |
| `#marca` | Folha da luvinha: aberta, fechada e tamanhos |
| `#cena=time` / `plano` / `vazia` | Time de agentes, lousa de planejamento, lousa vazia |
| `#ajustes` (ou `=aparencia`, `contas`, `terminal`, `agentes`, `atalhos`, `atualizacao`) | Configurações, numa seção |
| `#ilha`, `#prontos`, `#avisos`, `#atualizacao` | Ilha aberta, fila de prontos, avisos, versão nova |
| `#gaveta=quadros` / `historico` / `arquivos`, `#leitor` | Gavetas e o leitor de markdown |
| `#paleta`, `#novo`, `#novo&pastaampla`, `#colegas`, `#conta`, `#templates` | Ctrl+K e janelas de criar |
| `#juntar`, `#celular` | Juntar a cópia e abrir no celular |
| `#ampliado`, `#varios`, `#aolado`, `#buscaterm`, `#papel`, `#fechar` | Estados do quadro |
| `#conector` | Menu da linha (vai para o plano) |
| `#carregando` | Abertura do app |

Dá para combinar os estados: `#tema=escuro&dormindo`. O seletor "Mostrar…" também abre combinações, como "novo + pasta ampla". Para ver o que veio da A e do 0.4.20, leia `MATRIZ.md`.

Para abrir: `python -m http.server 8766 --bind 127.0.0.1` nesta pasta e depois `http://127.0.0.1:8766/`.
São quatro arquivos: `index.html`, `estilo.css`, `app.js` (estados e cliques) e `luva3d.js` (a luvinha).

A barra "Só no protótipo" (embaixo, no centro) existe só para a demonstração e não vai para o app.

## Pontos fracos conhecidos

- No tema escuro, o contorno preto some no fundo. A luva continua legível pelo branco, mas perde o traço.
- A fechada ainda é o desenho antigo (punho, contorno mais grosso): não combina 100% com a aberta 3D.
- Em 16 px, a luva (aberta ou fechada) fica pouco clara. Para o ícone do Windows, vale desenhar uma versão própria.
- Uma luva branca de desenho animado lembra a tradição dos personagens "rubber hose". O desenho é próprio,
  mas convém checar a semelhança com marcas registradas antes de lançar.
