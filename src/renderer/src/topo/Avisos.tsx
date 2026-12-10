// Avisos do canto de cima (F16, foto avisos.png): o ícone da bandeja com o número de avisos não vistos, os
// cartões que aparecem à direita quando algo novo chega (somem sozinhos) e a lista inteira ao clicar no ícone.
// As regras (texto, junção, teto de 3) ficam em listaDeAvisos.ts; aqui só o desenho e o tempo.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Ligacao, PerfilComConta, Quadro, UsoConta } from '../../../shared/model'
import { Icone } from '../componentes/Icone'
import type { NomeIcone } from '../componentes/icones'
import { useFecharFora } from '../componentes/useFecharFora'
import '../estilos/avisos.css'
import { pedirFoco } from '../lousa/foco'
import { atencao, useMapaAtencao } from '../lousa/useAtencao'
import {
  avisosDaAtencao,
  avisosDoUso,
  cartaoDe,
  deveAvisar,
  juntar,
  naTela,
  todosOsAvisos,
  type Aviso,
  type Cartao,
  type TipoAviso,
} from './listaDeAvisos'

/** O cartão some sozinho depois de 8 s (pausa com o mouse em cima). */
const DURACAO_MS = 8_000
const TIQUE_MS = 250
const ICONE: Record<TipoAviso, NomeIcone> = { pergunta: 'pergunta', erro: 'alerta', terminou: 'ok', limite: 'alerta' }

/** O uso de cada conta, como UsoConta.tsx guarda (uma leitura e os avisos novos), só que numa lista. */
function useUsosDasContas(): UsoConta[] {
  const [mapa, setMapa] = useState<ReadonlyMap<string, UsoConta>>(new Map())
  useEffect(() => {
    let ativo = true
    const guardar = (uso: UsoConta): void =>
      setMapa((atual) => {
        const antigo = atual.get(uso.perfilId)
        return antigo && antigo.quando > uso.quando ? atual : new Map(atual).set(uso.perfilId, uso)
      })
    const parar = window.lousa.perfis.aoUso(guardar)
    window.lousa.perfis
      .uso()
      .then((lista) => ativo && lista.forEach(guardar))
      .catch(() => undefined)
    return () => {
      ativo = false
      parar()
    }
  }, [])
  return useMemo(() => [...mapa.values()], [mapa])
}

/** A hora de agora, renovada de tempos em tempos ("Volta em 48 min" anda e o 0% de quem zerou aparece). */
function useAgora(ms = 30_000): number {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return agora
}

