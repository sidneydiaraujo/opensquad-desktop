// Gera o icone do app (T44.1, D95; antes o monitor anos 80 da D51): build/icon.png (512) e
// build/icon.ico (256, 64, 48, 32, 24, 16) com a luvinha aberta, parada no angulo de descanso,
// fundo transparente.
//
// Como funciona, sem dependencia nova:
//  1. Este arquivo roda no Node. O esbuild que ja esta em node_modules transpila o
//     src/renderer/src/componentes/luva3d.ts (so calculo puro) para um .mjs temporario, e daqui sai
//     o desenho da luva em SVG (a mesma estrutura do Luvinha.tsx).
//  2. O Electron do projeto abre uma janela escondida (este mesmo arquivo, em modo "filho") e
//     desenha o SVG num canvas no tamanho exato de cada icone; o filho tambem mede onde a luva ficou
//     e recorta uma vista quadrada e centrada em volta dela, para ela ocupar o icone todo.
//  3. De volta ao Node, PNG e ICO sao montados aqui, com o zlib do Node.
// De 24 px para baixo o desenho usa o modelo pequeno da luva (modeloPara: dedos mais abertos e
// grossos); de 64 px para cima e o mesmo desenho em escala. Nada disto roda no app instalado.
//
// Rodar: node scripts/gerar-icone.mjs [--amostras <pasta>]
//   --amostras grava tambem um PNG por tamanho na pasta (para conferir; nao vai para o instalador).
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { deflateSync } from 'node:zlib'

const AQUI = dirname(fileURLToPath(import.meta.url))
const RAIZ = resolve(AQUI, '..')
const LUVA = join(RAIZ, 'src/renderer/src/componentes/luva3d.ts')
/** Lados do ICO (o PNG avulso e o 512). */
const LADOS_ICO = [256, 64, 48, 32, 24, 16]
const LADO_PNG = 512
/** Folga em volta da luva, em fracao do lado da vista. */
const FOLGA = 0.05
/** Acima disto o desenho e o do tamanho 64, so em escala (o contorno cresce junto). */
const TAMANHO_BASE = 64

// ---------------------------------------------------------------------------------------------
// Modo filho: roda dentro do Electron, desenha os SVGs e grava os pixels crus.
// ---------------------------------------------------------------------------------------------

