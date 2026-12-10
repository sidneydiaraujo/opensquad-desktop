// A pagina de teste do cenario `quadro-site` (CG-D2b, D91): um servidor http de Node puro, so em 127.0.0.1 e numa
// porta livre, que o rodar.mjs sobe antes do app e fecha no fim. O app recebe `--site-de-prova=<origem>` e todos os
// quadros de site abrem esta pagina no lugar do site de verdade (so em prova: src/main/sites/lista.ts).
//
// A pagina tem um titulo, um texto, um link e um botao para `https://exemplo.invalid/fora` (fora da lista: o main
// para a navegacao e avisa `fora-da-lista`). A view nativa nao recebe o mouse que a prova manda a janela
// (`sendInputEvent` vai ao HTML do app, nao a pagina de dentro da view) e a tela do app nao pode falar com o servidor
// (a CSP dela so deixa 'self'), entao o "clique" no link e a propria pagina clicando nele: ela pergunta ao servidor
// a cada 200 ms se o rodar.mjs mandou (`disparar()`, que o rodar.mjs chama quando o cenario tira a foto "antes do link").
import { createServer } from 'node:http'

const PAGINA = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Página de prova do Mãozinha</title>
<style>
  body { margin: 0; padding: 36px 40px; font: 18px/1.5 'Segoe UI', system-ui, sans-serif; color: #1f2128; background: #eef4ff; }
  h1 { margin: 0 0 12px; font-size: 30px; }
  a, button { font: inherit; }
  button { padding: 8px 16px; cursor: pointer; }
</style>
</head>
<body>
<h1 id="titulo">Página de prova</h1>
<p id="texto">Este é um site de mentira, servido pelo teste do Mãozinha. Nada daqui vem da internet.</p>
<p><a id="fora" href="https://exemplo.invalid/fora">Um link para fora da lista</a></p>
<p><button id="botao" onclick="location.href='https://exemplo.invalid/fora'">Ir para fora da lista</button></p>
<script>
  setInterval(() => {
    fetch('/gatilho').then((r) => r.text()).then((t) => { if (t === 'sim') document.getElementById('fora').click() }).catch(() => {})
  }, 200)
</script>
</body>
</html>`

/** Sobe o servidor. Devolve a origem (`http://127.0.0.1:<porta>`), o que o servidor viu e o `fechar`. */
export async function iniciarSiteDeProva() {
  const visto = { paginaPedida: 0, gatilhosPedidos: 0, gatilhosEntregues: 0 }
  let armado = false
  const servidor = createServer((req, res) => {
    const caminho = (req.url ?? '/').split('?')[0]
    if (caminho === '/gatilho') {
      const sim = armado
      if (sim) visto.gatilhosEntregues++
      armado = false
      res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' })
      res.end(sim ? 'sim' : 'nao')
    } else if (caminho === '/') {
      visto.paginaPedida++
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
      res.end(PAGINA)
    } else {
      res.writeHead(404)
      res.end()
    }
  })
  await new Promise((ok, falhou) => {
    servidor.once('error', falhou)
    servidor.listen(0, '127.0.0.1', ok)
  })
  servidor.unref()
  const { port } = servidor.address()
  return {
    origem: `http://127.0.0.1:${port}`,
    visto,
    /** A pagina clica no link na proxima pergunta dela (a cada 200 ms). */
    disparar: () => {
      armado = true
      visto.gatilhosPedidos++
    },
    fechar: () => new Promise((ok) => (servidor.closeAllConnections?.(), servidor.close(() => ok()))),
  }
}