function CartaoAviso({ cartao, aoVer }: { cartao: Cartao; aoVer(quadroId: string): void }): React.JSX.Element {
  const { quadroId } = cartao
  return (
    <div className="aviso-cartao" data-tipo={cartao.tipo}>
      <span className="aviso-ic" aria-hidden="true">
        <Icone nome={ICONE[cartao.tipo]} tamanho={16} />
      </span>
      <div className="aviso-corpo">
        <b className="aviso-titulo">{cartao.titulo}</b>
        <p className="aviso-texto">{cartao.texto}</p>
        {quadroId && (
          <div className="aviso-acoes">
            <button
              className={cartao.tipo === 'pergunta' ? 'aviso-bt aviso-bt-pri' : 'aviso-bt'}
              onClick={() => aoVer(quadroId)}
            >
              {cartao.ids.length > 1 ? 'Ver o primeiro' : 'Ver quadro'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/** Quais avisos viram cartão na tela (id -> tempo que falta) e a pausa com o mouse em cima. */
function useCartoesNaTela(avisos: Aviso[], foco: string | null): { ativos: ReadonlyMap<string, number>; aoPassarMouse(em: boolean): void } {
  // Os avisos do mesmo cartão andam juntos na contagem.
  const [ativos, setAtivos] = useState<ReadonlyMap<string, number>>(new Map())
  const [pausado, setPausado] = useState(false)
  const abertoEm = useRef(Date.now())
  const tratados = useRef(new Set<string>())

  useEffect(() => {
    for (const id of tratados.current) if (!avisos.some((a) => a.id === id)) tratados.current.delete(id)
    const novos = avisos.filter((a) => a.quando >= abertoEm.current && !tratados.current.has(a.id))
    if (novos.length === 0) return
    novos.forEach((a) => tratados.current.add(a.id))
    const hora = Date.now()
    const chamar = novos.filter((a) => deveAvisar(a, { foco, agora: hora }))
    if (chamar.length === 0) return
    const idsNovos = new Set(chamar.map((a) => a.id))
    setPausado(false)
    setAtivos((antes) => {
      const depois = new Map(antes)
      chamar.forEach((a) => depois.set(a.id, DURACAO_MS))
      // quem entra num cartão que já está na tela recomeça a contagem junto com ele
      for (const c of juntar(avisos.filter((a) => depois.has(a.id)))) {
        if (c.ids.some((id) => idsNovos.has(id))) c.ids.forEach((id) => depois.set(id, DURACAO_MS))
      }
      return depois
    })
  }, [avisos, foco])

  const temAtivos = ativos.size > 0
  useEffect(() => {
    if (!temAtivos || pausado) return
    const id = setInterval(() => {
      setAtivos((antes) => new Map([...antes].filter(([, falta]) => falta > TIQUE_MS).map(([k, falta]) => [k, falta - TIQUE_MS])))
    }, TIQUE_MS)
    return () => clearInterval(id)
  }, [temAtivos, pausado])
  return { ativos, aoPassarMouse: setPausado }
}

export interface AvisosProps {
  quadros: Quadro[]
  /** As ligacoes do time: o "terminou" de um membro nao avisa (so o do lider). */
  ligacoes: Ligacao[]
  /** Os nomes das contas para "Conta <nome> perto do limite"; null = ainda lendo. */
  perfis: PerfilComConta[] | null
  /** O quadro em foco: ele não é avisado (já está sendo olhado). */
  foco: string | null
}

export function Avisos({ quadros, ligacoes, perfis, foco }: AvisosProps): React.JSX.Element {
  const mapa = useMapaAtencao()
  const usos = useUsosDasContas()
  const agora = useAgora()
  const avisos = useMemo<Aviso[]>(
    () => todosOsAvisos(avisosDaAtencao(mapa, quadros, ligacoes), avisosDoUso(usos, perfis ?? [], agora)),
    [mapa, quadros, ligacoes, usos, perfis, agora],
  )

  const [aberta, setAberta] = useState(false)
  const caixa = useRef<HTMLSpanElement>(null)
  useFecharFora(aberta, caixa, () => setAberta(false))

  // avisos de conta não têm quadro para "ver": abrir a lista conta como visto (o número não insiste)
  const [vistos, setVistos] = useState<ReadonlySet<string>>(new Set())
  const naoVistos = avisos.filter((a) => a.quadroId !== undefined || !vistos.has(a.id)).length

  const { ativos, aoPassarMouse } = useCartoesNaTela(avisos, foco)

  const ver = (quadroId: string): void => {
    // o clique leva ao primeiro do cartão: só ele foi visto (os outros seguem na lista)
    atencao.marcarVisto(quadroId)
    pedirFoco(quadroId)
    setAberta(false)
  }

  const abrirOuFechar = (): void => {
    if (!aberta) setVistos((antes) => new Set([...antes, ...avisos.map((a) => a.id)]))
    setAberta(!aberta)
  }

  const naPilha = aberta ? [] : naTela(juntar(avisos.filter((a) => ativos.has(a.id))))

  return (
    <span className="avisos-caixa" ref={caixa}>
      <button
        className="avisos-botao ilha-bt-ic"
        title={naoVistos > 0 ? `${naoVistos} aviso${naoVistos > 1 ? 's' : ''}` : 'Avisos'}
        aria-label="Avisos"
        aria-haspopup="dialog"
        aria-expanded={aberta}
        onClick={abrirOuFechar}
      >
        <Icone nome="caixa" />
        {naoVistos > 0 && (
          <span className="avisos-contagem" aria-hidden="true">
            {naoVistos > 9 ? '9+' : naoVistos}
          </span>
        )}
      </button>
      {aberta && (
        <div className="avisos-lista" role="dialog" aria-label="Avisos">
          {avisos.length === 0 && <p className="avisos-vazio">Nenhum aviso por enquanto.</p>}
          {avisos.map((a) => (
            <CartaoAviso key={a.id} cartao={cartaoDe([a])} aoVer={ver} />
          ))}
        </div>
      )}
      {naPilha.length > 0 && (
        <div
          className="avisos-pilha"
          data-sobre-lousa
          role="status"
          aria-live="polite"
          onMouseEnter={() => aoPassarMouse(true)}
          onMouseMove={() => aoPassarMouse(true)}
          onMouseLeave={() => aoPassarMouse(false)}
        >
          {naPilha.map((c) => (
            <CartaoAviso key={c.id} cartao={c} aoVer={ver} />
          ))}
        </div>
      )}
    </span>
  )
}
