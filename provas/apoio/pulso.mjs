// Programa que escreve um numero maior num arquivo a cada 200 ms (prova `dormir`): se o numero para, o programa parou.
import { writeFileSync } from 'node:fs'
let n = 0
setInterval(() => writeFileSync(process.argv[2], String(++n)), 200)
