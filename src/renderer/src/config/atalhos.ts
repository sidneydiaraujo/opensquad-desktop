// Lista unica dos atalhos que o app tem de verdade (F9a). Nao ha lista central no codigo: cada tecla vive onde
// age. A origem de cada uma esta no comentario; mudou la, mude aqui.

export interface Atalho {
  nome: string
  /** Cada item e uma tecla; "/" entre elas separa alternativas (`V / Espaco`). */
  teclas: string[]
}

/** Os da lousa de planejamento, em grupos: a janela do "?" os mostra assim (Fatia 53). */
export const ATALHOS_PLANEJAR: ReadonlyArray<{ titulo: string; atalhos: Atalho[] }> = [
  {
    titulo: 'Criar',
    // lousa/teclasLousa.ts, lousa/esquema/useTeclasEsquema.ts e blocos/BlocoNode.tsx (dentro do campo)
    atalhos: [
      { nome: 'Sticky', teclas: ['N'] },
      { nome: 'Texto', teclas: ['T'] },
      { nome: 'Forma', teclas: ['S'] },
      { nome: 'Seta', teclas: ['L'] },
      { nome: 'Frame', teclas: ['F'] },
      { nome: 'Próximo bloco, já ligado', teclas: ['Tab'] },
      { nome: 'Outro no mesmo nível', teclas: ['Enter'] },
      { nome: 'Lista copiada vira blocos', teclas: ['Ctrl', 'V'] },
    ],
  },
  {
    titulo: 'Arrumar',
    atalhos: [
      { nome: 'Copiar, colar e duplicar blocos', teclas: ['Ctrl', 'C', '/', 'V', '/', 'D'] },
      { nome: 'Copiar e colar o visual', teclas: ['Ctrl', 'Alt', 'C', '/', 'V'] },
      { nome: 'Agrupar', teclas: ['Ctrl', 'G'] },
      { nome: 'Desagrupar', teclas: ['Ctrl', 'Shift', 'G'] },
      { nome: 'Travar ou destravar', teclas: ['Ctrl', 'Shift', 'L'] },
      { nome: 'Negrito', teclas: ['Ctrl', 'B'] },
      { nome: 'Apagar o bloco selecionado', teclas: ['Delete'] },
      { nome: 'Desfazer', teclas: ['Ctrl', 'Z'] },
      { nome: 'Refazer', teclas: ['Ctrl', 'Y'] },
    ],
  },
  {
    titulo: 'Andar e ver',
    atalhos: [
      { nome: 'Alternar Selecionar / Mão', teclas: ['V'] },
      { nome: 'Escolher todos os blocos', teclas: ['Ctrl', 'A'] },
      { nome: 'Ir ao bloco ao lado', teclas: ['Ctrl', '← ↑ ↓ →'] },
      { nome: 'Procurar na lousa', teclas: ['Ctrl', 'F'] },
      { nome: 'Arrastar sem grudar nas guias', teclas: ['Alt'] },
      { nome: 'Esta lista de atalhos', teclas: ['?'] },
    ],
  },
]

export const ATALHOS: Atalho[] = [
  // paleta/usePaleta.ts
  { nome: 'Buscar e comandar', teclas: ['Ctrl', 'K'] },
  // App.tsx (esta janela)
  { nome: 'Configurações', teclas: ['Ctrl', ','] },
  // componentes/teclas.ts
  { nome: 'Buscar no terminal', teclas: ['Ctrl', 'F'] },
  { nome: 'Copiar no terminal (com seleção)', teclas: ['Ctrl', 'C'] },
  { nome: 'Colar no terminal (texto ou print)', teclas: ['Ctrl', 'V'] },
  { nome: 'Copiar e colar sempre', teclas: ['Ctrl', 'Shift', 'C', '/', 'V'] },
  // componentes/Terminal.tsx (Ctrl + roda)
  { nome: 'Tamanho da letra de um quadro', teclas: ['Ctrl', 'Roda'] },
  // lousa/CabecalhoQuadro.tsx
  { nome: 'Selecionar vários quadros', teclas: ['Ctrl', 'Clique'] },
  // useFecharFora e janelas
  { nome: 'Fechar janela ou menu', teclas: ['Esc'] },
  ...ATALHOS_PLANEJAR.flatMap((g) => g.atalhos),
]
