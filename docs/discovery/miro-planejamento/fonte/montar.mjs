// node montar.mjs — junta tudo em ../prototipo.html (abre com dois cliques, sem internet) e escreve ../de-para.md.
import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const aqui = (p) => fileURLToPath(new URL(p, import.meta.url))
const bundle = async (o) => (await build({ bundle: true, write: false, logLevel: 'error', loader: { '.woff2': 'dataurl' }, ...o })).outputFiles[0].text
const js = await bundle({ entryPoints: [aqui('principal.js')], format: 'iife', minify: true, charset: 'utf8', define: { 'process.env.NODE_ENV': '"production"' } })
const temas = await bundle({ stdin: { contents: "export { CLARO } from '../../../../src/renderer/src/temas/claro'; export { ESCURO } from '../../../../src/renderer/src/temas/escuro'", resolveDir: aqui('.') }, format: 'esm' })
const { CLARO, ESCURO } = await import('data:text/javascript;base64,' + Buffer.from(temas).toString('base64'))
const vars = (t) => Object.entries(t).map(([k, v]) => `--${k}:${v}`).join(';')
const cores = ['amarelo', 'laranja', 'vermelho', 'rosa', 'roxo', 'azul', 'verde', 'cinza', 'branco', 'giz'].map((c) => `.cor-${c}{--bloco-cor:var(--bloco-${c});--bloco-contorno:var(--bloco-contorno-${c})}`).join('') + '.b-sticky{background:var(--bloco-cor)}'
const css = `:root{${vars(CLARO)}}:root[data-tema=escuro]{color-scheme:dark;${vars(ESCURO)}}` + cores + (await bundle({ entryPoints: [aqui('estilo.css')], minify: true }))
const html = readFileSync(aqui('pagina.html'), 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js.replaceAll('</script', '<\\/script'))
writeFileSync(aqui('../prototipo.html'), html)

const { MELHORIAS, LEVAS } = await import('./melhorias.js')
const { DEPARA, SITUACAO, CERTEZA, FONTES } = await import('./depara.js')
const linhas = DEPARA.flatMap(([, l]) => l)
const limpo = (t) => t.replace(/<[^>]+>/g, '')
const md = `# De-para: planejamento no Miro e no Mãozinha (23/12/2026)

> Gerado por \`fonte/montar.mjs\` a partir de \`fonte/depara.js\` e \`fonte/melhorias.js\`. Não edite aqui.

Para testar tudo com o mouse, abra \`prototipo.html\` nesta pasta. **Nada disto está no app.**

## Resumo

${Object.entries(SITUACAO).map(([k, v]) => `- ${v}: ${linhas.filter((l) => l[2] === k).length}`).join('\n')}

## Até onde vai a evidência

- O Miro não está instalado neste PC e roda no site; não havia arquivo dele para examinar.
- A ajuda do Miro recusa leitura automática (erro 403). Usei os trechos que a busca devolve, sem abrir as páginas inteiras e sem usar o Miro.
- O lado do Mãozinha vem do código desta branch.
- "${CERTEZA.aberto}" quer dizer que não achei a função nos trechos lidos, não que o Miro não a tenha.

## Função por função

| No Miro | Certeza | No Mãozinha hoje | Situação | Proposta |
|---|---|---|---|---|
${DEPARA.map(([g, ls]) => `| **${g}** | | | | |\n` + ls.map(([m, n, s, c, p, nota]) => `| ${m} | ${CERTEZA[c]} | ${n} | ${SITUACAO[s]} | ${[p ? `**${p}. ${MELHORIAS[p - 1].nome}**` : '', nota ?? ''].filter(Boolean).join('. ')} |`).join('\n')).join('\n')}

## As 17 melhorias

${[1, 2, 3].map((l) => `### ${LEVAS[l]}\n\n| # | Melhoria | De onde veio | Tamanho | O que faz | Avaliação |\n|---|---|---|---|---|---|\n` + MELHORIAS.filter((m) => m.leva === l).map((m) => `| ${m.n} | ${m.nome} | ${m.origem} | ${m.tam} | ${limpo(m.resumo)} | ${limpo(m.parecer)} |`).join('\n')).join('\n\n')}

## Fontes

${FONTES.map(([n, u]) => `- [${n}](${u})`).join('\n')}
`
writeFileSync(aqui('../de-para.md'), md)
console.log(`prototipo.html ${Math.round(html.length / 1024)} KB; ${linhas.length} linhas no de-para`)
