// O corpo do leitor: escolhe como o arquivo aparece (D116). Pagina e imagem vem do main pelo endereco da previa, entao
// aparecem mesmo acima do limite de texto.
import { useMemo } from 'react'
import type { ConteudoArquivo } from '../../../shared/model'
import { enderecoDaPrevia, visaoDe } from '../../../shared/previa'
import { mensagemDe } from '../componentes/erro'
import { ArvoreJson } from './ArvoreJson'
import { colorir } from './colorir'
import { lerJson, lerTabela } from './dados'
import { renderizarMarkdown, resolverLink } from './markdown'
import { Pagina } from './Pagina'
import { Tabela } from './Tabela'
import type { ArquivoAberto } from './useArquivoAberto'

function tamanhoLegivel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
}

function Codigo({ texto, relativo }: { texto: string; relativo: string }): React.JSX.Element {
  const numeros = useMemo(() => Array.from({ length: texto.split('\n').length }, (_, i) => i + 1).join('\n'), [texto])
  const pedacos = useMemo(() => colorir(texto, relativo), [texto, relativo])
  return (
    <div className="leitor-codigo">
      <pre className="leitor-numeros" aria-hidden="true">
        {numeros}
      </pre>
      <pre className="leitor-texto">
        {pedacos.map((p, i) => (p.classe ? <span key={i} className={`cod-${p.classe}`}>{p.texto}</span> : p.texto))}
      </pre>
    </div>
  )
}

function Json({ texto, relativo }: { texto: string; relativo: string }): React.JSX.Element {
  const leitura = useMemo(() => lerJson(texto), [texto])
  if (leitura.ok) return <ArvoreJson valor={leitura.valor} />
  return (
    <>
      <p className="leitor-barra leitor-recado">Não deu para montar a árvore (o arquivo tem comentários ou um erro de escrita). Este é o texto dele.</p>
      <Codigo texto={texto} relativo={relativo} />
    </>
  )
}

function TabelaDoTexto({ texto }: { texto: string }): React.JSX.Element {
  return <Tabela linhas={useMemo(() => lerTabela(texto), [texto])} />
}

interface Props {
  arquivo: ArquivoAberto
  conteudo: ConteudoArquivo
  versao: number
  formatado: boolean
  aoRecarregar(): void
  aoAbrir(repoId: string, relativo: string): void
  aoAvisar(texto: string): void
}

function Markdown({ arquivo, texto, aoAbrir, aoAvisar }: Pick<Props, 'arquivo' | 'aoAbrir' | 'aoAvisar'> & { texto: string }): React.JSX.Element {
  const html = useMemo(() => renderizarMarkdown(texto), [texto])
  // links: http(s) no navegador; relativos abrem aqui; o resto e ignorado
  function aoClicar(e: React.MouseEvent): void {
    const link = (e.target as HTMLElement).closest('a')
    if (!link) return
    e.preventDefault()
    const href = link.getAttribute('href') ?? ''
    if (/^https?:/i.test(href)) {
      window.lousa.arquivos.abrirLink(href).catch((falha: unknown) => aoAvisar(mensagemDe(falha)))
      return
    }
    const destino = resolverLink(arquivo.relativo, href)
    if (destino) aoAbrir(arquivo.repoId, destino)
  }
  return <div className="leitor-md" onClick={aoClicar} dangerouslySetInnerHTML={{ __html: html }} />
}

export function Corpo({ arquivo, conteudo, versao, formatado, aoRecarregar, aoAbrir, aoAvisar }: Props): React.JSX.Element {
  const { repoId, relativo } = arquivo
  const visao = formatado ? visaoDe(relativo) : 'codigo'
  if (visao === 'pagina') return <Pagina repoId={repoId} relativo={relativo} versao={versao} aoRecarregar={aoRecarregar} />
  if (visao === 'imagem') {
    return (
      <div className="leitor-imagem">
        <img src={enderecoDaPrevia(repoId, relativo, versao)} alt={relativo} />
      </div>
    )
  }
  if (conteudo.tipo === 'binario') return <p className="leitor-vazio">Este arquivo não é texto.</p>
  if (conteudo.tipo === 'grande') {
    return <p className="leitor-vazio">Arquivo grande demais para o leitor ({tamanhoLegivel(conteudo.tamanho)}).</p>
  }
  if (visao === 'json') return <Json texto={conteudo.texto} relativo={relativo} />
  if (visao === 'tabela') return <TabelaDoTexto texto={conteudo.texto} />
  if (visao === 'markdown') return <Markdown arquivo={arquivo} texto={conteudo.texto} aoAbrir={aoAbrir} aoAvisar={aoAvisar} />
  return <Codigo texto={conteudo.texto} relativo={relativo} />
}
