import type { NodeChange, ReactFlowInstance, XYPosition } from '@xyflow/react'
import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react'
import { documentoVazio, novoIdBloco, type Bloco, type DocumentoBlocos } from '../../../../shared/blocos'
import type { Op } from '../../../../shared/blocos/ops'
import { mensagemDe } from '../../componentes/erro'
import { aoPedirNovoBloco, type TipoBlocoNovo } from '../foco'
import { caixaDoNo } from '../nos'
import type { NoLousa } from '../notas'
import { mesclarOps, montarNosDeBlocos, type AcoesBloco, type BlocoNo } from './nosDeBlocos'

interface Opcoes {
  instancia: RefObject<ReactFlowInstance<NoLousa> | null>
  area: RefObject<HTMLDivElement | null>
  nos: NoLousa[]
  setNos: Dispatch<SetStateAction<NoLousa[]>>
  avisar(texto: string): void
}

const NOVO: Record<'sticky' | 'forma' | 'texto', { largura: number; altura: number }> = {
  sticky: { largura: 200, altura: 200 },
  forma: { largura: 220, altura: 140 },
  texto: { largura: 280, altura: 60 },
}

/** Bloco novo no ponto dado (centro da caixa), em cima dos outros. Puro. */
export function novoBloco(tipo: keyof typeof NOVO, centro: { x: number; y: number }, zAcima: number): Bloco {
  const { largura, altura } = NOVO[tipo]
  const base = {
    id: novoIdBloco(),
    caixa: { x: Math.round(centro.x - largura / 2), y: Math.round(centro.y - altura / 2), largura, altura },
    z: zAcima,
    rev: 0,
    origem: { de: 'usuario' as const },
  }
  if (tipo === 'sticky') return { ...base, tipo, texto: '', cor: 'amarelo' }
  if (tipo === 'forma') return { ...base, tipo, forma: 'retangulo', texto: '', cor: 'azul', borda: 'azul' }
  return { ...base, tipo, texto: '', tamanho: 'm' }
}

/** Ids que o usuario acabou de soltar ou de redimensionar. */
function idsQueTerminaram(mudancas: NodeChange[]): Set<string> {
  const ids = new Set<string>()
  for (const m of mudancas) {
    if ((m.type === 'position' && m.dragging === false) || (m.type === 'dimensions' && m.resizing === false)) ids.add(m.id)
  }
  return ids
}

const mesmaCaixa = (a: Bloco['caixa'], b: Bloco['caixa']): boolean =>
  a.x === b.x && a.y === b.y && a.largura === b.largura && a.altura === b.altura

/** O que as mudancas do React Flow ja disseram sobre cada no, mesmo que a tela ainda nao tenha renderizado. */
export type Pendentes = Map<string, { position?: XYPosition; width?: number; height?: number }>

/** Guarda a ultima posicao e o ultimo tamanho de cada no que o React Flow mexeu. */
export function lembrarPendentes(pendentes: Pendentes, mudancas: NodeChange[]): void {
  for (const m of mudancas) {
    if (m.type === 'position' && m.position) pendentes.set(m.id, { ...pendentes.get(m.id), position: m.position })
    if (m.type === 'dimensions' && m.dimensions) {
      pendentes.set(m.id, { ...pendentes.get(m.id), width: m.dimensions.width, height: m.dimensions.height })
    }
  }
}

/** Os nos com o que ainda nao chegou da renderizacao por cima (so os ids dados). */
export function sobrePendentes(nos: NoLousa[], pendentes: Pendentes, ids: Set<string>): NoLousa[] {
  return nos.map((no) => (ids.has(no.id) && pendentes.has(no.id) ? { ...no, ...pendentes.get(no.id) } : no))
}

/** O `mover` do que o usuario acabou de soltar ou redimensionar: so quem mudou de verdade. Puro. */
export function moverDoQueMudou(mudancas: NodeChange[], nos: NoLousa[], doc: DocumentoBlocos): Op | null {
  const terminou = idsQueTerminaram(mudancas)
  if (terminou.size === 0) return null
  const porId = new Map(doc.blocos.map((b) => [b.id, b]))
  const caixas: Array<{ id: string; caixa: Bloco['caixa'] }> = []
  for (const no of nos) {
    const bloco = no.type === 'bloco' && terminou.has(no.id) ? porId.get(no.id) : undefined
    if (bloco && !mesmaCaixa(caixaDoNo(no), bloco.caixa)) caixas.push({ id: no.id, caixa: caixaDoNo(no) })
  }
  return caixas.length > 0 ? { op: 'mover', caixas } : null
}

/**
 * Blocos da lousa (F1, T37.4): o documento mora no main; aqui fica uma copia que acompanha `aoMudar`.
 * Os nos de bloco entram no `setNos` sem tocar nos de quadro e nota.
 */
