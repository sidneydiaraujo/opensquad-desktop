// Icone de cada ferramenta da barra: o mesmo conjunto das outras telas (componentes/icones.ts).
import type { JSX } from 'react'
import { Icone } from '../../componentes/Icone'
import type { NomeIcone } from '../../componentes/icones'
import type { TipoForma } from '../../../../shared/blocos'
import type { Gaveta } from '../../lateral/gaveta'
import { IconeForma } from '../blocos/BarraPecas'
import type { IdFerramenta } from './ferramentas'

const NOME: Record<IdFerramenta, NomeIcone> = {
  'novo-quadro': 'quadro-novo',
  selecionar: 'seta',
  mover: 'mao',
  sticky: 'nota',
  texto: 'texto',
  forma: 'formas',
  seta: 'seta-solta',
  frame: 'frame',
  templates: 'tpl',
  lista: 'lista',
  procurar: 'busca',
  atalhos: 'teclado',
  desfazer: 'desfaz',
  refazer: 'refaz',
}

/** O botao da forma mostra a ultima forma escolhida (T43.2); antes da primeira escolha, o icone de formas. */
export const IconeFerramenta = ({ id, forma }: { id: IdFerramenta; forma?: TipoForma | null }): JSX.Element =>
  id === 'forma' && forma ? <IconeForma forma={forma} tamanho={22} /> : <Icone nome={NOME[id]} />

const NOME_GAVETA: Record<Gaveta, NomeIcone> = { quadros: 'grade', historico: 'hist', arquivos: 'arquivo' }

export const IconeGaveta = ({ gaveta }: { gaveta: Gaveta }): JSX.Element => <Icone nome={NOME_GAVETA[gaveta]} />
