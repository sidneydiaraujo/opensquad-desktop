// Secao Terminal da janela de Configuracoes (F9b, foto ajustes-terminal.png): fonte, tamanho, entrelinha e cores
// dos terminais. Vale na hora para todos os quadros: eles escutam guardarAparencia (componentes/tema.ts).
import { useRef, useState } from 'react'
import {
  APARENCIA_PADRAO,
  ENTRELINHA_MAIOR,
  ENTRELINHA_MENOR,
  familiaDaFonte,
  FONTES,
  guardarAparencia,
  lerAparencia,
  paletaEfetiva,
  PALETAS,
  TAMANHO_MAIOR,
  TAMANHO_MENOR,
  temaDoXterm,
  type Aparencia,
  type NomePaleta,
} from '../componentes/tema'
import { useTema } from '../temas/useTema'
import type { NomeTema } from '../temas/contrato'
import { Linha, Passo, Segmentos } from './Controles'

const NOME_PALETA: Record<NomePaleta, { rotulo: string; dica: string }> = {
  seguir: { rotulo: 'Seguir o tema', dica: 'claro ou escuro, como a tela' },
  abyss: { rotulo: 'Abyss', dica: 'o tema do VSCode' },
}

const AMOSTRA_ANSI = ['red', 'green', 'yellow', 'blue', 'magenta', 'cyan'] as const

const decimal = (n: number): string => n.toFixed(1).replace('.', ',')
const umDecimal = (n: number): number => Math.round(n * 10) / 10

function AmostraPaleta({ paleta, tema }: { paleta: NomePaleta; tema: NomeTema }): React.JSX.Element {
  const t = temaDoXterm(paletaEfetiva(paleta, tema))
  return (
    <span className="config-amostra" style={{ background: t.background, color: t.foreground }}>
      <span>
        PS <span style={{ color: t.blue }}>C:\repo</span>&gt; <span style={{ color: t.yellow }}>claude</span>
      </span>
      <span className="config-amostra-cores">
        {AMOSTRA_ANSI.map((cor) => (
          <i key={cor} style={{ background: t[cor] }} />
        ))}
      </span>
    </span>
  )
}

export function SecaoTerminal(): React.JSX.Element {
  const tema = useTema()
  const [aparencia, setAparencia] = useState(lerAparencia)
  // Dois cliques antes de a tela redesenhar: o segundo parte do primeiro, nao do valor antigo.
  const ultima = useRef(aparencia)
  const mudar = (parte: Partial<Aparencia>): void => {
    const nova = { ...ultima.current, ...parte }
    ultima.current = nova
    setAparencia(nova)
    guardarAparencia(nova)
  }
  const { tamanho, entrelinha } = aparencia
  const padrao = JSON.stringify(aparencia) === JSON.stringify(APARENCIA_PADRAO)

  return (
    <>
      <Linha titulo="Fonte" dica="A Cascadia pode não estar instalada neste PC.">
        <Segmentos
          rotulo="Fonte"
          valor={aparencia.fonte}
          opcoes={FONTES.map((f) => ({ valor: f, rotulo: f, estilo: { fontFamily: familiaDaFonte(f) } }))}
          aoEscolher={(fonte) => mudar({ fonte })}
        />
      </Linha>
      <Linha titulo="Tamanho e entrelinha" dica="Ctrl + roda num quadro muda só a letra dele.">
        <div className="config-grupo">
          <Passo
            rotulo="Tamanho"
            texto={`${tamanho} px`}
            menos={tamanho > TAMANHO_MENOR ? () => mudar({ tamanho: tamanho - 1 }) : null}
            mais={tamanho < TAMANHO_MAIOR ? () => mudar({ tamanho: tamanho + 1 }) : null}
          />
          <Passo
            rotulo="Entrelinha"
            texto={decimal(entrelinha)}
            menos={entrelinha > ENTRELINHA_MENOR ? () => mudar({ entrelinha: umDecimal(entrelinha - 0.1) }) : null}
            mais={entrelinha < ENTRELINHA_MAIOR ? () => mudar({ entrelinha: umDecimal(entrelinha + 0.1) }) : null}
          />
        </div>
      </Linha>
      <Linha titulo="Cores" dica="Texto e cores ANSI dentro dos quadros.">
        <div className="config-paletas" role="radiogroup" aria-label="Cores">
          {PALETAS.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={aparencia.paleta === p}
              className="config-paleta"
              onClick={() => mudar({ paleta: p })}
            >
              <AmostraPaleta paleta={p} tema={tema} />
              <strong>{NOME_PALETA[p].rotulo}</strong>
              <small>{NOME_PALETA[p].dica}</small>
            </button>
          ))}
        </div>
      </Linha>
      <div className="config-rodape-secao">
        <button type="button" className="config-botao" disabled={padrao} onClick={() => mudar(APARENCIA_PADRAO)}>
          Voltar ao padrão
        </button>
      </div>
    </>
  )
}
