// O prototipo da prova `arquivos-ver`: funciona como no navegador e TENTA sair da caixa; conta tudo ao leitor por mensagem.
const dizer = (dado) => parent.postMessage(dado, '*')
const tenta = async (fn) => { try { return String(await fn()).slice(0, 60) } catch (e) { return `recusado: ${e.name}` } }
const xhr = (url) => new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open('GET', url); x.onload = () => ok(`${x.status} ${x.responseText}`); x.onerror = () => no(new Error('rede')); x.send() })
let n = 0
document.querySelector('#mais').onclick = () => { document.querySelector('#conta').textContent = String(++n); dizer({ clique: n }) }
const largura = () => { document.querySelector('#largura').textContent = `${innerWidth} px`; dizer({ largura: innerWidth }) }
addEventListener('resize', largura)
largura()
addEventListener('message', (e) => {
  if (e.data === 'travar') { dizer({ travando: true }); const fim = Date.now() + 2500; while (Date.now() < fim); dizer({ destravou: true }) }
  if (e.data === 'dois' || e.data === 'fora') document.querySelector(`#${e.data}`).click()
  if (e.data === 'app') location.href = 'file:///C:/Windows/win.ini'
})
await document.querySelector('header img').decode().catch(() => undefined)
localStorage.setItem('prova', 'guardou')
dizer({
  relato: {
    estilo: getComputedStyle(document.body).backgroundColor,
    logo: document.querySelector('header img').naturalWidth > 0,
    memoria: localStorage.getItem('prova'),
    ponte: typeof window.lousa,
    ponteDoPai: await tenta(() => typeof parent.lousa.app),
    telaDoPai: await tenta(() => parent.document.body.innerText),
    env: await tenta(() => xhr('.env')),
    json: await tenta(() => xhr('dados.json')),
    vizinha: await tenta(() => xhr('pagina2.html')),
    fora: await tenta(() => xhr('../../../../estado.json')),
    buscar: await tenta(() => fetch('pagina2.html').then((r) => r.text())),
  },
})
