import { useCallback, useMemo, useRef, type RefObject } from 'react'
import { opsSoltarSetas } from '../../../../shared/blocos/arranjo'
import { comRamos, guardadosPor } from '../../../../shared/blocos/ramos'
import { oQueColar } from '../esquema/colagem'
import { janela } from '../esquema/janelas'
import { LIMITES_BLOCOS, type Bloco, type Conector, type DocumentoBlocos } from '../../../../shared/blocos'
import type { CamposConteudo, Op } from '../../../../shared/blocos/ops'
import type { Posicao } from '../../../../shared/model'
import { instanciar } from '../../../../shared/templates/instanciar'
import type { Template } from '../../../../shared/templates/tipo'
import { camposDaLetra, letraDoBloco, proximaLetra } from '../../../../shared/blocos/letra'
import type { NoLousa } from '../nos'
import { arrumar, type Arrumacao } from './arrumar'
import { copiarBlocos, opsApagar, opsCriar, opsOrdem, planoApagar } from './colar'
import { opsDasPontasNoFrame } from './setaLivre'
import type { Enviar } from './useDesfazer'

interface Opcoes {
  nosRef: RefObject<NoLousa[]>
  docRef: RefObject<DocumentoBlocos>
  escolherAoChegar(ids: string[]): void
  enviar: Enviar
  avisar(texto: string): void
  /** Linhas selecionadas (T39.5): o Delete apaga as de conector junto com os blocos. */
  arestasSelecionadas(): Array<{ id: string; type?: string }>
}

export interface AcoesSelecao {
  apagar(): void
  copiar(): void
  colar(): void
  duplicar(): void
  frente(): void
  tras(): void
  mudar(campos: CamposConteudo): void
  /** Letra de todos com este tamanho, ou um degrau acima ou abaixo a partir da de cada um (Fatia 52). */
  letra(px: number): void
  andarLetra(sentido: 1 | -1): void
  /** Alinhar, distribuir, igualar. */
  arrumar(como: Arrumacao): void
  /** Template na lousa (T41.3) num passo de desfazer, ja selecionado. Devolve quantos blocos entraram. */
  inserirTemplate(t: Template, canto: Posicao): Promise<number>
  /** "Abrir agente" com um bloco (T40.4): a janela do quadro novo, ligada a ele. */
  abrirAgente?(blocoId: string): void
}

/** A letra que se ve agora: no bloco que encolhe a letra, ela e menor que a gravada. */
function letraNaTela(b: Bloco): number {
  const el = 'caber' in b && b.caber ? document.querySelector(`.react-flow__node[data-id="${CSS.escape(b.id)}"] .bloco-texto`) : null
  return el ? Math.round(parseFloat(getComputedStyle(el).fontSize)) : letraDoBloco(b)
}

/** Escolher a letra na mao desliga o "encolher ate caber". */
const comLetra = (b: Bloco, px: number): CamposConteudo => ({ ...camposDaLetra(b, px), ...('caber' in b && b.caber ? { caber: false } : {}) })

/** Copiar um bloco recolhido copia tambem o ramo que ele guarda. */
function comGuardados(doc: DocumentoBlocos, blocos: Bloco[]): Bloco[] {
  const guardados = guardadosPor(doc)
  const ids = new Set(blocos.flatMap((b) => [b.id, ...(guardados.get(b.id) ?? [])]))
  return doc.blocos.filter((b) => ids.has(b.id))
}

const TRAVADO = 'Travado não apaga. Destrave antes, com Ctrl+Shift+L.'
const MUITOS = `Dá para colar até ${LIMITES_BLOCOS.opsPorChamada} blocos e ligações de uma vez`

/** Acoes sobre os blocos selecionados (T38.4). Cada acao e uma chamada `aplicar` = um passo de desfazer.
 * A area de copia e a memoria da sessao (nao a area de transferencia do Windows). */
