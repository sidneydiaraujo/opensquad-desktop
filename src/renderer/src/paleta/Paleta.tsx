import { useEffect, useMemo, useState } from 'react'
import type { PerfilComConta, Quadro, Repo } from '../../../shared/model'
import '../estilos/paleta.css'
import { useMensagens } from '../lousa/useMensagens'
import { useListaVistas } from '../lousa/vistas'
import { Icone } from '../componentes/Icone'
import type { NomeIcone } from '../componentes/icones'
import { agruparItens, itemDeArquivo, itensDeAcao, itensDeMensagem, itensDeVista, itensLocais, type ItemPaleta } from './itens'

interface Props {
  repos: Repo[]
  quadros: Quadro[]
  perfis: PerfilComConta[]
  aoEscolher(item: ItemPaleta): void
  aoFechar(): void
}

const ICONE: Record<ItemPaleta['tipo'], NomeIcone> = {
  quadro: 'term',
  pasta: 'pasta',
  arquivo: 'arquivo',
  mensagem: 'envia',
  novoBloco: 'mais',
  lateral: 'recolhe',
  vista: 'mapa',
  templates: 'tpl',
  janela: 'marcador',
  telaLimpa: 'olho',
  ajustes: 'ajustes',
}

/** Arquivos do main, 150 ms depois da ultima tecla (a busca anda pelas pastas). */
function useArquivos(texto: string, repos: Repo[]): ItemPaleta[] {
  const [achados, setAchados] = useState<ItemPaleta[]>([])
  useEffect(() => {
    if (texto.trim().length < 2) {
      setAchados([])
      return
    }
    let ativo = true
    const relogio = window.setTimeout(() => {
      window.lousa.arquivos
        .buscar(texto)
        .then((r) => ativo && setAchados(r.map((a) => itemDeArquivo(a, repos))))
        .catch(() => ativo && setAchados([]))
    }, 150)
    return () => {
      ativo = false
      window.clearTimeout(relogio)
    }
  }, [texto, repos])
  return achados
}

/** As teclas da paleta, embaixo. */
function Rodape(): React.JSX.Element {
  return (
    <div className="paleta-rodape" aria-hidden="true">
      <span>
        <kbd>↑</kbd>
        <kbd>↓</kbd> escolher
      </span>
      <span>
        <kbd>Enter</kbd> abrir
      </span>
      <span>
        <kbd>Esc</kbd> fechar
      </span>
    </div>
  )
}

/** Ctrl+K (T12.1): digitar filtra; setas escolhem; Enter faz; Esc fecha. */
export function Paleta({ repos, quadros, perfis, aoEscolher, aoFechar }: Props): React.JSX.Element {
  const [texto, setTexto] = useState('')
  const [marcado, setMarcado] = useState(0)
  const arquivos = useArquivos(texto, repos)
  const { mensagens } = useMensagens()
  const vistas = useListaVistas()
  // Agrupado (Comandos, Quadros, Arquivos): a lista chata e a ordem das setas.
  const grupos = useMemo(
    () =>
      agruparItens([
        ...itensDeAcao(texto),
        ...itensLocais(repos, quadros, perfis, texto),
        ...itensDeMensagem(mensagens, texto),
        ...arquivos,
        ...itensDeVista(vistas, texto),
      ]),
    [repos, quadros, perfis, texto, arquivos, mensagens, vistas],
  )
  const itens = useMemo(() => grupos.flatMap((g) => g.itens), [grupos])
  const atual = Math.min(marcado, Math.max(0, itens.length - 1))

  function aoTecla(e: React.KeyboardEvent): void {
    if (e.key === 'Escape') aoFechar()
    else if (e.key === 'ArrowDown') setMarcado((atual + 1) % Math.max(1, itens.length))
    else if (e.key === 'ArrowUp') setMarcado((atual - 1 + itens.length) % Math.max(1, itens.length))
    else if (e.key === 'Enter' && itens[atual]) aoEscolher(itens[atual])
    else return
    e.preventDefault()
    // A janelinha "Novo quadro" abre durante este mesmo Enter e escuta Enter na janela:
    // sem parar aqui, ela criaria um agente sozinha.
    e.stopPropagation()
  }

  return (
    <div className="paleta-fundo" onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}>
      <div className="paleta" role="dialog" aria-label="Ir para">
        <div className="paleta-busca">
          <Icone nome="busca" tamanho={18} className="paleta-busca-icone" />
          <input
            autoFocus
            className="paleta-campo"
            placeholder="Quadro, pasta ou arquivo…"
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value)
              setMarcado(0)
            }}
            onKeyDown={aoTecla}
          />
        </div>
        <ul className="paleta-lista" role="listbox">
          {grupos.map((g) => (
            <li key={g.grupo} role="presentation" className="paleta-grupo-bloco">
              <div className="paleta-grupo" aria-hidden="true">
                {g.grupo}
              </div>
              <ul role="group" aria-label={g.grupo} className="paleta-grupo-itens">
                {g.itens.map((item) => {
                  const i = itens.indexOf(item)
                  return (
                    <li
                      key={item.chave}
                      role="option"
                      aria-selected={i === atual}
                      className={i === atual ? 'paleta-item marcado' : 'paleta-item'}
                      onMouseEnter={() => setMarcado(i)}
                      onMouseDown={(e) => e.preventDefault()} // o campo nao perde o foco
                      onClick={() => aoEscolher(item)}
                    >
                      <Icone nome={ICONE[item.tipo]} tamanho={16} className="paleta-icone" />
                      <span className="paleta-titulo">{item.titulo}</span>
                      <span className="paleta-detalhe">{item.detalhe}</span>
                    </li>
                  )
                })}
              </ul>
            </li>
          ))}
          {itens.length === 0 && <li className="paleta-vazia">Nada encontrado</li>}
        </ul>
        <Rodape />
      </div>
    </div>
  )
}
