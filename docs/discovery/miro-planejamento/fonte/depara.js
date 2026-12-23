// Funcao do Miro x o que temos. s: igual | parte | falta | melhor | fora. c (certeza sobre o Miro): ajuda = trecho da
// ajuda oficial; comunidade = forum ou site do Miro; aberto = nao achei confirmacao.
export const SITUACAO = { igual: 'Já temos', parte: 'Temos parte', falta: 'Não temos', melhor: 'Fazemos mais', fora: 'Não serve aqui' }
export const CERTEZA = { ajuda: 'Ajuda oficial', comunidade: 'Site ou fórum do Miro', aberto: 'Não confirmei' }
export const DEPARA = [
  ['Setas e linhas', [
    ['Linha reta, curva e em ângulo reto', 'Os três tipos', 'igual', 'ajuda', null],
    ['Soltar a ponta e ligar em outro lugar', 'Religar, prender em um lado, dobrar e deixar solta', 'igual', 'ajuda', null],
    ['Bolinha no lado do bloco cria outro ligado', 'Clique cria igual, arrastar no vazio cria sticky', 'igual', 'ajuda', null],
    ['Pontas diferentes no começo e no fim', 'Uma ponta só, em quatro combinações', 'parte', 'ajuda', 6],
    ['Encaixar uma forma no meio da linha', 'Apagar a seta e ligar duas vezes', 'falta', 'ajuda', 11],
    ['Texto na linha', 'Um texto, em três tamanhos', 'igual', 'ajuda', null],
    ['Shift trava a linha na horizontal ou vertical', 'Não temos; as guias e a seta em ângulo reto cobrem quase tudo', 'falta', 'ajuda', null, 'Pequeno. Junto com a leva das setas, se quiser.'],
    ['Salto onde duas linhas se cruzam', 'Não temos', 'falta', 'ajuda', null, 'Não faria: Organizar reduz os cruzamentos, que são a causa.'],
    ['Aviso de seta repetida', 'Não temos', 'falta', 'aberto', 7],
  ]],
  ['Formas e texto', [
    ['Formas básicas e pacotes extras de diagrama', '16 formas', 'parte', 'ajuda', null, 'As 16 cobrem fluxo e esquema. Pacotes só com um caso concreto.'],
    ['Trocar o tipo mantendo texto e ligações', 'Só troca uma forma por outra', 'parte', 'ajuda', 10],
    ['Letra que se ajusta sozinha, só no sticky', 'Tamanho escolhido à mão, de 10 a 96', 'falta', 'comunidade', 12],
    ['Negrito com Ctrl+B', 'Botão na barra, sem atalho', 'parte', 'ajuda', 5],
    ['Copiar só o visual', 'Pintar vários de uma vez', 'parte', 'aberto', 17],
  ]],
  ['Arrumar o esquema', [
    ['Alinhar e guias ao arrastar', 'Seis alinhamentos, espaçar por igual e guias', 'igual', 'ajuda', null],
    ['Arrumação automática', 'Não temos', 'falta', 'ajuda', 1],
    ['Agrupar com Ctrl+G', 'Só o frame leva os de dentro', 'parte', 'ajuda', 4],
    ['Travar', 'Não temos', 'falta', 'ajuda', 4],
    ['Trazer para a frente e mandar para trás', 'No menu "…"', 'igual', 'ajuda', null],
    ['Grade automática dentro do frame', 'Não temos', 'falta', 'comunidade', null, 'Não faria agora: Organizar e alinhar cobrem.'],
  ]],
  ['Mapa mental', [
    ['Tab cria filho, Enter cria irmão', 'Não temos', 'falta', 'ajuda', 2],
    ['Mapa se rearruma ao crescer', 'Não temos', 'falta', 'ajuda', 1, 'É a opção "Manter organizado", desligada de fábrica.'],
    ['Recolher um ramo e mostrar quantos há dentro', 'Não temos', 'falta', 'ajuda', 13],
  ]],
  ['Ideias em quantidade', [
    ['Um sticky por linha escrita ou por célula colada', 'Colar cria um bloco por vez', 'falta', 'ajuda', 9],
    ['Lista com recuo vira esquema ligado', 'Não temos', 'falta', 'aberto', 9, 'Não achei no Miro. Seria um passo à frente.'],
    ['Etiquetas no sticky, até 8', 'Não temos', 'falta', 'ajuda', 16],
    ['Juntar por cor, etiqueta ou assunto', 'Dá para pedir ao agente ligado à lousa', 'parte', 'comunidade', null, 'Não faria: o agente já faz isso lendo os blocos.'],
  ]],
  ['Achar, apresentar e levar', [
    ['Letras N, T, S, F e L para as ferramentas', 'Só a tecla V', 'falta', 'ajuda', 5],
    ['Procurar na lousa com Ctrl+F', 'Ctrl+K cria e abre, mas não procura em blocos', 'falta', 'ajuda', 15],
    ['Ver tudo com Alt+1', 'Botão ao lado do zoom', 'parte', 'ajuda', 5],
    ['Frame vira imagem ou página de PDF', 'Não temos', 'falta', 'ajuda', 3],
    ['Apresentar frames em tela cheia', 'Não temos', 'falta', 'ajuda', 14],
    ['Modelos prontos', '12 modelos', 'igual', 'comunidade', null],
  ]],
  ['Inteligência artificial', [
    ['IA que cria conteúdo no quadro', 'Seu agente lê o que você ligou, desenha e trabalha no código', 'melhor', 'comunidade', 8, 'É o nosso diferencial. A fraqueza é o desenho sair torto.'],
  ]],
  ['Trabalho em grupo e conteúdo extra', [
    ['Votação, cronômetro e reações', 'Não temos', 'fora', 'ajuda', null, 'Feito para reunião com várias pessoas. A lousa é de uma pessoa e seus agentes.'],
    ['Comentários', 'Mandar os blocos ao agente', 'fora', 'comunidade', null, 'A conversa aqui é com o agente.'],
    ['Arquivos e documentos dentro do quadro', 'Leitor de arquivos e quadro de site, fora dos blocos', 'parte', 'ajuda', null, 'Imagem colada pesa no arquivo da lousa e o agente não lê como texto.'],
  ]],
]
export const FONTES = [
  ['Atalhos', 'https://help.miro.com/hc/en-us/articles/360017731033-Shortcuts-and-hotkeys'],
  ['Linhas de conexão', 'https://help.miro.com/hc/en-us/articles/360017730733-Connection-lines'],
  ['Mapas e diagramas', 'https://help.miro.com/hc/en-us/articles/4403634496402-Miro-for-mapping-diagramming'],
  ['Mapa mental', 'https://help.miro.com/hc/en-us/articles/360017730753-Mind-map'],
  ['Stickies', 'https://help.miro.com/hc/en-us/articles/360017572054-Sticky-notes'],
  ['Organizar o quadro', 'https://help.miro.com/hc/en-us/articles/360017730973-Structuring-board-content'],
  ['Frames', 'https://help.miro.com/hc/en-us/articles/360018261813-Frames'],
  ['Exportar', 'https://help.miro.com/hc/en-us/articles/360017572754-How-to-export-your-board'],
  ['Apresentação', 'https://help.miro.com/hc/en-us/articles/8512850754962-Interactive-Presentation-Mode'],
  ['Pontas de seta (para programadores)', 'https://developers.miro.com/docs/websdk-reference-connector'],
  ['Recolher ramos', 'https://community.miro.com/product-news-31/3-most-voted-community-wish-collapse-and-expand-mind-map-branches-now-live-10379'],
  ['Letra automática', 'https://community.miro.com/ask-the-community-45/edit-text-size-of-multiple-objects-266'],
]
