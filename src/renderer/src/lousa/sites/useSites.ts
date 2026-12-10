// Tudo de quadro de site que a lousa precisa (CG-D2b, D91), num hook so: o ouvinte do evento do main (um para todos),
// as acoes dos quadros (fechar, dormir, acordar, recarregar) e o "soltou o arraste ou o tamanho": a caixa nova vai
// ao main (`site.mover`). Quem mostra a pagina em cima do corpo e `useViewDoSite`, dentro de cada no.
import type { Node, NodeChange } from '@xyflow/react'
import { useCallback, useEffect, useMemo, useRef, type Dispatch, type SetStateAction } from 'react'
import type { EstadoTela } from '../../../../shared/model'
import { mensagemDe } from '../../componentes/erro'
import { caixaDoNo } from '../nos'
import { esquecerPaginaDeSite, registrarEventoDeSite } from './estadosDosSites'
import { comSono, semSite } from './estadoSites'
import type { AcoesSite } from './nosDeSites'

/** Espera depois de soltar: o no ja tem a posicao final e um arraste seguido de um redimensionar vira uma gravacao so. */
const ESPERA_MOVER_MS = 300

interface Opcoes {
  setEstado: Dispatch<SetStateAction<EstadoTela | null>>
  nos: readonly Node[]
  avisar(texto: string): void
}

/** Soltou o arraste ou o redimensionar? Os ids dos nos que terminaram. */
function idsQueTerminaram(mudancas: readonly NodeChange[]): string[] {
  return mudancas.flatMap((m) =>
    (m.type === 'position' && m.dragging === false) || (m.type === 'dimensions' && m.resizing === false) ? [m.id] : [],
  )
}

export function useSites({ setEstado, nos, avisar }: Opcoes): { acoes: AcoesSite; aoMudarNos(mudancas: readonly NodeChange[]): void } {
  // um ouvinte so para todos os quadros
  useEffect(() => window.lousa.site.aoEstado(registrarEventoDeSite), [])

  const acoes = useMemo<AcoesSite>(() => {
    const falhou = (e: unknown): void => avisar(mensagemDe(e))
    return {
      remover: (id) => {
        setEstado((e) => e && semSite(e, id))
        esquecerPaginaDeSite(id)
        window.lousa.site.remover(id).catch(falhou)
      },
      dormir: (id) => {
        setEstado((e) => e && comSono(e, id, true))
        esquecerPaginaDeSite(id)
        window.lousa.site.dormir(id).catch(falhou)
      },
      // a pagina reabre pelo `mostrar` de useViewDoSite: aqui so o quadro deixa de ser "dormindo"
      acordar: (id) => setEstado((e) => e && comSono(e, id, false)),
      recarregar: (id) => {
        window.lousa.site.recarregar(id).catch(falhou)
      },
    }
  }, [setEstado, avisar])

  const nosAtuais = useRef(nos)
  const pendentes = useRef(new Set<string>())
  const relogio = useRef<number | undefined>(undefined)
  useEffect(() => {
    nosAtuais.current = nos
  }, [nos])
  useEffect(() => () => window.clearTimeout(relogio.current), [])

  const aoMudarNos = useCallback(
    (mudancas: readonly NodeChange[]) => {
      const terminaram = idsQueTerminaram(mudancas)
      if (terminaram.length === 0) return
      for (const id of terminaram) pendentes.current.add(id)
      window.clearTimeout(relogio.current)
      relogio.current = window.setTimeout(() => {
        const ids = [...pendentes.current]
        pendentes.current.clear()
        for (const id of ids) {
          const no = nosAtuais.current.find((n) => n.id === id && n.type === 'site')
          if (no) window.lousa.site.mover(id, caixaDoNo(no)).catch((e: unknown) => avisar(mensagemDe(e)))
        }
      }, ESPERA_MOVER_MS)
    },
    [avisar],
  )

  return { acoes, aoMudarNos }
}
