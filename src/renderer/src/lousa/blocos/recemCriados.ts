// Ids de frames que acabaram de nascer pelo Ctrl+K: o titulo ja abre em edicao (T39.6). So existe na tela.
const ids = new Set<string>()

export const marcarRecemCriado = (id: string): void => void ids.add(id)
export const eraRecemCriado = (id: string): boolean => ids.has(id)
export const esquecerRecemCriado = (id: string): void => void ids.delete(id)
