// Icones das ferramentas do esquema (Fatia 53), no mesmo traco dos outros (grade 24, ver icones.ts).
import type { ElementoIcone } from './icones'

const p = (...ds: string[]): ElementoIcone[] => ds.map((d) => ({ t: 'path', d }))
const caixa = (x: number, y: number, lado = 6): ElementoIcone => ({ t: 'rect', x, y, width: lado, height: lado, rx: 1.5 })
const bola = (cx: number, cy: number): ElementoIcone => ({ t: 'circle', cx, cy, r: 1.8 })

export const ICONES_ESQUEMA = {
  organizar: [caixa(2, 9), caixa(16, 3), caixa(16, 15), ...p('M8 12h4M16 6h-2a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2')],
  'org-baixo': [caixa(9, 2), caixa(3, 16), caixa(15, 16), ...p('M12 8v4M6 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2')],
  'org-mapa': [caixa(9, 9), bola(3.5, 5), bola(3.5, 19), bola(20.5, 5), bola(20.5, 19), ...p('m5 6.5 4 3.5M5 17.5 9 14M19 6.5 15 10M19 17.5 15 14')],
  cadeado: [{ t: 'rect', x: 4, y: 11, width: 16, height: 10, rx: 2 }, ...p('M8 11V7a4 4 0 0 1 8 0v4')],
  grupo: [{ t: 'rect', x: 7, y: 7, width: 6, height: 6, rx: 1 }, { t: 'rect', x: 11, y: 11, width: 6, height: 6, rx: 1 }, ...p('M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2')],
  imagem: [{ t: 'rect', x: 3, y: 3, width: 18, height: 18, rx: 2 }, bola(9, 9), ...p('m21 15-4-4L6 21')],
  palco: [{ t: 'rect', x: 2, y: 4, width: 20, height: 13, rx: 2 }, ...p('M8 21h8M12 17v4M10 8l4 2.5-4 2.5z')],
  pincel: p('M18.4 2.6a2 2 0 0 1 3 3L13 14l-4 1 1-4zM9 15c-2.5 0-3 1.5-3 3 0 2-2 3-4 3 1.5 1 3.5 1 5 1 3 0 4.5-2 4.5-4'),
  etiqueta: [...p('M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z'), { t: 'circle', cx: 7.5, cy: 7.5, r: 0.8, preenche: 1 }],
  olho: [...p('M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z'), { t: 'circle', cx: 12, cy: 12, r: 3 }],
  'olho-nao': p('M9.9 5.2A9.8 9.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.2 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5-1.3M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18'),
  recolher: [{ t: 'circle', cx: 12, cy: 12, r: 9 }, ...p('M8 12h8')],
  contorno: p('M3 6h18M3 12h4M10 12h4M17 12h4M3 18h.01M7.5 18h.01M12 18h.01M16.5 18h.01M21 18h.01'),
  setas: p('M3 8h16M15 4l4 4-4 4M21 17H7M10 14l-3 3 3 3'),
  lista: p('M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01'),
  troca: p('M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7'),
  caber: p('M4 7V4h16v3M12 4v9M9 13h6M3 20h18M6 17l-3 3 3 3M18 17l3 3-3 3'),
} satisfies Record<string, readonly ElementoIcone[]>