/** A copia do documento na tela e o jeito de mandar operacoes ao main. */
function useDocumento(avisar: (texto: string) => void): {
  doc: DocumentoBlocos
  recargas: ReadonlyMap<string, number>
  docRef: RefObject<DocumentoBlocos>
  enviar(ops: Op[]): void
} {
  const [doc, setDoc] = useState<DocumentoBlocos>(documentoVazio)
  const [recargas, setRecargas] = useState<ReadonlyMap<string, number>>(new Map())
  const docRef = useRef(doc)
  const soLeitura = useRef(false)
  useEffect(() => {
    docRef.current = doc
  })
  const falhar = useCallback((e: unknown) => avisar(mensagemDe(e)), [avisar])

  const enviar = useCallback(
    (ops: Op[]) => {
      if (soLeitura.current) return
      window.lousa.blocos
        .aplicar(ops)
        .then((r) => {
          if (r.aviso) avisar(r.aviso)
          // rev-velha: outra mao mexeu primeiro; fica o texto que esta valendo
          const velhos = r.recusadas.filter((x) => x.motivo === 'rev-velha' && x.atual)
          if (velhos.length === 0) return
          const atuais = new Map(velhos.map((x) => [x.atual!.id, x.atual!]))
          setDoc((d) => ({ ...d, blocos: d.blocos.map((b) => atuais.get(b.id) ?? b) }))
          setRecargas((m) => new Map([...m, ...[...atuais.keys()].map((id): [string, number] => [id, (m.get(id) ?? 0) + 1])]))
          avisar('O texto deste bloco mudou em outro lugar; mostrei o que está valendo')
        })
        .catch(falhar)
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

/**
 * Blocos da lousa (F1, T37.4): o documento mora no main; aqui fica uma copia que acompanha `aoMudar`.
 * Os nos de bloco entram no `setNos` sem tocar nos de quadro e nota.
 */
export function useBlocos({ instancia, area, nos, setNos, avisar }: Opcoes): {
  aoMudarNos(mudancas: NodeChange<NoLousa>[]): void
  criarNoCentro(tipo: keyof typeof NOVO): void
} {
  const { doc, recargas, docRef, enviar } = useDocumento(avisar)
  const nosRef = useRef(nos)
  const pendentes = useRef<Pendentes>(new Map())
  useEffect(() => {
    nosRef.current = nos
  })

  const acoes = useMemo<AcoesBloco>(
    () => ({
      salvarTexto: (blocoId, texto) => {
        const bloco = docRef.current.blocos.find((b) => b.id === blocoId)
        if (!bloco) return
        const campos = bloco.tipo === 'frame' ? { titulo: texto } : { texto }
        enviar([{ op: 'atualizar', id: blocoId, revBase: bloco.rev, campos }])
      },
    }),
    [enviar, docRef],
  )

  useEffect(() => {
    setNos((atuais) => {
      const anteriores = new Map(atuais.filter((n): n is BlocoNo => n.type === 'bloco').map((n) => [n.id, n]))
      const novos = montarNosDeBlocos(doc, acoes, recargas, anteriores)
      // posicao e tamanho que o usuario acabou de ajustar valem ate o eco chegar; selecao tambem
      const mesclados = novos.map((n) => {
        const antigo = anteriores.get(n.id)
        if (!antigo || antigo === n) return antigo ?? n
        return { ...n, selected: antigo.selected, position: antigo.position, width: antigo.width, height: antigo.height, style: antigo.style }
      })
      return [...atuais.filter((n) => n.type !== 'bloco'), ...mesclados]
    })
  }, [doc, acoes, recargas, setNos])

  const aoMudarNos = useCallback(
    (mudancas: NodeChange<NoLousa>[]) => {
      // durante o arraste a tela pode renderizar menos vezes do que o React Flow muda: vale o ultimo que ele disse
      lembrarPendentes(pendentes.current, mudancas)
      const terminou = idsQueTerminaram(mudancas)
      const op = moverDoQueMudou(mudancas, sobrePendentes(nosRef.current, pendentes.current, terminou), docRef.current)
      for (const id of terminou) pendentes.current.delete(id)
      if (op) enviar([op])
    },
    [enviar, docRef],
  )

  const criarNoCentro = useCallback(
    (tipo: TipoBlocoNovo) => {
      const r = area.current?.getBoundingClientRect()
      const centro = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: 600, y: 400 }
      const naLousa = instancia.current?.screenToFlowPosition(centro) ?? centro
      const zAcima = docRef.current.blocos.reduce((m, b) => Math.max(m, b.z), -1) + 1
      enviar([{ op: 'criar', bloco: novoBloco(tipo, naLousa, zAcima) }])
    },
    [area, instancia, enviar, docRef],
  )

  // Ctrl+K "Novo sticky / Nova forma / Novo texto"
  useEffect(() => aoPedirNovoBloco(criarNoCentro), [criarNoCentro])

  return { aoMudarNos, criarNoCentro }
}
