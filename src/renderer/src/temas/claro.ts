// Tema claro (padrao). Valores do prototipo (proposta-c/estilo.css, `body[data-tema=claro]`), exceto os
// marcados com "desvio": o prototipo nao passava no contraste minimo (D87) e foi escurecido o minimo.
import type { Tema } from './contrato'

export const CLARO: Tema = {
  chao: '#F7F6F2',
  ponto: 'rgba(58, 54, 40, 0.22)',
  papel: '#FFFFFF',
  'papel-2': '#F4F3EE',
  'papel-3': '#ECEAE3',
  linha: 'rgba(40, 36, 25, 0.10)',
  'linha-forte': 'rgba(40, 36, 25, 0.18)',

  tinta: '#1F2128',
  'tinta-2': '#575A66',
  'tinta-3': '#666972', // desvio: prototipo #7A7D88 (3,41 sobre papel-3)

  trab: '#2D5FD3',
  'trab-bg': '#E6EDFC',
  'trab-borda': 'rgba(45, 95, 211, 0.40)',
  esp: '#9A5300',
  'esp-bg': '#FCEFD8',
  'esp-tx': '#FFFFFF',
  ok: '#1C7347',
  'ok-bg': '#E2F2E8',
  'ok-borda': 'rgba(28, 115, 71, 0.40)',
  dorme: '#5F6270',
  'dorme-bg': '#ECEBEF',
  perigo: '#B42318',
  'perigo-fundo': 'rgba(180, 35, 24, 0.08)',
  'perigo-borda': 'rgba(180, 35, 24, 0.40)',

  'term-bg': '#FFFFFF',
  'term-tx': '#22242B',
  'term-dim': '#5E6170',

  marca: '#0D838E', // desvio: prototipo #0E8F9B (3,87 com o texto branco do botao)
  'marca-tx': '#FFFFFF',
  'marca-hover': '#0B737D',
  nota: '#FFF2A8',
  'nota-tx': '#3B3300',

  pasta: '#9A6F00',
  'diff-mais': '#1A6B34',
  'diff-mais-fundo': 'rgba(46, 160, 67, 0.16)',
  'diff-menos': '#A32A22',
  'diff-menos-fundo': 'rgba(248, 81, 73, 0.14)',
  'time-1': '#0F8576',
  'time-2': '#7440BF',
  'time-3': '#B8501A',
  'time-4': '#5A8A12',
  'time-5': '#2B5FCC',
  'cabecalho-texto': '#1F2128',
  'acao-ampliar': '#1D5FC4',
  'acao-fechar': '#C62F22',
  'selo-gratis-fundo': '#E3EAE5',
  'selo-gratis-tinta': '#38483E',

  // blocos (F18a): fundo e contorno de cada cor; valores `--b-*` e `--bt-*` do prototipo (giz: sem par no prototipo; areia de ΔE2000 10,6 contra o laranja)
  'bloco-amarelo': '#FFF2A8',
  'bloco-laranja': '#FFDDB8',
  'bloco-vermelho': '#FFD3CF',
  'bloco-rosa': '#F7CFF0',
  'bloco-roxo': '#E3DAFF',
  'bloco-azul': '#D4E4FF',
  'bloco-verde': '#D5F0DC',
  'bloco-cinza': '#E8E7E3',
  'bloco-branco': '#FFFFFF',
  'bloco-giz': '#D2C7A6',
  'bloco-contorno-amarelo': '#958423',
  'bloco-contorno-laranja': '#B8742B',
  'bloco-contorno-vermelho': '#D76056',
  'bloco-contorno-rosa': '#D54DBE',
  'bloco-contorno-roxo': '#8D73DE',
  'bloco-contorno-azul': '#5484D7',
  'bloco-contorno-verde': '#249942',
  'bloco-contorno-cinza': '#7A7B80',
  'bloco-contorno-branco': '#8A8B90',
  'bloco-contorno-giz': '#948760',

  'sombra-1':
    '0 0 0 1px rgba(40, 36, 25, 0.07), 0 1px 2px rgba(40, 36, 25, 0.06), 0 14px 30px -16px rgba(40, 36, 25, 0.28)',
  'sombra-2':
    '0 0 0 1px rgba(40, 36, 25, 0.08), 0 4px 8px rgba(40, 36, 25, 0.06), 0 24px 44px -18px rgba(40, 36, 25, 0.32)',
}
