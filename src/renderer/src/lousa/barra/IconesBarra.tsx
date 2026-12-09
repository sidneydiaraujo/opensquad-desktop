// Icone de cada ferramenta da barra: o mesmo conjunto das outras telas (componentes/icones.ts).
import type { JSX } from 'react'
import { Icone } from '../../componentes/Icone'
import type { NomeIcone } from '../../componentes/icones'
import type { Gaveta } from '../../lateral/gaveta'
import type { IdFerramenta } from './ferramentas'

const NOME: Record<IdFerramenta, NomeIcone> = {
  selecionar: 'seta',
  mover: 'mao',
  sticky: 'nota',
  texto: 'texto',
  forma: 'formas',
  frame: 'frame',
  templates: 'tpl',
  desfazer: 'desfaz',
  refazer: 'refaz',
}

export const IconeFerramenta = ({ id }: { id: IdFerramenta }): JSX.Element => <Icone nome={NOME[id]} />

const NOME_GAVETA: Record<Gaveta, NomeIcone> = { quadros: 'grade', historico: 'hist', arquivos: 'arquivo' }

export const IconeGaveta = ({ gaveta }: { gaveta: Gaveta }): JSX.Element => <Icone nome={NOME_GAVETA[gaveta]} />
