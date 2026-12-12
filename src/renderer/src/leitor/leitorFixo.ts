// O leitor de arquivos fica fixo (alfinete, T44.3)? Vale para o PC todo (preferencias da tela), como o alfinete da gaveta
// (lateral/gaveta.ts). Fixo: o leitor fica aberto e a lousa comeca depois dele (estilos/leitor.css), em vez de ele
// flutuar por cima dos quadros. Solto (o padrao): flutua como sempre. Puro: o hook que liga isto a tela e useLeitorFixo.
import { armazemPadrao, type Guardar } from '../preferencia'

export const CHAVE_LEITOR_FIXO = 'lousa.leitorFixo'

/** Fixo so se foi gravado fixo; nada gravado ou armazenamento quebrado = solto. */
export function lerLeitorFixo(armazem: Guardar | null = armazemPadrao()): boolean {
  try {
    return armazem?.getItem(CHAVE_LEITOR_FIXO) === 'sim'
  } catch {
    return false
  }
}

export function gravarLeitorFixo(fixo: boolean, armazem: Guardar | null = armazemPadrao()): void {
  try {
    armazem?.setItem(CHAVE_LEITOR_FIXO, fixo ? 'sim' : 'nao')
  } catch {
    // vale so ate fechar o app
  }
}

/** A largura do leitor como o CSS a recebe (`--leitor-largura`, soma da margem da lousa): pixels inteiros, nunca negativos. */
export const larguraParaCss = (px: number): string => `${Math.max(0, Math.round(Number.isFinite(px) ? px : 0))}px`
