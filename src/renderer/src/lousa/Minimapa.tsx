// Minimapa discreto (A34), no desenho da foto inicio.png (F10): um cartao com o titulo "Mapa", o botao de
// recolher, as vistas salvas e o mapa. Translucido ate o mouse chegar, para nao brigar com o terminal que fica por
// baixo; o botao o recolhe numa bolinha no canto e a escolha fica guardada neste PC. Recolhido, o mapa sai da
// arvore (nao so some): nao redesenha a cada mexida e nao pega clique de ninguem.
import { MiniMap } from '@xyflow/react'
import { useState } from 'react'
import '../estilos/minimapa.css'
import { alternarTelaLimpa, useAmbiente } from '../ambiente/ambiente'
import { Icone } from '../componentes/Icone'
import { pedirConfig } from '../config/useConfig'
import { gravarLigada, lerLigada } from '../preferencia'
import { chamaAtencao } from './atencao'
import { corNoMapa } from './blocos/corNoMapa'
import type { NoLousa } from './nos'
import { useMapaAtencao } from './useAtencao'
import { pedirVista, useListaVistas } from './vistas'

export const CHAVE_MINIMAPA = 'lousa.minimapaRecolhido'

const TAMANHO_DO_MAPA = { width: 236, height: 120 } as const
// cinza do quadro no mapa (foto): um tanto da tinta sobre o fundo do mapa; vale nos dois temas
const CINZA_DO_QUADRO = 'color-mix(in srgb, var(--tinta) 22%, var(--papel-2))'
const NOME_MAX = 60

/** Minimapa com a cor da conta (puxada para o cinza da foto); quadro que pede atencao fica ambar. */
function Mapa(): React.JSX.Element {
  const mapa = useMapaAtencao()
  return (
    <MiniMap<NoLousa>
      pannable
      zoomable
      style={TAMANHO_DO_MAPA}
      nodeBorderRadius={4}
      maskColor="transparent"
      maskStrokeColor="var(--marca)"
      maskStrokeWidth={1.5}
      nodeColor={(no) => {
        if (no.type === 'bloco') return corNoMapa(no.data.bloco)
        if (no.type === 'site') return CINZA_DO_QUADRO // site de IA: sem conta de CLI, so o cinza do quadro
        if (chamaAtencao(mapa.get(no.id))) return 'color-mix(in srgb, var(--esp) 55%, transparent)'
        const cor = no.data.perfil?.cor
        return cor ? `color-mix(in srgb, ${cor} 45%, ${CINZA_DO_QUADRO})` : CINZA_DO_QUADRO
      }}
    />
  )
}

/** Vistas salvas (T27): um clique volta a uma; o "+" guarda a atual com o nome digitado (mesmo nome substitui);
 * o "x" que aparece sobre a pilula (mouse ou teclado) apaga so a vista (T44.3), como o Ctrl+K "Apagar vista". */
function Vistas(): React.JSX.Element {
  const vistas = useListaVistas()
  const [nomeando, setNomeando] = useState(false)
  const guardar = (texto: string): void => {
    const nome = texto.trim()
    if (nome !== '') pedirVista({ tipo: 'guardar', nome })
    setNomeando(false)
  }
  return (
    <div className="minimapa-vistas" role="group" aria-label="Vistas salvas">
      {vistas.map((v) => (
        <span key={v.id} className="minimapa-vista-grupo">
          <button
            type="button"
            className="minimapa-vista"
            title={`Vista: ${v.nome}`}
            onClick={() => pedirVista({ tipo: 'ir', vistaId: v.id })}
          >
            {v.nome}
          </button>
          {/* irmao da pilula, nao filho: o clique no "x" nunca aciona o "ir" */}
          <button
            type="button"
            className="minimapa-vista-apagar"
            title={`Apagar a vista "${v.nome}"`}
            aria-label={`Apagar a vista ${v.nome}`}
            onClick={() => pedirVista({ tipo: 'apagar', vistaId: v.id })}
          >
            <Icone nome="x" tamanho={11} />
          </button>
        </span>
      ))}
      {nomeando ? (
        <input
          className="minimapa-vista-nome"
          autoFocus
          maxLength={NOME_MAX}
          placeholder="Nome da vista"
          aria-label="Nome da vista"
          onBlur={() => setNomeando(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') guardar(e.currentTarget.value)
            else if (e.key === 'Escape') setNomeando(false)
          }}
        />
      ) : (
        <button
          type="button"
          className="minimapa-vista minimapa-vista-mais"
          title="Guardar a vista atual"
          aria-label="Salvar vista"
          onClick={() => setNomeando(true)}
        >
          +
        </button>
      )}
    </div>
  )
}

/** O olho deixa a tela limpa e a devolve; sem a engrenagem no topo, ela mora aqui: o mapa e o que sempre fica (Fatia 54). */
function BotoesDoEspaco(): React.JSX.Element {
  const ambiente = useAmbiente()
  const dica = ambiente.limpa ? 'Mostrar os botões de novo' : 'Tela limpa: esconder os botões para apresentar'
  return (
    <>
      {ambiente.escondidos.has('engrenagem') && !ambiente.limpa && (
        <button className="minimapa-botao minimapa-ajustes" title="Escolher o que aparece na tela (Ctrl+,)" aria-label="Escolher o que aparece na tela" onClick={() => pedirConfig('ambiente')}>
          <Icone nome="ajustes" tamanho={16} />
        </button>
      )}
      <button className="minimapa-botao minimapa-olho" title={dica} aria-label={dica} aria-pressed={ambiente.limpa} onClick={alternarTelaLimpa}>
        <Icone nome={ambiente.limpa ? 'olho-nao' : 'olho'} tamanho={16} />
      </button>
    </>
  )
}

export function Minimapa(): React.JSX.Element {
  const [recolhido, setRecolhido] = useState(() => lerLigada(CHAVE_MINIMAPA))
  const mudar = (valor: boolean): void => {
    setRecolhido(valor)
    gravarLigada(CHAVE_MINIMAPA, valor)
  }
  if (recolhido) {
    return (
      <button
        className="minimapa-bolinha"
        data-sobre-lousa
        title="Mostrar o minimapa"
        aria-label="Mostrar o minimapa"
        onClick={() => mudar(false)}
      >
        <Icone nome="mapa" />
      </button>
    )
  }
  return (
    <div className="minimapa" data-sobre-lousa>
      <header className="minimapa-cabeca">
        <span className="minimapa-titulo">
          <Icone nome="mapa" tamanho={16} />
          Mapa
        </span>
        <BotoesDoEspaco />
        <button
          className="minimapa-recolher"
          title="Recolher o minimapa"
          aria-label="Recolher o minimapa"
          onClick={() => mudar(true)}
        >
          <Icone nome="desce" tamanho={16} />
        </button>
      </header>
      <Vistas />
      <Mapa />
    </div>
  )
}
