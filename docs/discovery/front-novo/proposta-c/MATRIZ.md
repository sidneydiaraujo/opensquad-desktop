# Matriz: da Proposta A (e do 0.4.20) para a C

Feita em 08/12/2026, antes de consolidar o protótipo. Regra: tudo o que a A tinha e o Sidney **não rejeitou** entra
na C com o desenho da B (quadro sem fita, aba da conta, faixa de estado, respostas rápidas) e com as decisões
recentes (tema claro como padrão, turquesa mais 6 cores, fundo pontilhado, ícones no traço do Lucide, luvinha 3D).
O que ficou de fora tem o motivo ao lado. O endereço diz onde ver cada item no protótipo.

## 1. Itens da Proposta A

| Item da A | Na C | Onde ver |
|---|---|---|
| Ilha no topo (contadores + cota; aberta com Esperando, Trabalhando, Prontos e Uso) | Mantido | `#ilha` |
| Uma informação aparece uma vez só | Mantido. O dock saiu justamente por repetir a ilha | — |
| Barra vertical à esquerda (modo, criar, templates, desfazer) | Mantido. As listas (quadros, histórico, arquivos) subiram para o topo dela | qualquer cena |
| Zoom embaixo à esquerda, minimapa embaixo à direita e minimizável | Mantido. O minimapa ganhou as abas das vistas (Time, Plano, +) | `#cena=time` |
| Gaveta alta por cima da lousa, sem empurrar | Mantido | `#gaveta=quadros`, `=historico`, `=arquivos` |
| Leitor de markdown largo | Mantido, ao lado da gaveta de arquivos | `#leitor` |
| Sem "Novo quadro" fixo; duplo clique, Ctrl+K ou lousa vazia | Mantido | `#cena=vazia`, `#paleta` |
| Cabeçalho do quadro: nome, papel, pasta, ações em ícone | Mantido, no desenho da B (aba da conta fora do quadro, sem fita) | `#cena=time` |
| Chips: estado em texto, modelo com esforço em barrinhas, time, anel de contexto | Mantido. O estado virou a faixa colorida da B | `#cena=time` |
| Mensagens prontas no rodapé | Mantido como as respostas rápidas da B | `#cena=time` |
| Fechar segurando (0,7 s) | Mantido, com torrada "Quadro fechado · Desfazer" | botão × de um quadro |
| Quadro dormindo borrado, com "Acordar" | Mantido | quadro Revisor, `#dormindo` |
| Configurações com navegação própria e busca | Mantido (Aparência, Contas, Terminal, Agentes, Atalhos, Atualização) | `#ajustes`, `#ajustes=contas`… |
| Prévia ao vivo da letra e das cores do terminal | Mantido | `#ajustes=terminal` |
| Lousa vazia com "Por onde começamos?" e cartões | Mantido. A marca em órbita virou a luvinha | `#cena=vazia` |
| Pedido de colegas | Mantido (janela "Claude 51 quer criar 3 colegas") | `#colegas` |
| Paleta Ctrl+K com comandos, quadros e arquivos | Mantido | `#paleta` |
| Janelas: novo quadro, juntar cópia (diff), celular (QR) | Mantido | `#novo`, `#juntar`, `#celular` |
| Linha de repasse tracejada com rótulo | Mantido | `#cena=time` |
| Frame "Tarefas" (Kanban) ligado ao líder | Mantido, com o arquivo KANBAN.md na linha | `#cena=plano` |
| Frame desenhado pelo agente, com selo de autoria | Mantido ("criado pelo Arquiteto") | `#cena=plano` |
| Barra da seleção + "Mandar para…" com perguntas prontas | Mantido. Corrigi os dois furos que a própria A apontou: a barra não cobre mais o título do frame e o popover não tapa a seleção | `#cena=plano` |
| Menu da linha (tipo, traço, ponta, cor) | Era só "estado parado" na A. Agora existe | `#conector` |
| Painel de templates com categorias | Mantido, como janela | `#templates` |
| Aviso "Arquiteto criou 7 blocos · Desfazer" | Mantido | `#cena=plano` |
| Abertura do app | Mantido. O cristal virou a luvinha | `#carregando` |
| Aviso de versão nova | Mantido | `#atualizacao` |
| Cores de bloco por tema | Mantido nas cores do menu da linha e dos blocos; ver "fraco" abaixo | `#conector` |
| **Dock com um orbe por agente** | **Fora.** Repetia a ilha (a própria A admitiu) | — |
| **Trilho de listas no topo, ao lado da marca** | **Fora.** As listas ficaram na barra vertical, junto das ferramentas | — |
| **Orbes com gesto da mão e cristal coral** | **Fora.** O Sidney rejeitou o logo e os ícones da A; o estado agora é a faixa da B, com texto | — |
| **Tema Galáxia (céu, nebulosa, parallax)** | **Fora** por decisão do Sidney ("sem galáxia"). Folha virou o claro e Grafite virou o escuro | — |
| **Inclinação 3D no hover e ao arrastar** | **Fora.** Borrava o texto do terminal e não tinha pedido do Sidney. O único 3D é a luvinha | — |
| **Uma cor de destaque fixa por tema** | **Trocado** por turquesa como padrão + 6 cores nos Ajustes | `#cor=roxo` |
| **Prévia 3D de cada tema nos Ajustes** | **Trocado** por um segmentado Claro/Escuro (só sobraram 2 temas) | `#ajustes` |

