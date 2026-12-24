// Conjunto unico de icones da tela: desenho no padrao Lucide (24x24, traco 1,75, sem preenchimento salvo onde
// o proprio desenho pede), escritos como dados para o <Icone> montar com elementos React (sem innerHTML).
// Os nomes sao os ids do prototipo sem o "i-" (docs/discovery/front-novo/proposta-c/index.html). Os da secao
// "desenhados a mao" nao tem par no prototipo.
//
// Os caminhos vindos do Lucide seguem a licenca dele:
//
// ISC License
//
// Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT).
// All other copyright (c) for Lucide are held by Lucide Contributors 2022.
//
// Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is
// hereby granted, provided that the above copyright notice and this permission notice appear in all copies.
//
// THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE
// INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
// ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE,
// DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN
// CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

import { ICONES_ESQUEMA } from './iconesEsquema'

/** Todos os icones usam a grade 24x24. */
export const VIEWBOX = 24

interface Comum {
  /** Opacidade (0 a 1) do preenchimento em currentColor. Sem ela, sem preenchimento. */
  preenche?: number
  /** Traco tracejado (`strokeDasharray`). */
  tracejado?: string
}

export type ElementoIcone = Comum &
  (
    | { t: 'path'; d: string }
    | { t: 'circle'; cx: number; cy: number; r: number }
    | { t: 'rect'; x: number; y: number; width: number; height: number; rx?: number }
    | { t: 'line'; x1: number; y1: number; x2: number; y2: number }
    | { t: 'polyline'; points: string }
  )

