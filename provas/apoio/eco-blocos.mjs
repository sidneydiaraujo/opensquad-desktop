// "Claude falso" da prova bloco-agente (T40.5): roda como claude.exe (o node copiado com esse nome), diz
// "parado" pelo OSC 7501 e, a cada mensagem (um Enter fora de uma colagem), mostra o que chegou:
//   RECEBI n COLAGEM=sim|nao FORA=<letras fora das marcas> ESC=<ESC dentro> TAM=<letras> CANVAS=<nodes>/<edges>
//   TEXTO: <a parte em markdown, antes do <json-canvas>, com cada quebra de linha virando ⏎>
// A tela da prova nao le arquivo; por isso a conferencia sai no terminal. Nao usa conta nem rede.
import { StringDecoder } from 'node:string_decoder'

const ESC = '\x1b'
const BEL = '\x07'
const INICIO = `${ESC}[200~`
const FIM = `${ESC}[201~`
const osc = (corpo) => process.stdout.write(`${ESC}]7501;${corpo}:app=claude-code${BEL}`)

let recebidas = 0

function canvas(corpo) {
  const m = /<json-canvas>(.*)<\/json-canvas>$/s.exec(corpo)
  if (!m) return 'nenhum'
  try {
    const j = JSON.parse(m[1])
    return `${j.nodes.length}/${j.edges.length}`
  } catch {
    return 'quebrado'
  }
}

function recebeu(bruto) {
  const comeca = bruto.indexOf(INICIO)
  const termina = bruto.lastIndexOf(FIM)
  const colagem = comeca >= 0 && termina > comeca
  const corpo = colagem ? bruto.slice(comeca + INICIO.length, termina) : bruto
  const fora = colagem ? comeca + (bruto.length - termina - FIM.length) : bruto.length
  const escs = corpo.split(ESC).length - 1
  const md = corpo.split('<json-canvas>')[0].replace(/\n/g, '⏎')
  process.stdout.write(
    `\r\nRECEBI ${++recebidas} COLAGEM=${colagem ? 'sim' : 'nao'} FORA=${fora} ESC=${escs} TAM=${corpo.length} CANVAS=${canvas(corpo)}\r\n`,
  )
  process.stdout.write(`TEXTO: ${md}\r\nFIM ${recebidas}\r\n`)
  osc('state=working')
  setTimeout(() => osc('state=idle'), 600)
}

process.stdin.setRawMode(true)
process.stdin.resume()
const decodificar = new StringDecoder('utf8')
let mensagem = ''
process.stdin.on('data', (d) => {
  for (const c of decodificar.write(d)) {
    if (c === '\x03') process.exit(0)
    const dentro = mensagem.lastIndexOf(INICIO) > mensagem.lastIndexOf(FIM)
    if (c === '\r' && !dentro) {
      recebeu(mensagem)
      mensagem = ''
    } else mensagem += c
  }
})
process.stdout.write('ECO DOS BLOCOS PRONTO\r\n')
setTimeout(() => osc('state=idle'), 500)
