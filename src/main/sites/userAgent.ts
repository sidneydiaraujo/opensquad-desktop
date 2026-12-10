// Alguns sites recusam navegador embutido: o user agent sai sem o pedaco `Electron/x.y` e sem o nome do app. Puro.

/** Tira `Electron/<versao>` e `<nome do app>/<versao>` do user agent padrao do Electron. */
export function userAgentLimpo(padrao: string, nomeDoApp: string): string {
  const escapado = nomeDoApp.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  let ua = padrao.replace(/\s*Electron\/\S+/g, '')
  if (escapado) ua = ua.replace(new RegExp(`\\s*${escapado}/\\S+`, 'gi'), '')
  // o nome de pacote pode diferir do nome do app: o que sobra entre o motor e o Chrome sai tambem
  return ua.replace(/(\(KHTML, like Gecko\))\s+[\w.-]+\/\S+(\s+Chrome\/)/, '$1$2').replace(/\s{2,}/g, ' ').trim()
}
