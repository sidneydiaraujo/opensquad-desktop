/*
 * Grupos de controles da barra da selecao (T38.5, F15b): cor (e borda), forma, "T" das fontes (e o tamanho do
 * texto) e o "..." com o que nao cabe na barra. Cada um abre o seu popover embaixo do botao.
 */
import type { JSX } from 'react'
import { FORMAS } from '../../../../shared/blocos'
import { Icone } from '../../componentes/Icone'
import { NOME_FONTE, NOME_FORMA, NOME_TAMANHO, ORDEM_FONTES, TAMANHOS, corDaTecla } from './barra'
import { GradeAlinhar, IconeAlinhar } from './GradeAlinhar'
import { Bolinha, Controle, IconeForma, itensCor, MenuBarra, type Grupo } from './BarraPecas'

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
    </>
  )
}

export function GrupoForma({ r, aberto, abrir, fechar, mudar }: Grupo): JSX.Element | null {
  const formas = r.formas
  if (!formas) return null
  const itens = FORMAS.map((f) => ({
    chave: f,
    rotulo: NOME_FORMA[f],
    atual: formas.length === 1 && formas[0] === f,
    conteudo: <IconeForma forma={f} tamanho={32} />,
    escolher: () => mudar({ forma: f }),
  }))
  return (
    <span data-menu="forma">
      <Controle nome="forma" titulo="Forma" aberto={aberto} abrir={abrir}
        menu={<MenuBarra classe="barra-menu-formas" itens={itens} fechar={fechar} />}
      >
        <IconeForma forma={formas[0] ?? 'retangulo'} />
      </Controle>
    </span>
  )
}

/** "T": abre o menu das fontes (nome escrito na propria fonte). So com textos, o tamanho vem ao lado; depois, a posicao do texto. */
export function GrupoTexto({ r, aberto, abrir, fechar, mudar }: Grupo): JSX.Element {
  const unica = <T,>(v: T[] | null): T | null => (v?.length === 1 ? (v[0] ?? null) : null)
  const fonte = unica(r.fontes)
  const tamanho = unica(r.tamanhos)
  const itensFonte = ORDEM_FONTES.map((f) => ({
    chave: f,
    rotulo: NOME_FONTE[f],
    atual: fonte === f,
    conteudo: (<><span className={`fonte-${f}`}>{NOME_FONTE[f]}</span>{fonte === f && <Icone nome="check" tamanho={14} />}</>),
    escolher: () => mudar({ fonte: f }),
  }))
  const itensTamanho = TAMANHOS.map((t) => ({
    chave: t,
    rotulo: `Tamanho ${NOME_TAMANHO[t]}`,
    atual: tamanho === t,
    conteudo: (<><span>{NOME_TAMANHO[t]}</span>{tamanho === t && <Icone nome="check" tamanho={14} />}</>),
    escolher: () => mudar({ tamanho: t }),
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
      {r.tamanhos && (
        <span data-menu="tamanho">
          <Controle nome="tamanho" titulo="Tamanho do texto" classe="barra-fonte" {...comum}
            menu={<MenuBarra classe="barra-menu-fontes" itens={itensTamanho} fechar={fechar} />}
          >
            <span className="barra-fonte-nome">{tamanho ? NOME_TAMANHO[tamanho] : '—'}</span>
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

/** "...": o que nao cabe na barra (ordem de empilhar). Cada item e uma acao da selecao, sem perder nenhuma. */
export function GrupoMais({ aberto, abrir, fechar, frente, tras }: Pick<Grupo, 'aberto' | 'abrir' | 'fechar'> & { frente(): void; tras(): void }): JSX.Element {
  const itens = [
    { chave: 'frente', rotulo: 'Trazer para a frente', icone: 'frente' as const, escolher: frente },
    { chave: 'tras', rotulo: 'Mandar para trás', icone: 'tras' as const, escolher: tras },
  ].map((i) => ({
    chave: i.chave,
    rotulo: i.rotulo,
    atual: false,
    conteudo: (<><Icone nome={i.icone} /><span>{i.rotulo}</span></>),
    escolher: i.escolher,
  }))
  return (
    <span data-menu="mais">
      <Controle nome="mais" titulo="Mais ações" aberto={aberto} abrir={abrir}
        menu={<MenuBarra classe="barra-menu-mais" itens={itens} fechar={fechar} />}
      >
        <Icone nome="mais-h" />
      </Controle>
    </span>
  )
}
