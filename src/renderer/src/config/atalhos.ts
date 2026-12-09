// Lista unica dos atalhos que o app tem de verdade (F9a). Nao ha lista central no codigo: cada tecla vive onde
// age. A origem de cada uma esta no comentario; mudou la, mude aqui.

export interface Atalho {
  nome: string
  /** Cada item e uma tecla; "/" entre elas separa alternativas (`V / Espaco`). */
  teclas: string[]
}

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
  // lousa/teclasLousa.ts
  { nome: 'Alternar Selecionar / Mão', teclas: ['V'] },
  { nome: 'Desfazer', teclas: ['Ctrl', 'Z'] },
  { nome: 'Refazer', teclas: ['Ctrl', 'Y'] },
  { nome: 'Copiar, colar e duplicar blocos', teclas: ['Ctrl', 'C', '/', 'V', '/', 'D'] },
  { nome: 'Apagar o bloco selecionado', teclas: ['Delete'] },
  // lousa/CabecalhoQuadro.tsx
  { nome: 'Selecionar vários quadros', teclas: ['Ctrl', 'Clique'] },
  // useFecharFora e janelas
  { nome: 'Fechar janela ou menu', teclas: ['Esc'] },
]
