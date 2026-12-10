// Secao Agentes e times da janela de Configuracoes (F9b, foto ajustes-agentes.png): o anel de contexto de cada
// agente (T18.2, A17), o uso das contas na barra de cima (A4) e a chave "Juntar o time". Vale na hora para todos
// os quadros: guardarPrefContexto avisa quem escuta.
import { useRef, useState } from 'react'
import '../estilos/contexto.css'
import { DesenhoAnel } from '../lousa/AnelContexto'
import {
  guardarPrefContexto,
  lerPrefContexto,
  PREF_CONTEXTO_PADRAO,
  vistaDoContexto,
  type PrefContexto,
  type QuandoMostrar,
} from '../lousa/contexto'
import { guardarUsoAVista, useUsoAVista } from '../topo/usoAVista'
import { Chave, Linha, Passo, PassoComNome, Segmentos } from './Controles'
import { gravarJuntarTime, juntarTimeLigado } from './juntarTime'

const QUANDO: Array<{ valor: QuandoMostrar; rotulo: string }> = [
  { valor: 'sempre', rotulo: 'Sempre' },
  { valor: 'apartir', rotulo: 'A partir de…' },
  { valor: 'nunca', rotulo: 'Nunca' },
]

/** Amostras da previa: uma em cada cor com os limiares padrao. */
const AMOSTRAS = [30, 75, 95]

type Mudar = (parte: Partial<PrefContexto>) => void

function Previa({ pref }: { pref: PrefContexto }): React.JSX.Element {
  return (
    <div className="config-grupo config-previa" aria-label="Prévia do anel">
      {AMOSTRAS.map((usado) => {
        const v = vistaDoContexto(usado, { ...pref, mostrar: 'sempre' })
        return v.visivel ? <DesenhoAnel key={usado} numero={v.numero} nivel={v.nivel} /> : null
      })}
      <span className="config-dica">30 · 75 · 95% usados</span>
    </div>
  )
}

function LinhasDoAnel({ pref, mudar }: { pref: PrefContexto; mudar: Mudar }): React.JSX.Element {
  const { aPartirDe, alerta, perigo } = pref
  return (
    <>
      <Linha titulo="Mostrar o anel" dica="Quanto da memória da conversa já foi usado.">
        <Segmentos rotulo="Mostrar o anel" valor={pref.mostrar} opcoes={QUANDO} aoEscolher={(mostrar) => mudar({ mostrar })} />
      </Linha>
      {pref.mostrar === 'apartir' && (
        <Linha titulo="Aparece com" dica="Em % do contexto usado.">
          <Passo
            rotulo="Aparece com"
            texto={`${aPartirDe}%`}
            menos={aPartirDe > 10 ? () => mudar({ aPartirDe: aPartirDe - 10 }) : null}
            mais={aPartirDe < 90 ? () => mudar({ aPartirDe: aPartirDe + 10 }) : null}
          />
        </Linha>
      )}
      <Linha titulo="Limiares" dica="Em % do contexto.">
        <div className="config-grupo">
          <PassoComNome
            rotulo="Âmbar com"
            texto={`${alerta}%`}
            menos={alerta > 5 ? () => mudar({ alerta: alerta - 5 }) : null}
            mais={alerta + 5 < perigo ? () => mudar({ alerta: alerta + 5 }) : null}
          />
          <PassoComNome
            rotulo="Vermelho com"
            texto={`${perigo}%`}
            menos={perigo - 5 > alerta ? () => mudar({ perigo: perigo - 5 }) : null}
            mais={perigo < 100 ? () => mudar({ perigo: perigo + 5 }) : null}
          />
        </div>
      </Linha>
      <Linha titulo="Prévia do anel" dica="As três cores com os limiares de agora.">
        <Previa pref={pref} />
      </Linha>
    </>
  )
}

/** A17: ligado, o agente compacta sozinho quando termina a tarefa acima do limite. */
function LinhasDoCompactar({ pref, mudar }: { pref: PrefContexto; mudar: Mudar }): React.JSX.Element {
  const limite = pref.limiteCompactar
  return (
    <>
      <Linha titulo="Compactar sozinho" dica="Nunca no meio do trabalho: uma tarefa grande passa do limite e só compacta quando acaba.">
        <Chave rotulo="Compactar sozinho" ligada={pref.compactarSozinho} aoMudar={(compactarSozinho) => mudar({ compactarSozinho })} />
      </Linha>
      {pref.compactarSozinho && (
        <Linha titulo="Compacta com" dica="Em % do contexto usado, ao fim da tarefa.">
          <Passo
            rotulo="Compacta com"
            texto={`${limite}%`}
            menos={limite > 10 ? () => mudar({ limiteCompactar: limite - 10 }) : null}
            mais={limite < 90 ? () => mudar({ limiteCompactar: limite + 10 }) : null}
          />
        </Linha>
      )}
      <Linha titulo="Mostrar o que sobra" dica="Em vez do usado, no número do anel.">
        <Chave rotulo="Mostrar o que sobra" ligada={pref.mostrarRestante} aoMudar={(mostrarRestante) => mudar({ mostrarRestante })} />
      </Linha>
    </>
  )
}

export function SecaoAgentes(): React.JSX.Element {
  const [pref, setPref] = useState(lerPrefContexto)
  // dois cliques antes de redesenhar: o segundo parte do primeiro
  const ultima = useRef(pref)
  const mudar: Mudar = (parte) => {
    const nova = { ...ultima.current, ...parte }
    ultima.current = nova
    setPref(nova)
    guardarPrefContexto(nova)
  }
  const aVista = useUsoAVista()
  const [juntarTime, setJuntarTime] = useState(juntarTimeLigado)
  const padrao = JSON.stringify(pref) === JSON.stringify(PREF_CONTEXTO_PADRAO)

  return (
    <>
      <LinhasDoAnel pref={pref} mudar={mudar} />
      <LinhasDoCompactar pref={pref} mudar={mudar} />
      <Linha titulo="Uso das contas" dica="À vista: sessão e semana ao lado do ícone. Âmbar a partir de 70%, vermelho a partir de 90%.">
        <Segmentos
          rotulo="Uso das contas na barra de cima"
          valor={aVista ? 'avista' : 'clique'}
          opcoes={[
            { valor: 'avista', rotulo: 'À vista' },
            { valor: 'clique', rotulo: 'Só no clique' },
          ]}
          aoEscolher={(v) => guardarUsoAVista(v === 'avista')}
        />
      </Linha>
      <Linha titulo="Juntar o time" dica="Mostra “Juntar o time” no menu da linha, que traz as cópias de volta à pasta original.">
        <Chave
          rotulo="Juntar o time"
          ligada={juntarTime}
          aoMudar={(ligado) => {
            gravarJuntarTime(ligado)
            setJuntarTime(ligado)
          }}
        />
      </Linha>
      <div className="config-rodape-secao">
        <button type="button" className="config-botao" disabled={padrao} onClick={() => mudar(PREF_CONTEXTO_PADRAO)}>
          Voltar ao padrão do anel
        </button>
        <span className="config-dica">O anel fica no cabeçalho de cada agente; o clique oferece compactar a conversa.</span>
      </div>
    </>
  )
}