## 2. O que o 0.4.20 tem e precisava estar na C

Conferido contra a lista de provas do app (`provas/README.md` e `provas/cenarios/`).

| Do app | Na C |
|---|---|
| Contas lado a lado, selo da conta, uso e volta da cota | Aba da conta no quadro, barras de uso no topo, `#ajustes=contas` |
| Conta Git por conta (git-conta) | Linha "Git da conta" em `#ajustes=contas` |
| Repositório compartilhado entre contas (aviso ao mexer no mesmo arquivo) | Chave em `#ajustes=contas` |
| Modelo e esforço ao vivo | Chip do modelo com barrinhas |
| Anel de contexto com limiares 40/70/85/92 e compactar sozinho | Anel no quadro e `#ajustes=agentes` |
| Papel do quadro editável | `#papel` |
| Ampliar, vários selecionados, abrir ao lado | `#ampliado`, `#varios`, `#aolado` |
| Buscar no terminal (Ctrl+F) | `#buscaterm` |
| Colagem longa, copiar ao selecionar, tamanho da letra | `#ajustes=terminal` |
| Prontos e avisos | `#prontos`, `#avisos` |
| Hibernar | `#dormindo` |
| Fantasma ao lado do bloco ("clique cria um igual, já ligado", D83) | `#cena=plano` |
| Vistas (Time, Plano) | Abas no minimapa |
| Bolinha piscando na pasta onde o agente escreve (escrevendo) | **Adicionado agora** em `#gaveta=arquivos` |
| Pasta "✦ Livre" da conta (D65) | **Adicionado agora** nos atalhos de pasta do `#novo` |
| Aviso ao abrir agente na pasta do usuário (pasta-ampla) | **Adicionado agora** em `#novo&pastaampla` |

Fica fora de propósito, porque está guardado para depois: a Fatia 43 (posição do texto e escolher a forma antes de
desenhar), as contas grátis (estudo de viabilidade), a Fatia 32 e o R3.13 em diante.

## 3. O que ficou fraco, e o que o Sidney decidiu (08/12/2026)

| # | Ponto | Decisão | Onde ficou |
|---|---|---|---|
| 1 | **Juntar o time** (c1→c2→c3) sem desenho | Não desenhar agora. A função passa a poder ser desligada nos Ajustes | Plano: chave "Juntar o time" em Ajustes → Agentes (fatia do menu de configurações) |
| 2 | **Estado "encerrado"** sem faixa | Fica sem faixa: quando o quadro é encerrado, o agente já arquivou o estado | Nada a fazer |
| 3 | **"T" da barra da seleção** não abre as 8 fontes | Implementar junto com a Fatia 43 (posição do texto e escolher a forma antes de desenhar) | Plano: fatia "Acabamento dos blocos" |
| 4 | **Contraste das cores de bloco** | Medido e aplicado (tabela abaixo) | `estilo.css`, tokens `--b-*` e `--bt-*` |
| 5 | **Pasta ampla** só abria pela URL | Opção "novo + pasta ampla" no seletor "Mostrar…" | `index.html`, `app.js` |
| 6 | **Pergunta do Designer B** visível enquanto dorme | A pergunta e as respostas rápidas somem; no lugar aparece "A pergunta volta quando você acordar o terminal" | `index.html`, `estilo.css` |

### 3.1 Medidas de contraste (ponto 4)

Critérios: texto ≥ 4,5:1 (WCAG 2.2, 1.4.3, nível AA); contorno de forma e anel da amostra ≥ 3:1 contra o papel
e contra o chão (1.4.11, contraste de elementos não textuais); entre cores de fundo, distância CIEDE2000 ≥ 10 para
não parecerem a mesma. Fontes: https://www.w3.org/TR/WCAG22/#contrast-minimum e
https://www.w3.org/TR/WCAG22/#non-text-contrast. A conta foi feita com a fórmula de luminância relativa da própria
WCAG (script em Python, sem biblioteca).

| Medida | Claro | Escuro |
|---|---|---|
| Texto do sticky sobre as 10 cores | 9,1 a 12,7:1 ✅ | 8,0 a 11,0:1 ✅ |
| Contorno da forma (antes: o tom pastel) | era ~1,2:1 ❌; agora 3,4 a 3,5:1 com `--bt-*` ✅ | agora 3,4 a 3,5:1 ✅ (branco 5,7) |
| Vermelho × rosa (ΔE) | 8,6 ❌ → rosa `#F7CFF0`, passou | 8,9 ❌ → rosa `#4D2645`, passou |
| Roxo × azul (ΔE) | 10,7 ✅ | 9,5 ❌ → roxo `#38295A`, passou |
| Ainda perto | ciano × verde 9,5; rosa × roxo 9,2 | ciano × verde 10,4 ✅ |
| Cinza × branco | 5,4 (são os dois neutros; o branco se separa pelo contorno) | 3,2 (idem) |

O que ficou fraco: ciano × verde no claro e rosa × roxo no claro estão logo abaixo de 10. Dá para separar se
incomodar no uso; não mexi para não fugir da paleta aprovada.

Correção encontrada no print: o sticky não tinha fundo (a regra `.blk.sticky` não usava `--c`), e o texto caía
direto na lousa. Agora o fundo é a cor do bloco, e o "fantasma" do clone continua vazado.
