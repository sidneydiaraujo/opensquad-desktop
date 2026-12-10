// Cartao de um template (F14b, fotos templates.png e cena-vazia.png): a miniatura sobre fundo cinza claro, o nome
// e a descricao. O mesmo cartao serve ao painel de Templates e ao convite da lousa vazia. As classes
// `templates-cartao` e `templates-nome` ficam so na variante "painel": as provas `templates` e `ferramentas`
// contam os cartoes do painel por elas, e os do convite nao podem entrar nessa conta.
import type { JSX } from 'react'
import '../../estilos/templates.css'
import type { Template } from '../../../../shared/templates/tipo'
import { Miniatura } from './Miniatura'

interface Props {
  template: Template
  aoEscolher(template: Template): void
  /** "painel" (janela de Templates) ou "convite" (lousa vazia). */
  variante?: 'painel' | 'convite'
}

export function CartaoTemplate({ template, aoEscolher, variante = 'painel' }: Props): JSX.Element {
  const painel = variante === 'painel'
  return (
    <button
      type="button"
      className={painel ? 'cartao-template templates-cartao' : 'cartao-template cartao-template-convite'}
      onClick={() => aoEscolher(template)}
    >
      <Miniatura template={template} />
      <span className={painel ? 'cartao-template-nome templates-nome' : 'cartao-template-nome'}>{template.nome}</span>
      <span className="cartao-template-resumo">{template.resumo}</span>
    </button>
  )
}
