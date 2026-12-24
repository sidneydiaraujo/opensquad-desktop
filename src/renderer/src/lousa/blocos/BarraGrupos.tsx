/*
 * Grupos de controles da barra da selecao (T38.5, F15b): cor (e borda) e "T" das fontes. O tipo do bloco e o "..." estao em esquema/BarraEsquema.tsx. Cada um abre o seu popover embaixo do botao.
 */
import type { JSX } from 'react'
import { Icone } from '../../componentes/Icone'
import { NOME_FONTE, ORDEM_FONTES, corDaTecla } from './barra'
import { GradeAlinhar, IconeAlinhar } from './GradeAlinhar'
import { Bolinha, Controle, itensCor, MenuBarra, type Grupo } from './BarraPecas'

/** Cor do bloco e, nas formas, cor da borda (anel). Teclas 1..9 e 0 com a fileira aberta. */
export function GrupoCores({ r, aberto, abrir, fechar, mudar }: Grupo): JSX.Element {
  const porTecla = (campo: 'cor' | 'borda') => (tecla: string): boolean => {
    const c = corDaTecla(tecla)
    if (!c) return false
    mudar({ [campo]: c })
    fechar()
    return true
  }
  const comum = { aberto, abrir }
  const vazada = !!r.vazadas?.every(Boolean)
  return (
    <>
      {r.cores && (
        <span data-menu="cor">
          <Controle nome="cor" titulo="Cor" {...comum}
            menu={<MenuBarra classe="barra-menu-cores" itens={itensCor(r.cores, 'cor', mudar)} fechar={fechar} teclaExtra={porTecla('cor')} />}
          >
            <Bolinha cores={r.cores} />
          </Controle>
        </span>
      )}
      {r.bordas && (
        <span data-menu="borda">
          <Controle nome="borda" titulo="Cor da borda" {...comum}
            menu={<MenuBarra classe="barra-menu-cores" itens={itensCor(r.bordas, 'borda', mudar)} fechar={fechar} teclaExtra={porTecla('borda')} />}
          >
            <Bolinha cores={r.bordas} anel />
          </Controle>
        </span>
      )}
      {r.vazadas && (
        <button type="button" className={`barra-botao barra-vazada${vazada ? ' ligado' : ''}`} aria-pressed={vazada} title="Sem fundo, só o contorno" aria-label="Sem fundo" onClick={() => mudar({ vazada: !vazada })}>
          <Icone nome="sem-fundo" />
        </button>
      )}
    </>
  )
}

/** "T": abre o menu das fontes (nome escrito na propria fonte). Depois, a posicao do texto (o tamanho esta em BarraLetra.tsx). */
export function GrupoTexto({ r, aberto, abrir, fechar, mudar }: Grupo): JSX.Element {
  const unica = <T,>(v: T[] | null): T | null => (v?.length === 1 ? (v[0] ?? null) : null)
  const fonte = unica(r.fontes)
  const itensFonte = ORDEM_FONTES.map((f) => ({
    chave: f,
    rotulo: NOME_FONTE[f],
    atual: fonte === f,
    conteudo: (<><span className={`fonte-${f}`}>{NOME_FONTE[f]}</span>{fonte === f && <Icone nome="check" tamanho={14} />}</>),
    escolher: () => mudar({ fonte: f }),
  }))
  const comum = { aberto, abrir }
  const alinhamentos = r.alinhamentos ?? []
  const alinhamento = alinhamentos[0]
  return (
    <>
      {r.fontes && (
        <span data-menu="fonte">
          <Controle nome="fonte" titulo="Fonte" {...comum}
            menu={<MenuBarra classe="barra-menu-fontes" itens={itensFonte} fechar={fechar} />}
          >
            <Icone nome="texto" />
          </Controle>
        </span>
      )}
      {alinhamento && (
        <span data-menu="alinhar">
          <Controle nome="alinhar" titulo="Posição do texto" {...comum}
            menu={<GradeAlinhar atual={alinhamentos.length === 1 ? alinhamento : null} escolher={(a) => mudar({ alinhar: a })} fechar={fechar} />}
          >
            <IconeAlinhar a={alinhamento} />
          </Controle>
        </span>
      )}
    </>
  )
}
