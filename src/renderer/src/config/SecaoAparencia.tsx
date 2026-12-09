// Secao Aparencia da janela de Configuracoes (F9a, foto ajustes.png): o tema da tela e a cor de destaque.
// Quem grava e aplica e o temas/aplicar.ts (trocarTema, trocarDestaque); aqui so a escolha.
import { useState } from 'react'
import { destaqueAtualNome, trocarDestaque, trocarTema } from '../temas/aplicar'
import type { NomeTema } from '../temas/contrato'
import { DESTAQUES, DESTAQUES_NOMES, type NomeDestaque } from '../temas/destaque'
import { useTema } from '../temas/useTema'

const NOME_TEMA: Record<NomeTema, string> = { claro: 'Claro', escuro: 'Escuro' }
const NOME_DESTAQUE: Record<NomeDestaque, string> = {
  turquesa: 'Turquesa',
  azul: 'Azul',
  roxo: 'Roxo',
  rosa: 'Rosa',
  verde: 'Verde',
  grafite: 'Grafite',
}

export function SecaoAparencia(): React.JSX.Element {
  const tema = useTema()
  const [destaque, setDestaque] = useState<NomeDestaque>(destaqueAtualNome)
  const escolherDestaque = (nome: NomeDestaque): void => {
    trocarDestaque(nome)
    setDestaque(nome)
  }
  return (
    <>
      <div className="config-linha">
        <div className="config-rotulo">
          <strong>Tema</strong>
          <small>Claro é o padrão</small>
        </div>
        <div className="config-segmentos" role="radiogroup" aria-label="Tema da tela">
          {(Object.keys(NOME_TEMA) as NomeTema[]).map((nome) => (
            <button
              key={nome}
              type="button"
              role="radio"
              aria-checked={tema === nome}
              className="config-segmento"
              onClick={() => trocarTema(nome)}
            >
              {NOME_TEMA[nome]}
            </button>
          ))}
        </div>
      </div>
      <div className="config-linha">
        <div className="config-rotulo">
          <strong>Cor de destaque</strong>
          <small>Botões, seleção e a luvinha.</small>
        </div>
        <div className="config-cores" role="radiogroup" aria-label="Cor de destaque">
          {DESTAQUES_NOMES.map((nome) => (
            <button
              key={nome}
              type="button"
              role="radio"
              aria-checked={destaque === nome}
              aria-label={NOME_DESTAQUE[nome]}
              title={NOME_DESTAQUE[nome]}
              className="config-cor"
              style={{ background: DESTAQUES[nome][tema].marca }}
              onClick={() => escolherDestaque(nome)}
            />
          ))}
          <span className="config-cor-nome">{NOME_DESTAQUE[destaque]}</span>
        </div>
      </div>
    </>
  )
}
