// Ids de blocos que acabaram de nascer na tela: frame pelo Ctrl+K (o titulo abre em edicao, T39.6) e sticky solto
// de um conector (o campo insiste no foco, T39.7). So existe na tela.
const ids = new Set<string>()

export const marcarRecemCriado = (id: string): void => void ids.add(id)
export const eraRecemCriado = (id: string): boolean => ids.has(id)
export const esquecerRecemCriado = (id: string): void => void ids.delete(id)
