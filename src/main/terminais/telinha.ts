// A tela do terminal como texto (Fatia 51): os programas redesenham so as letras que mudaram, entao tirar as cores da
// saida nao da para ler. Aqui so o que o ConPTY manda para posicionar e apagar; cor, titulo e modos nao importam.
// Serve para reconhecer a pergunta da pasta enquanto o agente abre; quem desenha de verdade e o xterm da tela.

/* eslint-disable no-control-regex */
const PECA = /\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b\[([0-9;?<>=]*)([@-~])|\x1b[()][A-Z0-9]|\x1b[^[\]()]|[\x00-\x1a\x1c-\x1f]|[^\x00-\x1f]/gu
/** Sequencia que ficou pela metade no fim do pedaco: espera o resto. */
const PELA_METADE = /\x1b(?:\[[0-9;?<>=]*|\][^\x07\x1b]*\x1b?|[()])?$/
/* eslint-enable no-control-regex */

export class Telinha {
  private linhas: string[][]
  private x = 0
  private y = 0
  private resto = ''

  constructor(
    private colunas: number,
    private altura: number,
  ) {
    this.linhas = this.vazias()
  }

  private vazias(): string[][] {
    return Array.from({ length: this.altura }, () => [])
  }

  /** O ConPTY redesenha tudo depois de mudar o tamanho. */
  tamanho(colunas: number, altura: number): void {
    this.colunas = colunas
    this.altura = altura
    this.linhas = Array.from({ length: altura }, (_, i) => this.linhas[i] ?? [])
    this.mover(this.x, this.y)
  }

  texto(): string {
    return this.linhas.map((l) => Array.from(l, (c) => c ?? ' ').join('').trimEnd()).join('\n')
  }

  escrever(dados: string): void {
    const tudo = this.resto + dados
    this.resto = PELA_METADE.exec(tudo)?.[0].slice(0, 4_000) ?? ''
    for (const m of tudo.slice(0, tudo.length - this.resto.length).matchAll(PECA)) {
      if (m[2]) this.comando(m[2], m[1] ?? '')
      else if (m[0].startsWith('\x1b')) continue
      else if (m[0] < ' ') this.controle(m[0])
      else this.letra(m[0])
    }
  }

  private letra(c: string): void {
    if (this.x >= this.colunas) {
      this.x = 0
      this.descer()
    }
    this.linhas[this.y]![this.x++] = c
  }

  private controle(c: string): void {
    if (c === '\r') this.x = 0
    else if (c === '\n') this.descer()
    else if (c === '\b') this.x = Math.max(0, this.x - 1)
  }

  private descer(): void {
    if (this.y < this.altura - 1) this.y++
    else {
      this.linhas.shift()
      this.linhas.push([])
    }
  }

  private mover(x: number, y: number): void {
    this.x = Math.min(this.colunas - 1, Math.max(0, x))
    this.y = Math.min(this.altura - 1, Math.max(0, y))
  }

  private apagar(y: number, de: number, ate: number): void {
    const linha = this.linhas[y]!
    for (let i = de; i < Math.min(ate, linha.length); i++) linha[i] = ' '
  }

  private apagarTela(modo: number): void {
    if (modo >= 2) this.linhas = this.vazias()
    else if (modo === 0) {
      this.apagar(this.y, this.x, this.colunas)
      for (let y = this.y + 1; y < this.altura; y++) this.linhas[y] = []
    }
  }

  private comando(letra: string, argumentos: string): void {
    if (/[?<>=]/.test(argumentos)) return
    const [a = 0, b = 0] = argumentos.split(';').map(Number)
    const n = a || 1
    const feitos: Record<string, () => void> = {
      H: () => this.mover((b || 1) - 1, n - 1),
      A: () => this.mover(this.x, this.y - n),
      B: () => this.mover(this.x, this.y + n),
      C: () => this.mover(this.x + n, this.y),
      D: () => this.mover(this.x - n, this.y),
      G: () => this.mover(n - 1, this.y),
      d: () => this.mover(this.x, n - 1),
      X: () => this.apagar(this.y, this.x, this.x + n),
      K: () => this.apagar(this.y, a === 0 ? this.x : 0, a === 1 ? this.x + 1 : this.colunas),
      J: () => this.apagarTela(a),
    }
    feitos[letra]?.()
  }
}
