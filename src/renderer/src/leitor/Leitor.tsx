// Leitor ao lado da lateral (T7.4, D116): pagina, imagem, JSON, tabela e md do jeito de cada um, ou o codigo com numero de
// linha. Recarrega sozinho quando um terminal mexe no arquivo. O corpo e de Corpo.tsx.
import { useEffect, useRef, useState } from 'react'
import { visaoDe, type Visao } from '../../../shared/previa'
import { mensagemDe } from '../componentes/erro'
import { Icone } from '../componentes/Icone'
import '../estilos/leitor.css'
import '../estilos/leitor-visoes.css'
import { Corpo } from './Corpo'
import { gravarPaginaAmpla, lerPaginaAmpla } from './medida'
import type { ArquivoAberto } from './useArquivoAberto'
import { useConteudo } from './useConteudo'
import { useLargura } from './useLargura'
import { useLeitorFixo } from './useLeitorFixo'

interface Props {
  arquivo: ArquivoAberto
  repoNome: string
  aoFechar(): void
  aoAbrir(repoId: string, relativo: string): void
  aoAvisar(texto: string): void
}

const VER: Record<Exclude<Visao, 'codigo'>, string> = {
  pagina: 'Ver página',
  imagem: 'Ver imagem',
  json: 'Ver em árvore',
  tabela: 'Ver em tabela',
  markdown: 'Ver formatado',
}

/** Tela toda: a pagina lembra a ultima escolha; os outros arquivos abrem sempre no painel. Esc volta ao painel. */
function useAmplo(pagina: boolean): { amplo: boolean; alternar(): void } {
  const [amplo, setAmplo] = useState(() => pagina && lerPaginaAmpla())
  const por = (novo: boolean): void => {
    setAmplo(novo)
    if (pagina) gravarPaginaAmpla(novo)
  }
  useEffect(() => {
    if (!amplo) return
    const aoTeclar = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && !document.querySelector('[role="dialog"], [aria-modal="true"]')) setAmplo(false)
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [amplo])
  return { amplo, alternar: () => por(!amplo) }
}

export function Leitor({ arquivo, repoNome, aoFechar, aoAbrir, aoAvisar }: Props): React.JSX.Element {
  const { conteudo, erro, atualizado, versao, recarregar } = useConteudo(arquivo)
  const { largura, aoApertarAlca } = useLargura()
  const secao = useRef<HTMLElement>(null)
  const { fixo, alternar: alternarFixo } = useLeitorFixo(secao)
  const visao = visaoDe(arquivo.relativo)
  const [formatado, setFormatado] = useState(true)
  const { amplo, alternar: alternarAmplo } = useAmplo(visao === 'pagina')
  const nome = arquivo.relativo.slice(arquivo.relativo.lastIndexOf('/') + 1)
  const pasta = [repoNome, ...arquivo.relativo.split('/').slice(0, -1)].join(' / ')
  const falhar = (e: unknown): void => aoAvisar(mensagemDe(e))

  return (
    <section ref={secao} className={`leitor${fixo ? ' fixo' : ''}${amplo ? ' amplo' : ''}`} data-sobre-lousa="" style={{ width: largura }} aria-label={`Leitor: ${nome}`}>
      <header className="leitor-topo">
        <Icone nome="arquivo" tamanho={18} className="leitor-icone" />
        <div className="leitor-titulo">
          <strong title={arquivo.relativo}>{nome}</strong>
          <small>{pasta}</small>
        </div>
        {atualizado && <span className="leitor-atualizado">atualizado agora</span>}
        {visao !== 'codigo' && conteudo.tipo === 'texto' && (
          <button className="leitor-alterna" onClick={() => setFormatado((f) => !f)}>
            {formatado ? 'Ver código' : VER[visao]}
          </button>
        )}
        <button
          className="leitor-acao leitor-ampliar"
          title={amplo ? 'Voltar ao painel (Esc)' : 'Abrir na tela toda'}
          aria-label={amplo ? 'Voltar ao painel' : 'Abrir na tela toda'}
          onClick={alternarAmplo}
        >
          <Icone nome={amplo ? 'min' : 'max'} tamanho={17} />
        </button>
        {!amplo && <button
          className="leitor-acao leitor-alfinete"
          title={fixo ? 'Soltar: voltar a flutuar sobre a lousa' : 'Fixar: a lousa começa depois do leitor'}
          aria-label={fixo ? 'Soltar o leitor' : 'Fixar o leitor'}
          aria-pressed={fixo}
          onClick={alternarFixo}
        >
          <Icone nome="alfinete" tamanho={17} />
        </button>}
        {conteudo.podeAbrirFora && (
          <button
            className="leitor-acao"
            title="Abrir no programa do Windows"
            aria-label="Abrir fora"
            onClick={() => void window.lousa.arquivos.abrirFora(arquivo.repoId, arquivo.relativo).catch(falhar)}
          >
            <Icone nome="envia" tamanho={18} />
          </button>
        )}
        <button
          className="leitor-acao"
          title="Mostrar no Explorador de Arquivos do Windows"
          aria-label="Mostrar na pasta"
          onClick={() => void window.lousa.arquivos.mostrarNaPasta(arquivo.repoId, arquivo.relativo).catch(falhar)}
        >
          <Icone nome="pasta" tamanho={18} />
        </button>
        <button className="leitor-acao" aria-label="Fechar o leitor" title="Fechar" onClick={aoFechar}>
          <Icone nome="x" tamanho={18} />
        </button>
      </header>
      {erro && (
        <p className="erro leitor-erro" role="alert">
          {erro}
        </p>
      )}
      <div className="leitor-corpo">
        <Corpo
          arquivo={arquivo}
          conteudo={conteudo}
          versao={versao}
          formatado={formatado}
          aoRecarregar={recarregar}
          aoAbrir={aoAbrir}
          aoAvisar={aoAvisar}
        />
      </div>
      {!amplo && <div className="leitor-alca" onMouseDown={aoApertarAlca} title="Arraste para mudar a largura" />}
    </section>
  )
}
