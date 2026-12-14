// A etiqueta do kanban ao vivo (Fatia 47, D97): cartao de vidro preso ao quadro, acima do cabecalho, ligado ao botao
// do kanban por um conector pontilhado. E filha do no do quadro (anda e escala com ele), por isso leva as classes
// nodrag/nowheel/nopan do React Flow. Tres modos (minimo, normal, maximo) e a lista de concluidos; aberta e modo
// ficam por quadro na preferencia `lousa.kanbanVivo`. Estilo: estilos/kanban-*.css.
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import type { Quadro, QuandoAjusta } from '../../../shared/model'
import { pedirFoco } from '../lousa/foco'
import { CabecalhoEtiqueta } from './CabecalhoEtiqueta'
import { ConectorKanban } from './ConectorKanban'
import { geometria } from './layout'
import { ListaConcluidos } from './ListaConcluidos'
import { MapaKanban } from './MapaKanban'
import type { Escopo } from './modelo'
import { useDadosKanban } from './useDadosKanban'
import type { KanbanVivo } from './useKanbanVivo'
import { useLigarKanban } from './useLigarKanban'
import { useMontada, useRelogio } from './useTempoKanban'
import { useViagens } from './useViagens'
import '../estilos/kanban-etiqueta.css'
import '../estilos/kanban-regua.css'
import '../estilos/kanban-pilha.css'
import '../estilos/kanban-ticket.css'
import '../estilos/kanban-ticket-estados.css'
import '../estilos/kanban-concluidos.css'

interface Props {
  /** O quadro usa o kanban e nao esta ampliado (o cartao ampliado cresce sobre a lousa e leva o resto junto). */
  mostrar: boolean
  quadro: Quadro
  kanban: KanbanVivo
  aoLigar(quadroId: string, ligado: boolean): Promise<QuandoAjusta>
}

/** Fechada, nada fica montado (sem relogio, sem timers); ao fechar espera a animacao de saida e sai. */
export function EtiquetaKanban(p: Props): React.JSX.Element | null {
  const { montada, saindo } = useMontada(p.mostrar && p.kanban.estado.aberta)
  if (!montada) return null
  return <EtiquetaAberta quadro={p.quadro} kanban={p.kanban} aoLigar={p.aoLigar} saindo={saindo} />
}

function Desligado({ ocupado, aoLigar }: { ocupado: boolean; aoLigar(): void }): React.JSX.Element {
  return (
    <div className="kv-corpo kv-vazio" style={{ '--mh': '130px' } as CSSProperties}>
      <div className="kv-desligado">
        <b>Kanban desligado neste agente</b>
        <span>Ligado, o agente atualiza o KANBAN.md do projeto e os cards aparecem aqui andando.</span>
        <button className="kv-liga-grande nodrag" disabled={ocupado} onClick={aoLigar}>
          Ligar kanban
        </button>
      </div>
    </div>
  )
}

/**
 * A lista de concluidos: abre no lugar do mapa; o foco vai para o "Voltar" e, ao fechar, volta ao botao que abriu
 * (depois do mapa voltar a ser clicavel). Esc fecha so a lista, e so com o foco dentro da etiqueta.
 */
function useListaConcluidos(ligado: boolean): {
  listaAberta: boolean
  voltar: RefObject<HTMLButtonElement | null>
  alternarLista(): void
  fecharLista(): void
  aoTeclar(e: React.KeyboardEvent): void
} {
  const [lista, setLista] = useState(false)
  const voltar = useRef<HTMLButtonElement>(null)
  const origem = useRef<HTMLElement | null>(null)
  const listaAberta = lista && ligado
  useEffect(() => {
    if (listaAberta) {
      const id = setTimeout(() => voltar.current?.focus({ preventScroll: true }), 90)
      return () => clearTimeout(id)
    }
    const volta = origem.current
    origem.current = null
    if (volta?.isConnected && volta.offsetParent !== null) volta.focus({ preventScroll: true })
  }, [listaAberta])
  return {
    listaAberta,
    voltar,
    alternarLista: () => {
      if (!lista) origem.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      setLista(!lista)
    },
    fecharLista: () => setLista(false),
    aoTeclar: (e) => {
      if (e.key !== 'Escape' || !listaAberta) return
      e.preventDefault()
      e.stopPropagation() // o Esc fecha so a lista: nao chega ao resto do app
      setLista(false)
    },
  }
}

function EtiquetaAberta({ quadro, kanban, aoLigar, saindo }: Omit<Props, 'mostrar'> & { saindo: boolean }): React.JSX.Element {
  const { painel, estado, mudar, alertas, ligado, recarregar } = kanban
  const modo = estado.modo
  const raiz = useRef<HTMLDivElement>(null)
  const [escopo, setEscopo] = useState<Escopo>('este')
  useRelogio(!saindo)
  const { dados, pilhaBate } = useDadosKanban(painel, escopo, modo, alertas)
  const viagem = useViagens(dados.tickets.map((t) => ({ num: t.card.num, etapa: t.etapa })))
  const liga = useLigarKanban(quadro.id, aoLigar, recarregar)
  const g = geometria(modo, dados.varios, dados.entradas, dados.concluidos.length)
  const { listaAberta, voltar, alternarLista, fecharLista, aoTeclar } = useListaConcluidos(ligado)
  const classes = ['kv-etiqueta', 'nodrag', 'nowheel', 'nopan', dados.varios && 'varios-on', saindo && 'saindo']
  return (
    <div className={`kv-raiz${saindo ? ' saindo' : ''}`} ref={raiz} data-kv="aberta">
      <section
        className={classes.filter(Boolean).join(' ')}
        style={{ '--W': `${g.W}px` } as CSSProperties}
        data-modo={modo}
        data-hist={listaAberta || undefined}
        aria-label="Kanban ao vivo do terminal"
        inert={saindo}
        onKeyDown={aoTeclar}
      >
        <CabecalhoEtiqueta
          dados={dados}
          modo={modo}
          escopo={escopo}
          terminais={painel?.terminais.length ?? 1}
          ligado={ligado}
          ocupado={liga.ocupado}
          aviso={liga.aviso}
          listaAberta={listaAberta}
          aoEscopo={setEscopo}
          aoLigar={liga.ligar}
          aoModo={(m) => mudar({ modo: m })}
          aoFechar={() => {
            fecharLista()
            mudar({ aberta: false })
          }}
          aoAbrirLista={alternarLista}
        />
        {ligado ? (
          <>
            <MapaKanban
              dados={dados}
              g={g}
              modo={modo}
              agora={Date.now()}
              viagem={viagem}
              escondido={modo === 'min' || listaAberta}
              pilhaBate={pilhaBate}
              listaAberta={listaAberta}
              aoAbrirLista={alternarLista}
              aoVerNoTerminal={pedirFoco}
            />
            <ListaConcluidos
              cards={dados.concluidos}
              agentes={dados.agentes}
              aberta={listaAberta}
              voltarRef={voltar}
              aoFechar={fecharLista}
            />
          </>
        ) : (
          modo !== 'min' && <Desligado ocupado={liga.ocupado} aoLigar={() => liga.ligar(true)} />
        )}
      </section>
      <ConectorKanban raiz={raiz} largura={g.W} aviso={dados.alertas > 0} />
    </div>
  )
}
