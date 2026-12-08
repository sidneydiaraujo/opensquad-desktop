// Tema da tela que o main guarda para a janela nascer na cor certa (F1b). Funcoes puras: o handler
// (handlers/app.ts) e o window.ts leem e gravam o arquivo <userData>\aparencia.json.
import { z } from 'zod'
import { FUNDO_DA_JANELA, TEMA_DA_JANELA_PADRAO, TEMAS_DA_JANELA, type TemaDaJanela } from '../../shared/tema'

/** Entrada do canal `app:aparenciaJanela`: so o nome do tema, nunca cor nem caminho. */
export const EsquemaAparenciaJanela = z.object({ tema: z.enum(TEMAS_DA_JANELA) })

export const fundoDaJanela = (tema: TemaDaJanela): string => FUNDO_DA_JANELA[tema]

/** Arquivo ausente, estragado ou com outro valor = o tema padrao (claro). */
export function lerTemaDaJanela(texto: string | null): TemaDaJanela {
  if (texto === null) return TEMA_DA_JANELA_PADRAO
  try {
    const r = EsquemaAparenciaJanela.safeParse(JSON.parse(texto))
    return r.success ? r.data.tema : TEMA_DA_JANELA_PADRAO
  } catch {
    return TEMA_DA_JANELA_PADRAO
  }
}

export const textoDaAparenciaJanela = (tema: TemaDaJanela): string => JSON.stringify({ tema })
