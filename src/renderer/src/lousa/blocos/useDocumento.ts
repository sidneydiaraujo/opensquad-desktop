import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { documentoVazio, type DocumentoBlocos } from '../../../../shared/blocos'
import type { Op } from '../../../../shared/blocos/ops'
import type { RespostaAplicar } from '../../../../shared/ipcBlocos'
import { mensagemDe } from '../../componentes/erro'
import { aplicarEmLotes } from './emLotes'
import { lotesDoAgente, type LoteAgente } from './lotes'
import { mesclarOps } from './nosDeBlocos'

/** A copia do documento na tela e o jeito de mandar operacoes ao main (saiu do useBlocos na T38.3).
 * `enviar` devolve a resposta do main (ou null: so leitura ou erro, ja avisado). `aoLotes`: o que um agente
 * desenhou chegou (T42.5). */
export function useDocumento(avisar: (texto: string) => void, aoLotes?: (l: LoteAgente[]) => void): {
  doc: DocumentoBlocos
  recargas: ReadonlyMap<string, number>
  docRef: RefObject<DocumentoBlocos>
  enviar(ops: Op[]): Promise<RespostaAplicar | null>
} {
  const [doc, setDoc] = useState<DocumentoBlocos>(documentoVazio)
  const [recargas, setRecargas] = useState<ReadonlyMap<string, number>>(new Map())
  const docRef = useRef(doc)
  const soLeitura = useRef(false)
  const lotes = useRef(aoLotes)
  useEffect(() => {
    docRef.current = doc
    lotes.current = aoLotes
  })
  const falhar = useCallback((e: unknown) => avisar(mensagemDe(e)), [avisar])

  const enviar = useCallback(
    async (ops: Op[]): Promise<RespostaAplicar | null> => {
      if (soLeitura.current) return null
      try {
        const r = await aplicarEmLotes(ops, (parte) => window.lousa.blocos.aplicar(parte))
        if (r.aviso) avisar(r.aviso)
        // rev-velha: outra mao mexeu primeiro; fica o texto que esta valendo
        const velhos = r.recusadas.filter((x) => x.motivo === 'rev-velha' && x.atual)
        if (velhos.length > 0) {
          const atuais = new Map(velhos.map((x) => [x.atual!.id, x.atual!]))
          setDoc((d) => ({ ...d, blocos: d.blocos.map((b) => atuais.get(b.id) ?? b) }))
          setRecargas((m) => new Map([...m, ...[...atuais.keys()].map((id): [string, number] => [id, (m.get(id) ?? 0) + 1])]))
          avisar('O texto deste bloco mudou em outro lugar; mostrei o que está valendo')
        }
        return r
      } catch (e) {
        falhar(e)
        return null
      }
    },
    [avisar, falhar],
  )

  // carga + eco: o que o main aceita (inclusive do proprio aplicar) chega por aoMudar
  useEffect(() => {
    let carregado = false
    const antes: Op[][] = []
    const parar = window.lousa.blocos.aoMudar((ops) => {
      if (carregado) setDoc((d) => mesclarOps(d, ops))
      else antes.push(ops)
      const doAgente = lotesDoAgente(ops)
      if (doAgente.length > 0) lotes.current?.(doAgente)
    })
    window.lousa.blocos
      .listar()
      .then((r) => {
        soLeitura.current = r.soLeitura
        carregado = true
        setDoc(antes.reduce(mesclarOps, r.doc))
        if (r.aviso) avisar(r.aviso)
      })
      .catch(falhar)
    return parar
  }, [avisar, falhar])

  return { doc, recargas, docRef, enviar }
}
