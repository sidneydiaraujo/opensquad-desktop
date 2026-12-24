// Ctrl+V na lousa (Fatia 53): os blocos copiados aqui, ou o texto de varias linhas copiado fora. Vale o mais novo. Puro.

/** `noTexto`: o texto que ja estava na area de transferencia quando se copiou os blocos (null = nada copiado aqui). */
export function oQueColar(texto: string, noTexto: string | null): 'blocos' | 'lista' | null {
  const varias = texto.split('\n').filter((l) => l.trim()).length > 1
  if (noTexto === null) return varias ? 'lista' : null
  // o texto mudou depois da copia dos blocos: e ele que a pessoa quer agora
  return varias && texto !== noTexto ? 'lista' : 'blocos'
}
