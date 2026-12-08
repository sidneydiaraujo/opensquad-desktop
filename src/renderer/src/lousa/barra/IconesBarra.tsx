// Icone de cada ferramenta da barra: o mesmo conjunto das outras telas (componentes/icones.ts).
import type { JSX } from 'react'
import { Icone } from '../../componentes/Icone'
import type { NomeIcone } from '../../componentes/icones'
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
