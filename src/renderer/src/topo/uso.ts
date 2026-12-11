// Textos e cores das barras de uso da conta (T20.2): "Sessão 42% · zera em 2h10".
import { ehClaude, type Limite, type Provedor, type UsoConta } from '../../../shared/model'
import { usoVigente } from '../../../shared/uso'

const MINUTO = 60_000
const HORA = 60 * MINUTO
/** Dado com mais de 1 h fica em cinza: a conta pode ter gastado mais em outro lugar. */
export const VELHO_MS = HORA
/** Os mesmos limiares do anel de contexto (T18.1). */
export const ALERTA = 70
export const PERIGO = 90
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

export type NivelUso = 'normal' | 'alerta' | 'perigo'

export function nivelDoUso(usado: number): NivelUso {
  if (usado >= PERIGO) return 'perigo'
  return usado >= ALERTA ? 'alerta' : 'normal'
}

const doisDigitos = (n: number): string => String(n).padStart(2, '0')

/** Quando zera, curto, para o mostrador da barra de cima (A4): "35 min", "2h10" ou "sex 09:00". */
export function quandoZera(zeraEm: number, agora: number): string {
  const falta = Math.max(0, zeraEm - agora)
  const minutos = Math.ceil(falta / MINUTO)
  if (minutos < 60) return `${minutos} min`
  if (falta < 24 * HORA) return `${Math.floor(minutos / 60)}h${doisDigitos(minutos % 60)}`
  const d = new Date(zeraEm)
  return `${DIAS[d.getDay()]} ${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`
}

/** "zera em 35 min", "zera em 2h10" (menos de um dia) ou "zera sex 09:00". */
export function textoZera(zeraEm: number, agora: number): string {
  const quando = quandoZera(zeraEm, agora)
  return zeraEm - agora < 24 * HORA ? `zera em ${quando}` : `zera ${quando}`
}

/** "visto agora", "visto há 12 min", "visto há 2 h". */
export function textoVisto(quando: number, agora: number): string {
  const minutos = Math.floor(Math.max(0, agora - quando) / MINUTO)
  if (minutos < 1) return 'visto agora'
  return minutos < 60 ? `visto há ${minutos} min` : `visto há ${Math.floor(minutos / 60)} h`
}

function linha(nome: string, limite: Limite | null, agora: number): string | null {
  if (!limite) return null
  const zera = limite.zeraEm === null ? '' : ` · ${textoZera(limite.zeraEm, agora)}`
  return `${nome} ${limite.usado}%${zera}`
}

export interface VistaUso {
  /** `zera`: "2h04", "sex 03:00" (quandoZera); `zeraTexto`: "zera em 2h04", "zera sex 03:00"; null se o Claude nao disse. */
  barras: Array<{ nome: string; usado: number; nivel: NivelUso; zera: string | null; zeraTexto: string | null }>
  linhas: string[]
  visto: string
  velho: boolean
}

/** null = sem dado ainda (nenhum agente da conta falou) ou conta sem plano (sem limites). */
export function vistaDoUso(bruto: UsoConta | undefined, agora: number): VistaUso | null {
  if (!bruto) return null
  const uso = usoVigente(bruto, agora)
  const pares = [
    ['Sessão', uso.cincoHoras],
    ['Semana', uso.semana],
  ] as const
  const barras = pares.flatMap(([nome, l]) =>
    l
      ? [
          {
            nome,
            usado: l.usado,
            nivel: nivelDoUso(l.usado),
            zera: l.zeraEm === null ? null : quandoZera(l.zeraEm, agora),
            zeraTexto: l.zeraEm === null ? null : textoZera(l.zeraEm, agora),
          },
        ]
      : [],
  )
  if (barras.length === 0) return null
  return {
    barras,
    linhas: pares.map(([nome, l]) => linha(nome, l, agora)).filter((x): x is string => x !== null),
    visto: textoVisto(uso.quando, agora),
    velho: agora - uso.quando > VELHO_MS,
  }
}

/**
 * Conta PRO (F44): a que tem dado de limite de uso (sessao ou semana) que o Claude mandou. Empresa sem uso
 * ainda, Codex e OpenCode nao tem e ficam de fora do topo e do painel.
 */
export const ehContaPro = (vista: VistaUso | null | undefined): vista is VistaUso => vista != null

export interface ContaPro<P> {
  perfil: P
  vista: VistaUso
}

/** As contas PRO na ordem da lista de contas, cada uma com a sua vista do uso. So o Claude manda o dado. */
export function contasPro<P extends { id: string; provedor: Provedor }>(
  perfis: readonly P[],
  usos: ReadonlyMap<string, UsoConta>,
  agora: number,
): Array<ContaPro<P>> {
  return perfis.flatMap((perfil) => {
    const vista = ehClaude(perfil.provedor) ? vistaDoUso(usos.get(perfil.id), agora) : null
    return ehContaPro(vista) ? [{ perfil, vista }] : []
  })
}