export const ICONES = {
  ...ICONES_ESQUEMA,
  // ---- do prototipo (sprite i-*) ----
  pasta: [
    { t: 'path', d: 'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z' },
  ],
  busca: [{ t: 'circle', cx: 11, cy: 11, r: 8 }, { t: 'path', d: 'm21 21-4.3-4.3' }],
  hist: [
    { t: 'path', d: 'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8' },
    { t: 'path', d: 'M3 3v5h5' },
    { t: 'path', d: 'M12 7v5l4 2' },
  ],
  ajustes: [{ t: 'path', d: 'M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4' }],
  seta: [
    { t: 'path', d: 'M4.04 4.69a.5.5 0 0 1 .65-.65l16 6.5a.5.5 0 0 1-.06.95l-6.12 1.58a2 2 0 0 0-1.44 1.44l-1.58 6.12a.5.5 0 0 1-.95.06z' },
  ],
  mover: [{ t: 'path', d: 'M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20' }],
  nota: [
    { t: 'path', d: 'M15.5 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5Z' },
    { t: 'path', d: 'M15 3v6h6' },
  ],
  texto: [{ t: 'path', d: 'M4 7V4h16v3M9 20h6M12 4v16' }],
  formas: [{ t: 'circle', cx: 8, cy: 8, r: 5 }, { t: 'rect', x: 11, y: 11, width: 10, height: 10, rx: 2 }],
  frame: [{ t: 'path', d: 'M22 6H2M22 18H2M6 2v20M18 2v20' }],
  term: [{ t: 'path', d: 'm4 17 6-6-6-6M12 19h8' }],
  desfaz: [{ t: 'path', d: 'M9 14 4 9l5-5' }, { t: 'path', d: 'M4 9h10.5a5.5 5.5 0 0 1 0 11H11' }],
  max: [{ t: 'path', d: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7' }],
  x: [{ t: 'path', d: 'M18 6 6 18M6 6l12 12' }],
  ramo: [
    { t: 'path', d: 'M6 3v12' },
    { t: 'circle', cx: 18, cy: 6, r: 3 },
    { t: 'circle', cx: 6, cy: 18, r: 3 },
    { t: 'path', d: 'M18 9a9 9 0 0 1-9 9' },
  ],
  sobe: [{ t: 'path', d: 'm5 12 7-7 7 7M12 19V5' }],
  mais: [{ t: 'path', d: 'M5 12h14M12 5v14' }],
  menos: [{ t: 'path', d: 'M5 12h14' }],
  gira: [{ t: 'path', d: 'M21 12a9 9 0 1 1-6.22-8.56' }],
  pergunta: [
    { t: 'path', d: 'M7.9 20A9 9 0 1 0 4 16.1L2 22Z' },
    { t: 'path', d: 'M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4' },
    { t: 'path', d: 'M12 17h.01' },
  ],
  ok: [{ t: 'circle', cx: 12, cy: 12, r: 10 }, { t: 'path', d: 'm9 12 2 2 4-4' }],
  lua: [{ t: 'path', d: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z' }],
  kanban: [{ t: 'rect', x: 3, y: 3, width: 18, height: 18, rx: 2 }, { t: 'path', d: 'M8 7v7M12 7v4M16 7v9' }],
  cel: [{ t: 'rect', x: 5, y: 2, width: 14, height: 20, rx: 2 }, { t: 'path', d: 'M12 18h.01' }],
  print: [
    { t: 'path', d: 'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z' },
    { t: 'circle', cx: 12, cy: 13, r: 3 },
  ],
  juntar: [
    { t: 'circle', cx: 18, cy: 18, r: 3 },
    { t: 'circle', cx: 6, cy: 6, r: 3 },
    { t: 'path', d: 'M6 21V9a9 9 0 0 0 9 9' },
  ],
  mao: [
    { t: 'path', d: 'M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8' },
    { t: 'path', d: 'M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15' },
  ],
  tpl: [
    { t: 'rect', x: 3, y: 3, width: 18, height: 7, rx: 1 },
    { t: 'rect', x: 3, y: 14, width: 9, height: 7, rx: 1 },
    { t: 'rect', x: 16, y: 14, width: 5, height: 7, rx: 1 },
  ],
  refaz: [
    { t: 'path', d: 'm15 14 5-5-5-5' },
    { t: 'path', d: 'M20 9H9.5A5.5 5.5 0 0 0 4 14.5 5.5 5.5 0 0 0 9.5 20H13' },
  ],
  ajustar: [
    { t: 'path', d: 'M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2' },
  ],
  mapa: [
    { t: 'path', d: 'M14.1 6.3 9.9 4.2a2 2 0 0 0-1.8 0L3.6 6.5A1 1 0 0 0 3 7.4v12.1a1 1 0 0 0 1.4.9l3.7-1.9a2 2 0 0 1 1.8 0l4.2 2.1a2 2 0 0 0 1.8 0l4.5-2.3a1 1 0 0 0 .6-.9V5.3a1 1 0 0 0-1.4-.9l-3.7 1.9a2 2 0 0 1-1.8 0z' },
    { t: 'path', d: 'M15 6v15M9 3v15' },
  ],
  grade: [
    { t: 'rect', x: 3, y: 3, width: 7, height: 7, rx: 1 },
    { t: 'rect', x: 14, y: 3, width: 7, height: 7, rx: 1 },
    { t: 'rect', x: 14, y: 14, width: 7, height: 7, rx: 1 },
    { t: 'rect', x: 3, y: 14, width: 7, height: 7, rx: 1 },
  ],
  arquivo: [
    { t: 'path', d: 'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z' },
    { t: 'path', d: 'M14 2v4a2 2 0 0 0 2 2h4M16 13H8M16 17H8M10 9H8' },
  ],
  baixa: [{ t: 'circle', cx: 12, cy: 12, r: 10 }, { t: 'path', d: 'M12 8v8M8 12l4 4 4-4' }],
  recolhe: [{ t: 'rect', x: 3, y: 3, width: 18, height: 18, rx: 2 }, { t: 'path', d: 'M9 3v18M16 15l-3-3 3-3' }],
  /** Alfinete (fixar a gaveta). Mesmo desenho do pin do Lucide. */
  alfinete: [
    { t: 'path', d: 'M12 17v5' },
    {
      t: 'path',
      d: 'M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z',
    },
  ],
  lapis: [
    { t: 'path', d: 'M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z' },
    { t: 'path', d: 'm15 5 4 4' },
  ],
  pessoas: [
    { t: 'path', d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' },
    { t: 'circle', cx: 9, cy: 7, r: 4 },
    { t: 'path', d: 'M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75' },
  ],
  link: [
    { t: 'path', d: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71' },
    { t: 'path', d: 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71' },
  ],
  globo: [
    { t: 'circle', cx: 12, cy: 12, r: 10 },
    { t: 'path', d: 'M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20' },
  ],
  alerta: [
    { t: 'path', d: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3' },
    { t: 'path', d: 'M12 9v4M12 17h.01' },
  ],
  desce: [{ t: 'path', d: 'm6 9 6 6 6-6' }],
  cima: [{ t: 'path', d: 'm18 15-6-6-6 6' }],
  dir: [{ t: 'path', d: 'm9 18 6-6-6-6' }],
  // ---- Fatia 52: letra, sem fundo e arrumar os blocos (desenhados a mao) ----
  'letra-menor': [{ t: 'path', d: 'M4 18 9 6l5 12M5.7 14h6.6M17 9h5' }],
  'letra-maior': [{ t: 'path', d: 'M3 19 9 5l6 14M5.1 14.2h7.8M17 9h5M19.5 6.5v5' }],
  'sem-fundo': [{ t: 'rect', x: 4, y: 4, width: 16, height: 16, rx: 3, tracejado: '3 3' }, { t: 'path', d: 'M7 17 17 7' }],
  'arr-esquerda': [{ t: 'path', d: 'M4 3v18' }, { t: 'rect', x: 8, y: 5, width: 12, height: 5, rx: 1 }, { t: 'rect', x: 8, y: 14, width: 7, height: 5, rx: 1 }],
  'arr-centro': [{ t: 'path', d: 'M12 3v2M12 10v4M12 19v2' }, { t: 'rect', x: 5, y: 5, width: 14, height: 5, rx: 1 }, { t: 'rect', x: 8, y: 14, width: 8, height: 5, rx: 1 }],
  'arr-direita': [{ t: 'path', d: 'M20 3v18' }, { t: 'rect', x: 4, y: 5, width: 12, height: 5, rx: 1 }, { t: 'rect', x: 9, y: 14, width: 7, height: 5, rx: 1 }],
  'arr-cima': [{ t: 'path', d: 'M3 4h18' }, { t: 'rect', x: 5, y: 8, width: 5, height: 12, rx: 1 }, { t: 'rect', x: 14, y: 8, width: 5, height: 7, rx: 1 }],
  'arr-meio': [{ t: 'path', d: 'M3 12h2M10 12h4M19 12h2' }, { t: 'rect', x: 5, y: 5, width: 5, height: 14, rx: 1 }, { t: 'rect', x: 14, y: 8, width: 5, height: 8, rx: 1 }],
  'arr-baixo': [{ t: 'path', d: 'M3 20h18' }, { t: 'rect', x: 5, y: 4, width: 5, height: 12, rx: 1 }, { t: 'rect', x: 14, y: 9, width: 5, height: 7, rx: 1 }],
  'arr-vao-h': [{ t: 'path', d: 'M3 4v16M21 4v16' }, { t: 'rect', x: 9, y: 7, width: 6, height: 10, rx: 1 }],
  'arr-vao-v': [{ t: 'path', d: 'M4 3h16M4 21h16' }, { t: 'rect', x: 7, y: 9, width: 10, height: 6, rx: 1 }],
  'arr-largura': [{ t: 'path', d: 'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4' }],
  'arr-altura': [{ t: 'path', d: 'M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4' }],
  'seta-solta': [{ t: 'path', d: 'M5 19 19 5M10 5h9v9' }],
  'seta-dir': [{ t: 'path', d: 'M5 12h14M12 5l7 7-7 7' }],
  copia: [
    { t: 'rect', x: 8, y: 8, width: 14, height: 14, rx: 2 },
    { t: 'path', d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' },
  ],
  lixo: [{ t: 'path', d: 'M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2' }],
  paleta: [
    { t: 'circle', cx: 13.5, cy: 6.5, r: 1.2 },
    { t: 'circle', cx: 17.5, cy: 10.5, r: 1.2 },
    { t: 'circle', cx: 8.5, cy: 7.5, r: 1.2 },
    { t: 'circle', cx: 6.5, cy: 12.5, r: 1.2 },
    { t: 'path', d: 'M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.56-2.5 5.56-5.55C21.96 6.01 17.46 2 12 2z' },
  ],
  envia: [
    { t: 'path', d: 'M14.54 21.69a.5.5 0 0 0 .94-.03l6.5-19a.5.5 0 0 0-.64-.64l-19 6.5a.5.5 0 0 0-.03.94l7.93 3.18a2 2 0 0 1 1.11 1.11z' },
    { t: 'path', d: 'm21.85 2.15-10.94 10.94' },
  ],
  robo: [
    { t: 'path', d: 'M12 8V4H8' },
    { t: 'rect', x: 4, y: 8, width: 16, height: 12, rx: 2 },
    { t: 'path', d: 'M2 14h2M20 14h2M15 13v2M9 13v2' },
  ],
  'mais-h': [
    { t: 'circle', cx: 12, cy: 12, r: 1 },
    { t: 'circle', cx: 19, cy: 12, r: 1 },
    { t: 'circle', cx: 5, cy: 12, r: 1 },
  ],
  curva: [
    { t: 'circle', cx: 19, cy: 5, r: 2 },
    { t: 'circle', cx: 5, cy: 19, r: 2 },
    { t: 'path', d: 'M5 17A12 12 0 0 1 17 5' },
  ],
  entrar: [{ t: 'path', d: 'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3' }],
  check: [{ t: 'path', d: 'M20 6 9 17l-5-5' }],
  reinicia: [{ t: 'path', d: 'M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8' }, { t: 'path', d: 'M21 3v5h-5' }],
  teclado: [
    { t: 'path', d: 'M10 8h.01M12 12h.01M14 8h.01M16 12h.01M18 8h.01M6 8h.01M7 16h10M8 12h.01' },
    { t: 'rect', x: 2, y: 4, width: 20, height: 16, rx: 2 },
  ],
  caixa: [
    { t: 'path', d: 'M22 12h-6l-2 3h-4l-2-3H2' },
    { t: 'path', d: 'M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z' },
  ],
  marcador: [{ t: 'path', d: 'm19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z' }],
  cotovelo: [{ t: 'path', d: 'M4 19h8V5h8' }],
  reta: [{ t: 'path', d: 'M5 19 19 5' }],
  // ---- desenhados a mao, sem par no prototipo ----
  /** Conta Claude: estrela de seis raios. */
  claude: [
    { t: 'line', x1: 12, y1: 20.5, x2: 12, y2: 3.5 },
    { t: 'line', x1: 7.75, y1: 19.36, x2: 16.25, y2: 4.64 },
    { t: 'line', x1: 4.64, y1: 16.25, x2: 19.36, y2: 7.75 },
    { t: 'line', x1: 3.5, y1: 12, x2: 20.5, y2: 12 },
    { t: 'line', x1: 4.64, y1: 7.75, x2: 19.36, y2: 16.25 },
    { t: 'line', x1: 7.75, y1: 4.64, x2: 16.25, y2: 19.36 },
  ],
  /** Conta Codex: hexagono com miolo cheio. */
  codex: [
    { t: 'path', d: 'M12 3 19.8 7.5V16.5L12 21 4.2 16.5V7.5Z' },
    { t: 'circle', cx: 12, cy: 12, r: 3, preenche: 1 },
  ],
  /** Pasta aberta (arvore do explorador). Mesmo desenho do folder-open do Lucide. */
  'pasta-aberta': [
    {
      t: 'path',
      d: 'm6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2',
    },
  ],
  /** Trazer para a frente: o quadrado de cima cheio, por cima do tracejado de tras. */
  frente: [
    { t: 'rect', x: 4, y: 4, width: 11, height: 11, rx: 2, tracejado: '2.5 2.5' },
    { t: 'rect', x: 9, y: 9, width: 11, height: 11, rx: 2, preenche: 0.35 },
  ],
  /** Novo quadro (botao da barra da esquerda): a janela do quadro com um mais dentro. Mesmo desenho do square-plus do Lucide. */
  'quadro-novo': [{ t: 'rect', x: 3, y: 3, width: 18, height: 18, rx: 2 }, { t: 'path', d: 'M8 12h8M12 8v8' }],
  /** Mandar para tras: o quadrado de tras cheio, por baixo do tracejado. */
  tras: [
    { t: 'rect', x: 4, y: 4, width: 11, height: 11, rx: 2, preenche: 0.35 },
    { t: 'rect', x: 9, y: 9, width: 11, height: 11, rx: 2, tracejado: '2.5 2.5' },
  ],
  // ---- do kanban ao vivo (Fatia 47): sino, parar, banco, frasco, escudo, commit, voltar e minimizar (Lucide) ----
  sino: [
    { t: 'path', d: 'M10.268 21a2 2 0 0 0 3.464 0M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326' },
  ],
  parar: [
    { t: 'path', d: 'M2.586 16.726A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2h6.624a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586z' },
    { t: 'path', d: 'm15 9-6 6M9 9l6 6' },
  ],
  banco: [
    { t: 'path', d: 'M3 5a9 3 0 1 0 18 0 9 3 0 1 0-18 0' },
    { t: 'path', d: 'M3 5v14a9 3 0 0 0 18 0V5M3 12a9 3 0 0 0 18 0' },
  ],
  frasco: [
    { t: 'path', d: 'M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2M8.5 2h7M7 16h10' },
  ],
  escudo: [
    { t: 'path', d: 'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z' },
  ],
  commit: [{ t: 'circle', cx: 12, cy: 12, r: 3 }, { t: 'path', d: 'M3 12h6M15 12h6' }],
  volta: [{ t: 'path', d: 'm15 18-6-6 6-6' }],
  min: [{ t: 'path', d: 'm14 10 7-7M20 10h-6V4M3 21l7-7M4 14h6v6' }],
} as const satisfies Record<string, readonly ElementoIcone[]>

export type NomeIcone = keyof typeof ICONES
