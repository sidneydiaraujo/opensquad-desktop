// Convite da lousa vazia (F13, foto cena-vazia.png): a luva, "Por onde começamos?" e as portas que o app já tem.
// Cada botão chama o que a Lousa já faz (janela do Novo quadro, painel de templates, gaveta do histórico);
// aqui não há ação nova. A classe `lousa-vazia` fica no elemento de fora (a prova `lousa-vazia` procura por ela).
import type { JSX } from 'react'
import { TEMPLATES } from '../../../shared/templates'
import type { Template } from '../../../shared/templates/tipo'
import '../estilos/lousa-vazia.css'
import { Icone } from '../componentes/Icone'
import { CartaoTemplate } from './templates/CartaoTemplate'

/** Quantos templates o convite mostra: os primeiros da biblioteca (foto cena-vazia.png). */
const CARTOES = 4

interface Props {
  /** Um cartão de template: insere o template na lousa, no lugar de sempre (o painel de Templates faz igual). */
  aoTemplate(template: Template): void
  /** "Novo quadro": a mesma janelinha do duplo clique, no centro da lousa. */
  aoNovoQuadro(): void
  /** "Templates": o painel que o Ctrl+K e a barra de ferramentas já abrem. */
  aoTemplates(): void
  /** "Retomar sessão recente": abre a gaveta do histórico. */
  aoRetomar(): void
}

export function LousaVazia({ aoNovoQuadro, aoTemplates, aoRetomar, aoTemplate }: Props): JSX.Element {
  return (
    <section className="lousa-vazia" aria-labelledby="lousa-vazia-titulo">
      <Icone nome="mao" tamanho={84} traco={1.2} className="lousa-vazia-luva" />
      <h1 id="lousa-vazia-titulo" className="lousa-vazia-titulo">
        Por onde começamos?
      </h1>
      <p className="lousa-vazia-texto">Escolha um modelo ou abra um quadro. Cada quadro já nasce na conta certa.</p>
      <ul className="lousa-vazia-cartoes" aria-label="Modelos para começar">
        {TEMPLATES.slice(0, CARTOES).map((t) => (
          <li key={t.id}>
            <CartaoTemplate template={t} aoEscolher={aoTemplate} variante="convite" />
          </li>
        ))}
      </ul>
      <div className="lousa-vazia-acoes">
        <button type="button" className="lousa-vazia-botao lousa-vazia-principal" onClick={aoNovoQuadro}>
          <Icone nome="mais" tamanho={15} />
          Novo quadro
        </button>
        <button type="button" className="lousa-vazia-botao" onClick={aoTemplates}>
          <Icone nome="tpl" tamanho={15} />
          Templates
        </button>
        <button type="button" className="lousa-vazia-botao" onClick={aoRetomar}>
          <Icone nome="hist" tamanho={15} />
          Retomar sessão recente
        </button>
      </div>
      <p className="lousa-vazia-dica">Ou dê dois cliques em qualquer lugar da lousa.</p>
    </section>
  )
}
