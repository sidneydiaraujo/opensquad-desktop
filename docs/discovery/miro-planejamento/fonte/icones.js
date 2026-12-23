import { ICONES } from '../../../../src/renderer/src/componentes/icones'
import { caminhoForma } from '../../../../src/renderer/src/lousa/blocos/formas'
const p = (...d) => d.map((x) => ({ t: 'path', d: x }))
/** Os que o app ainda nao tem, no mesmo traco. */
const NOVOS = {
  organizar: [{ t: 'rect', x: 2, y: 9, width: 6, height: 6, rx: 1.5 }, { t: 'rect', x: 16, y: 3, width: 6, height: 6, rx: 1.5 }, { t: 'rect', x: 16, y: 15, width: 6, height: 6, rx: 1.5 }, ...p('M8 12h4M16 6h-2a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2')],
  'org-baixo': [{ t: 'rect', x: 9, y: 2, width: 6, height: 6, rx: 1.5 }, { t: 'rect', x: 3, y: 16, width: 6, height: 6, rx: 1.5 }, { t: 'rect', x: 15, y: 16, width: 6, height: 6, rx: 1.5 }, ...p('M12 8v4M6 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2')],
  'org-mapa': [{ t: 'rect', x: 9, y: 9, width: 6, height: 6, rx: 1.5 }, { t: 'circle', cx: 3.5, cy: 5, r: 1.8 }, { t: 'circle', cx: 3.5, cy: 19, r: 1.8 }, { t: 'circle', cx: 20.5, cy: 5, r: 1.8 }, { t: 'circle', cx: 20.5, cy: 19, r: 1.8 }, ...p('m5 6.5 4 3.5M5 17.5 9 14M19 6.5 15 10M19 17.5 15 14')],
  cadeado: [{ t: 'rect', x: 4, y: 11, width: 16, height: 10, rx: 2 }, ...p('M8 11V7a4 4 0 0 1 8 0v4')],
  grupo: [{ t: 'rect', x: 7, y: 7, width: 6, height: 6, rx: 1 }, { t: 'rect', x: 11, y: 11, width: 6, height: 6, rx: 1 }, ...p('M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2')],
  imagem: [{ t: 'rect', x: 3, y: 3, width: 18, height: 18, rx: 2 }, { t: 'circle', cx: 9, cy: 9, r: 1.8 }, ...p('m21 15-4-4L6 21')],
  tela: [{ t: 'rect', x: 2, y: 4, width: 20, height: 13, rx: 2 }, ...p('M8 21h8M12 17v4M10 8l4 2.5-4 2.5z')],
  pincel: p('M18.4 2.6a2 2 0 0 1 3 3L13 14l-4 1 1-4zM9 15c-2.5 0-3 1.5-3 3 0 2-2 3-4 3 1.5 1 3.5 1 5 1 3 0 4.5-2 4.5-4'),
  etiqueta: [...p('M12.6 2.6A2 2 0 0 0 11.200 2H4a2 2 0 0 0-2 2v7.200a2 2 0 0 0 .6 1.400l8.700 8.700a2.400 2.400 0 0 0 3.400 0l6.600-6.600a2.400 2.400 0 0 0 0-3.400z'), { t: 'circle', cx: 7.5, cy: 7.5, r: 0.8, preenche: 1 }],
  recolher: [{ t: 'circle', cx: 12, cy: 12, r: 9 }, ...p('M8 12h8')],
  lista: p('M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01'),
  troca: p('M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7'),
  caber: p('M4 7V4h16v3M12 4v9M9 13h6M3 20h18M6 17l-3 3 3 3M18 17l3 3-3 3'),
  sol: [{ t: 'circle', cx: 12, cy: 12, r: 4 }, ...p('M12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400')],
  mao2: ICONES.mao,
}
const el = ({ t, preenche, tracejado, ...a }) => `<${t} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')}${preenche ? ` fill="currentColor" fill-opacity="${preenche}"` : ''}${tracejado ? ` stroke-dasharray="${tracejado}"` : ''}/>`
export const icone = (nome, t = 18) => `<svg class="icone" viewBox="0 0 24 24" width="${t}" height="${t}" stroke-width="1.75" aria-hidden="true">${(NOVOS[nome] ?? ICONES[nome]).map(el).join('')}</svg>`
export const iconeForma = (f, t = 20) => `<svg width="${t}" height="${(t * 16) / 24}" viewBox="0 0 24 16" aria-hidden="true"><path d="${caminhoForma(f, 24, 16, 1)}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/></svg>`
