// "OpenCode falso" da prova provedor-novo (CG-B, D92): o `opencode.cmd` da pasta falso-opencode da rodada chama este
// arquivo com o node de quem rodou a prova. Nao usa conta nem rede e nunca toca nas pastas do OpenCode de verdade.
// Limpa a tela e escreve UMA linha com o que o programa enxergou no ambiente:
//   VISTO XDG_CONFIG_HOME=<v>|XDG_DATA_HOME=<v>|...|FIM
// Variavel que nao existe sai como <nada> (assim "vazia" e "ausente" nao se confundem). Espera um `q` para sair.
const VARIAVEIS = [
  'XDG_CONFIG_HOME',
  'XDG_DATA_HOME',
  'XDG_CACHE_HOME',
  'XDG_STATE_HOME',
  'HOME',
  'USERPROFILE',
  'CLAUDE_CONFIG_DIR',
  'CODEX_HOME',
  'OPENAI_API_KEY',
  'OPENCODE_API_KEY',
  'LOUSA_PERFIL',
]

const ESC = '\x1b'
const visto = VARIAVEIS.map((nome) => `${nome}=${process.env[nome] ?? '<nada>'}`).join('|')
process.stdout.write(`${ESC}[2J${ESC}[H`)
process.stdout.write(`OPENCODE-FALSO PRONTO (argumentos: ${process.argv.length - 2})\r\n`)
process.stdout.write(`VISTO ${visto}|FIM\r\n`)

process.stdin.setEncoding('utf8')
process.stdin.on('data', (dados) => {
  if (dados.includes('q')) process.exit(0)
})
