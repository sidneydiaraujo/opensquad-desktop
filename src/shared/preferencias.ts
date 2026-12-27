// Preferencias da tela guardadas pelo main em <userData>\preferencias.json (Fatia 46): regra pura, sem
// Node nem Electron (a tela e o main usam as mesmas funcoes). Cada valor e um texto, como no antigo
// localStorage; quem le (fonte.ts, tema.ts, gaveta.ts...) continua validando o formato do proprio campo.

/** Lista fechada: so estas chaves existem. O que nao esta aqui nunca entra no arquivo. */
export const CHAVES_PREFERENCIAS = [
  'lousa.aparencia', // letra, paleta e entrelinha dos terminais
  'lousa.fontes', // tamanho da letra de cada terminal
  'lousa.tema', // claro ou escuro
  'lousa.destaque', // cor de destaque
  'lousa.contexto', // anel de contexto e compactar sozinho
  'lousa.explorador', // pastas abertas na arvore
  'lousa.gaveta', // gaveta aberta na lateral
  'lousa.gavetaFixa', // alfinete da gaveta
  'lousa.lateralRecolhida', // preferencia antiga da lateral
  'lousa.leitorFixo', // alfinete do leitor
  'lousa.leitor.largura', // largura do leitor
  'lousa.leitor.pagina', // pagina HTML abre na tela toda ('ampla') ou no painel (D116)
  'lousa.minimapaRecolhido', // minimapa minimizado
  'lousa.kanbanVivo', // etiqueta do kanban ao vivo: aberta e modo de cada quadro (JSON, Fatia 47)
  'lousa.esquema', // direcao do Organizar e "Manter organizado" (JSON, Fatia 53)
  'lousa.ambiente', // o que o usuario tirou da tela (lista em JSON, Fatia 54)
  'lousa.barra', // barra da esquerda: 'fixa' ou 'recolhe' (D113)
  'config.juntarTimeDesligado', // "Juntar o time" no menu da linha
] as const

export type ChavePreferencia = (typeof CHAVES_PREFERENCIAS)[number]

/** Cada valor guardado, em letras. Teto generoso: a letra de muitos terminais cabe folgada. */
export const LIMITE_VALOR_PREFERENCIA = 100_000

export type Preferencias = Partial<Record<ChavePreferencia, string>>

export const ehChavePreferencia = (chave: unknown): chave is ChavePreferencia =>
  typeof chave === 'string' && (CHAVES_PREFERENCIAS as readonly string[]).includes(chave)

/**
 * Deixa so o que presta: chave da lista com valor em texto dentro do limite. Valor ruim cai no padrao so no
 * proprio campo (some do arquivo); os outros campos ficam como estavam.
 */
export function limparPreferencias(bruto: unknown): Preferencias {
  const limpo: Preferencias = {}
  if (bruto === null || typeof bruto !== 'object' || Array.isArray(bruto)) return limpo
  for (const [chave, valor] of Object.entries(bruto)) {
    if (ehChavePreferencia(chave) && typeof valor === 'string' && valor.length <= LIMITE_VALOR_PREFERENCIA) {
      limpo[chave] = valor
    }
  }
  return limpo
}

/** Une dois conjuntos: o que ja existe em `base` ganha; `novas` so preenche o que falta (migracao, so uma vez). */
export function completarPreferencias(base: Preferencias, novas: unknown): Preferencias {
  return { ...limparPreferencias(novas), ...limparPreferencias(base) }
}

/** Conteudo do arquivo: arquivo ausente, estragado ou que nao e um objeto vira vazio (tudo no padrao). */
export function lerTextoDasPreferencias(texto: string | null): Preferencias {
  if (texto === null) return {}
  try {
    return limparPreferencias(JSON.parse(texto))
  } catch {
    return {}
  }
}

export const textoDasPreferencias = (valores: Preferencias): string => JSON.stringify(valores, null, 2)

/** O que a tela ainda tem no antigo armazenamento do navegador, so das chaves da lista (migracao da primeira abertura). */
export function daMigracao(lerAntigo: (chave: ChavePreferencia) => string | null): Preferencias {
  const achado: Preferencias = {}
  for (const chave of CHAVES_PREFERENCIAS) {
    const valor = lerAntigo(chave)
    if (typeof valor === 'string' && valor.length <= LIMITE_VALOR_PREFERENCIA) achado[chave] = valor
  }
  return achado
}