/* global Image, document -- globais da pagina do Electron, nao do Node */
/** Roda na pagina: mede onde a luva ficou, recorta a vista quadrada e devolve os pixels do lado pedido. */
async function paginaDesenha({ interno, lado, folga }) {
  const svgDe = (vista, px) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="${vista}" shape-rendering="geometricPrecision">${interno}</svg>`
  const carregar = (svg) =>
    new Promise((ok, erro) => {
      const img = new Image()
      img.onload = () => ok(img)
      img.onerror = () => erro(new Error('SVG nao carregou'))
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    })
  const pintar = async (svg, px) => {
    const tela = document.createElement('canvas')
    tela.width = px
    tela.height = px
    const c = tela.getContext('2d', { willReadFrequently: true })
    c.drawImage(await carregar(svg), 0, 0, px, px)
    return c.getImageData(0, 0, px, px)
  }
  // 1) mede: a grade 64 inteira (com sobra para os lados) a 8 px por unidade
  const MARGEM = 16
  const medida = await pintar(svgDe(`${-MARGEM} ${-MARGEM} ${64 + 2 * MARGEM} ${64 + 2 * MARGEM}`, 768), 768)
  let x0 = 768
  let y0 = 768
  let x1 = -1
  let y1 = -1
  for (let y = 0; y < 768; y++) {
    for (let x = 0; x < 768; x++) {
      if (medida.data[(y * 768 + x) * 4 + 3] < 24) continue
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
      y0 = Math.min(y0, y)
      y1 = Math.max(y1, y)
    }
  }
  if (x1 < 0) throw new Error('a luva saiu vazia')
  const unidade = (n) => n / 8 - MARGEM
  const cx = unidade((x0 + x1 + 1) / 2)
  const cy = unidade((y0 + y1 + 1) / 2)
  const lado64 = (Math.max(x1 - x0 + 1, y1 - y0 + 1) / 8) * (1 + 2 * folga)
  // 2) desenha o icone final na vista centrada
  const vista = `${cx - lado64 / 2} ${cy - lado64 / 2} ${lado64} ${lado64}`
  const imagem = await pintar(svgDe(vista, lado), lado)
  let binario = ''
  const dados = imagem.data
  for (let i = 0; i < dados.length; i += 0x8000) binario += String.fromCharCode(...dados.subarray(i, i + 0x8000))
  return { base64: btoa(binario), vista, caixa: [x0 / 8 - MARGEM, y0 / 8 - MARGEM, (x1 + 1) / 8 - MARGEM, (y1 + 1) / 8 - MARGEM] }
}

async function modoFilho() {
  const { app, BrowserWindow } = await import('electron')
  const [, , trabalho] = process.argv
  const { pasta, itens } = JSON.parse(readFileSync(trabalho, 'utf8'))
  app.setPath('userData', join(pasta, 'dados-do-electron')) // nao suja o AppData
  app.disableHardwareAcceleration()
  await app.whenReady()
  const janela = new BrowserWindow({ show: false, width: 400, height: 400, webPreferences: { offscreen: false } })
  await janela.loadURL('data:text/html,<meta charset="utf-8"><body></body>')
  const relatorio = []
  for (const item of itens) {
    const argumentos = JSON.stringify({ interno: item.interno, lado: item.lado, folga: FOLGA })
    const r = await janela.webContents.executeJavaScript(`(${paginaDesenha.toString()})(${argumentos})`)
    writeFileSync(join(pasta, `${item.id}.rgba`), Buffer.from(r.base64, 'base64'))
    relatorio.push({ id: item.id, vista: r.vista, caixa: r.caixa })
  }
  writeFileSync(join(pasta, 'relatorio.json'), JSON.stringify(relatorio, null, 2))
  app.exit(0)
}

// ---------------------------------------------------------------------------------------------
// Modo pai: monta os SVGs, chama o Electron e escreve os arquivos.
// ---------------------------------------------------------------------------------------------

/** O SVG interno (sem a tag <svg>) de um Desenho de luva3d.ts, com a mesma estrutura do Luvinha.tsx. */
function svgInterno(d, TINTA) {
  const num = (n) => n.toFixed(2)
  const degrades = d.degrades
    .map(
      (g) =>
        `<linearGradient id="${g.id}" gradientUnits="userSpaceOnUse" x1="${num(g.x1)}" y1="${num(g.y1)}" x2="${num(g.x2)}" y2="${num(g.y2)}">` +
        g.paradas.map((p) => `<stop offset="${p.offset}" stop-color="${p.cor}"/>`).join('') +
        '</linearGradient>',
    )
    .join('')
  const sombra = d.sombra
    ? `<ellipse cx="${num(d.sombra.cx)}" cy="59.5" rx="${num(d.sombra.rx)}" ry="${num(d.sombra.ry)}" fill="url(#s)"/>`
    : ''
  const radial = d.sombra
    ? `<radialGradient id="s"><stop offset="0" stop-color="#14161C" stop-opacity="${d.sombra.opacidade.toFixed(3)}"/><stop offset="1" stop-color="#14161C" stop-opacity="0"/></radialGradient>`
    : ''
  const contorno = `<g fill="${TINTA}" stroke="${TINTA}" stroke-linejoin="round" stroke-width="${num(d.contorno)}">${d.silhuetas.map((p) => `<path d="${p}"/>`).join('')}</g>`
  const fina =
    `<g stroke-opacity="0.3" stroke-linejoin="round" ${d.linhaFina === null ? 'stroke="none"' : `stroke="${TINTA}" stroke-width="${num(d.linhaFina)}"`}>` +
    d.pecas.map((p) => `<path d="${p.d}" fill="url(#${p.degrade})"/>`).join('') +
    '</g>'
  return `<defs>${degrades}${radial}</defs>${sombra}${contorno}${fina}`
}

async function carregarLuva(pasta) {
  const { transformSync } = createRequire(join(RAIZ, 'package.json'))('esbuild')
  const { code } = transformSync(readFileSync(LUVA, 'utf8'), { loader: 'ts', format: 'esm', target: 'es2022' })
  const arquivo = join(pasta, 'luva3d.mjs')
  writeFileSync(arquivo, code)
  return import(pathToFileURL(arquivo).href)
}

// ---- PNG e ICO ----

const TABELA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

function crc32(buf) {
  let c = 0xffffffff
  for (const byte of buf) c = TABELA_CRC[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function pedaco(tipo, dados) {
  const tamanho = Buffer.alloc(4)
  tamanho.writeUInt32BE(dados.length)
  const corpo = Buffer.concat([Buffer.from(tipo, 'ascii'), dados])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(corpo))
  return Buffer.concat([tamanho, corpo, crc])
}

/** PNG RGBA de `lado` x `lado` a partir dos pixels crus. */
function png(lado, rgba) {
  const linhas = Buffer.alloc(lado * (lado * 4 + 1))
  for (let y = 0; y < lado; y++) rgba.copy(linhas, y * (lado * 4 + 1) + 1, y * lado * 4, (y + 1) * lado * 4)
  const cabecalho = Buffer.alloc(13)
  cabecalho.writeUInt32BE(lado, 0)
  cabecalho.writeUInt32BE(lado, 4)
  cabecalho.set([8, 6, 0, 0, 0], 8) // 8 bits, RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pedaco('IHDR', cabecalho),
    pedaco('IDAT', deflateSync(linhas, { level: 9 })),
    pedaco('IEND', Buffer.alloc(0)),
  ])
}

/** ICO com PNG dentro de cada tamanho (aceito pelo Windows desde o Vista). */
function ico(lados, pngs) {
  const cabecalho = Buffer.alloc(6)
  cabecalho.writeUInt16LE(1, 2)
  cabecalho.writeUInt16LE(lados.length, 4)
  let posicao = 6 + 16 * lados.length
  const entradas = lados.map((lado, i) => {
    const e = Buffer.alloc(16)
    e[0] = lado >= 256 ? 0 : lado
    e[1] = lado >= 256 ? 0 : lado
    e.writeUInt16LE(1, 4)
    e.writeUInt16LE(32, 6)
    e.writeUInt32LE(pngs[i].length, 8)
    e.writeUInt32LE(posicao, 12)
    posicao += pngs[i].length
    return e
  })
  return Buffer.concat([cabecalho, ...entradas, ...pngs])
}

async function modoPai() {
  const pasta = mkdtempSync(join(tmpdir(), 'icone-maozinha-'))
  try {
    const luva = await carregarLuva(pasta)
    const lados = [...new Set([LADO_PNG, ...LADOS_ICO])]
    // O desenho de cada lado: ate 64 px o proprio tamanho (contorno e modelo pequeno certos para ele);
    // acima, o do 64 em escala. Pose de descanso: giro 0, sem salto.
    const itens = lados.map((lado) => ({
      id: `l${lado}`,
      lado,
      interno: svgInterno(luva.desenharLuva(Math.min(lado, TAMANHO_BASE), 0, 0), luva.TINTA),
    }))
    const trabalho = join(pasta, 'trabalho.json')
    writeFileSync(trabalho, JSON.stringify({ pasta, itens }))

    const electron = createRequire(join(RAIZ, 'package.json'))('electron') // caminho do .exe
    const env = { ...process.env }
    delete env.ELECTRON_RUN_AS_NODE // ligado no terminal do VS Code: faz o Electron virar Node e sair
    const r = spawnSync(electron, [fileURLToPath(import.meta.url), trabalho], { env, stdio: 'inherit', timeout: 120000 })
    if (r.status !== 0) throw new Error(`o Electron saiu com ${r.status ?? r.signal ?? r.error}`)

    const pixels = (lado) => readFileSync(join(pasta, `l${lado}.rgba`))
    const amostras = process.argv.indexOf('--amostras')
    if (amostras > 0 && process.argv[amostras + 1]) {
      const alvo = resolve(process.argv[amostras + 1])
      mkdirSync(alvo, { recursive: true })
      for (const lado of lados) writeFileSync(join(alvo, `icone-${lado}.png`), png(lado, pixels(lado)))
      writeFileSync(join(alvo, 'relatorio.json'), readFileSync(join(pasta, 'relatorio.json')))
      console.log(`amostras em ${alvo}`)
    }
    mkdirSync(join(RAIZ, 'build'), { recursive: true })
    writeFileSync(join(RAIZ, 'build/icon.png'), png(LADO_PNG, pixels(LADO_PNG)))
    writeFileSync(join(RAIZ, 'build/icon.ico'), ico(LADOS_ICO, LADOS_ICO.map((l) => png(l, pixels(l)))))
    console.log('build/icon.png e build/icon.ico gerados')
  } finally {
    rmSync(pasta, { recursive: true, force: true })
  }
}

if (process.versions.electron) {
  // sem await no topo: o Electron so dispara o "ready" depois de o modulo principal terminar de carregar
  modoFilho().catch((erro) => {
    console.error(erro)
    process.exit(1)
  })
} else await modoPai()