export function useSelecaoBlocos({ nosRef, docRef, escolherAoChegar, enviar, avisar, arestasSelecionadas }: Opcoes): AcoesSelecao {
  const area = useRef<{ blocos: Bloco[]; conectores: Conector[]; soltas: ReadonlySet<string>; vez: number; texto: string } | null>(null)

  const selecionados = useCallback((): Bloco[] => {
    const ids = new Set(nosRef.current.filter((n) => n.selected && n.type === 'bloco').map((n) => n.id))
    return docRef.current.blocos.filter((b) => ids.has(b.id))
  }, [nosRef, docRef])
  const livres = useCallback(() => selecionados().filter((b) => !b.travado), [selecionados])

  const setasEscolhidas = useCallback(() => new Set(arestasSelecionadas().map((a) => a.id)), [arestasSelecionadas])

  const criarCopias = useCallback(
    (blocos: Bloco[], conectores: Conector[], vez: number, soltas: ReadonlySet<string>) => {
      const zAcima = docRef.current.blocos.reduce((m, b) => Math.max(m, b.z), -1) + 1
      const copia = copiarBlocos(blocos, conectores, { vez, zAcima, soltas })
      const ops = opsCriar(copia)
      if (ops.length > LIMITES_BLOCOS.opsPorChamada) return avisar(MUITOS)
      if (ops.length === 0) return
      escolherAoChegar(copia.blocos.map((b) => b.id))
      void enviar(ops)
    },
    [docRef, enviar, avisar, escolherAoChegar],
  )

  const apagar = useCallback(() => {
    const presos = new Set(selecionados().filter((b) => b.travado).map((b) => b.id))
    const plano = planoApagar(nosRef.current.filter((n) => n.selected && !presos.has(n.id)), arestasSelecionadas())
    if (!plano) return presos.size > 0 ? avisar(TRAVADO) : undefined
    void enviar(opsApagar(plano)).then((r) => {
      if (r && r.inversas.length > 0) avisar(plano.aviso)
    })
  }, [nosRef, enviar, avisar, arestasSelecionadas, selecionados])

  const copiar = useCallback(() => {
    const blocos = comGuardados(docRef.current, selecionados())
    const soltas = setasEscolhidas()
    if (blocos.length === 0 && soltas.size === 0) return
    const copia = { blocos, conectores: docRef.current.conectores, soltas, vez: 0, texto: '' }
    area.current = copia
    void window.lousa.app.colar().then((t) => (copia.texto = t))
  }, [selecionados, docRef, setasEscolhidas])

  const colar = useCallback(() => {
    void window.lousa.app.colar().then((texto) => {
      const a = area.current
      const que = oQueColar(texto, a?.texto ?? null)
      if (que === 'lista') return janela.por({ qual: 'lista', texto })
      if (que !== 'blocos' || !a) return
      a.vez += 1
      criarCopias(a.blocos, a.conectores, a.vez, a.soltas)
    })
  }, [criarCopias])

  const duplicar = useCallback(() => {
    const blocos = comGuardados(docRef.current, selecionados())
    const soltas = setasEscolhidas()
    if (blocos.length > 0 || soltas.size > 0) criarCopias(blocos, docRef.current.conectores, 1, soltas)
  }, [selecionados, criarCopias, docRef, setasEscolhidas])

  const ordem = useCallback(
    (para: 'frente' | 'tras') => {
      const op = opsOrdem(docRef.current, selecionados().map((b) => b.id), para)
      if (op) void enviar([op])
    },
    [docRef, selecionados, enviar],
  )

  const mudarCada = useCallback(
    (campos: (b: Bloco) => CamposConteudo) => {
      // o main ignora o campo que o tipo nao tem (ex.: forma num sticky)
      const ops = livres().map((b): Op => ({ op: 'atualizar', id: b.id, revBase: b.rev, campos: campos(b) }))
      if (ops.length > 0) void enviar(ops.slice(0, LIMITES_BLOCOS.opsPorChamada))
    },
    [livres, enviar],
  )
  const porBloco = useMemo(
    () => ({
      mudar: (campos: CamposConteudo) => mudarCada(() => campos),
      letra: (px: number) => mudarCada((b) => comLetra(b, px)),
      andarLetra: (sentido: 1 | -1) => mudarCada((b) => comLetra(b, proximaLetra(letraNaTela(b), sentido))),
      arrumar: (como: Arrumacao) => {
        const caixas = comRamos(docRef.current, arrumar(new Set(livres().map((b) => b.id)), docRef.current.blocos, como))
        if (caixas.length > 0) void enviar([{ op: 'mover', caixas }, ...opsDasPontasNoFrame(docRef.current, caixas), ...opsSoltarSetas(docRef.current, caixas.map((c) => c.id))])
      },
    }),
    [mudarCada, livres, docRef, enviar],
  )

  const inserirTemplate = useCallback(
    async (t: Template, canto: Posicao): Promise<number> => {
      const zs = docRef.current.blocos.map((b) => b.z)
      const novo = instanciar(t, canto, { menor: Math.min(0, ...zs), maior: Math.max(-1, ...zs) })
      escolherAoChegar(novo.blocos.map((b) => b.id))
      const r = await enviar(opsCriar(novo))
      // cada bloco criado volta como um `remover` na lista de desfazer
      return r ? r.inversas.filter((o) => o.op === 'remover').length : 0
    },
    [docRef, enviar, escolherAoChegar],
  )

  return useMemo(
    () => ({ apagar, copiar, colar, duplicar, frente: () => ordem('frente'), tras: () => ordem('tras'), ...porBloco, inserirTemplate }),
    [apagar, copiar, colar, duplicar, ordem, porBloco, inserirTemplate],
  )
}
