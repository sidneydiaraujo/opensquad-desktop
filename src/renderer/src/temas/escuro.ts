// Tema escuro. Valores do prototipo (proposta-c/estilo.css, `body[data-tema=escuro]`): cinza neutro, nao
// mais ardosia. Marcado com "desvio" o que o prototipo nao passava no contraste minimo (D87).
import type { Tema } from './contrato'

export const ESCURO: Tema = {
  chao: '#17181B',
  ponto: 'rgba(236, 234, 228, 0.13)',
  papel: '#212226',
  'papel-2': '#292A2F',
  'papel-3': '#313238',
  linha: 'rgba(255, 255, 255, 0.08)',
  'linha-forte': 'rgba(255, 255, 255, 0.15)',

  tinta: '#ECEAE4',
  'tinta-2': '#A8A59E',
  'tinta-3': '#9C9A94', // desvio: prototipo #85827B (3,33 sobre papel-3)

  trab: '#6FA3FF',
  'trab-bg': 'rgba(111, 163, 255, 0.12)',
  'trab-borda': 'rgba(111, 163, 255, 0.40)',
  esp: '#EDB25A',
  'esp-bg': 'rgba(237, 178, 90, 0.13)',
  'esp-tx': '#1A1306',
  ok: '#69CF97',
  'ok-bg': 'rgba(105, 207, 151, 0.12)',
  'ok-borda': 'rgba(105, 207, 151, 0.40)',
  dorme: '#9C9993',
  'dorme-bg': 'rgba(156, 153, 147, 0.12)',
  perigo: '#FF8A7A',
  'perigo-fundo': 'rgba(255, 138, 122, 0.10)',
  'perigo-borda': 'rgba(255, 138, 122, 0.40)',

  'term-bg': '#1A1B1F',
  'term-tx': '#E7E5E0',
  'term-dim': '#A3A099',

  marca: '#2CC5D2',
  'marca-tx': '#0D1416',
  'marca-hover': '#4AD3DE',
  nota: '#3E3826',
  'nota-tx': '#F2E6B0',

  pasta: '#C9A96A',
  'diff-mais': '#AFF5B4',
  'diff-mais-fundo': 'rgba(46, 160, 67, 0.18)',
  'diff-menos': '#FFC1BC',
  'diff-menos-fundo': 'rgba(248, 81, 73, 0.18)',
  'time-1': '#7FD1C7',
  'time-2': '#C7A2F0',
  'time-3': '#F0A07A',
  'time-4': '#A8D672',
  'time-5': '#8FB4FF',
  'cabecalho-texto': '#F4F2EC',
  'acao-ampliar': '#6FB8FF',
  'acao-fechar': '#FF6B5E',

  'sombra-1': '0 0 0 1px rgba(255, 255, 255, 0.07), 0 14px 28px -18px rgba(0, 0, 0, 0.7)',
  'sombra-2': '0 0 0 1px rgba(255, 255, 255, 0.10), 0 22px 44px -20px rgba(0, 0, 0, 0.8)',
}
