// Pastas e arquivos que a lateral mostra (T7.1). A tela manda repoId + caminho relativo;
// o caminho absoluto e montado aqui, a partir do repo salvo, e nunca sai da pasta dele.
import type { Abertura, ConteudoArquivo, ItemArquivo } from '../../shared/model'
import type { ServicoRepos } from '../repos/servico'
import {
  BYTES_AMOSTRA,
  LIMITE_TEXTO,
  caminhoDentro,
  continuaDentro,
  comoAbrir,
  decodificar,
  ordenar,
  pareceBinario,
  podeAbrirFora,
  visivel,
} from './regras'

export interface DepsArquivos {
  repos: Pick<ServicoRepos, 'obter'>
  /** Filhos diretos da pasta (atalho para pasta conta como pasta). */
  listarPasta(caminho: string): ItemArquivo[]
  /** Tamanho em bytes; null se nao existe ou nao e arquivo. */
  tamanho(caminho: string): number | null
  lerBytes(caminho: string): Uint8Array
  /** shell.openPath: '' deu certo; senao a mensagem do Windows. */
  abrirNoWindows(caminho: string): Promise<string>
  mostrarNaPasta(caminho: string): void
  /** Caminho depois de atalhos e juncoes; null se nao existe ou o Windows nao deixa ver. */
  caminhoReal(caminho: string): string | null
}

const FORA_DA_PASTA = 'Arquivo fora da pasta'
const NAO_ENCONTRADO = 'Arquivo não encontrado'

function nomeDe(relativo: string): string {
  const partes = relativo.split(/[\\/]/).filter((p) => p !== '')
  return partes[partes.length - 1] ?? ''
}

export class ServicoArquivos {
  constructor(private readonly deps: DepsArquivos) {}

  private absoluto(repoId: string, relativo: string): string {
    const raiz = this.deps.repos.obter(repoId).caminho
    const caminho = caminhoDentro(raiz, relativo)
    if (caminho === null) throw new Error(FORA_DA_PASTA)
    // R2.11: atalho ou juncao dentro da pasta que leva para fora dela tambem e fora
    const real = this.deps.caminhoReal(caminho)
    const raizReal = this.deps.caminhoReal(raiz)
    if (real !== null && raizReal !== null && !continuaDentro(raizReal, real)) throw new Error(FORA_DA_PASTA)
    return caminho
  }

  /** Para a previa (D116): o caminho no disco, so se o arquivo fica dentro da pasta salva; senao lanca. */
  caminhoConferido(repoId: string, relativo: string): string {
    return this.absoluto(repoId, relativo)
  }

  /** Filhos de uma pasta do repo, na ordem do VSCode e sem .git e afins. */
  listar(repoId: string, relativo: string): ItemArquivo[] {
    return ordenar(this.deps.listarPasta(this.absoluto(repoId, relativo)).filter((i) => visivel(i.nome)))
  }

  /** Conteudo para o leitor: texto ate 2 MB; binario e grande vem sem texto. */
  ler(repoId: string, relativo: string): ConteudoArquivo {
    const caminho = this.absoluto(repoId, relativo)
    const tamanho = this.deps.tamanho(caminho)
    if (tamanho === null) throw new Error(NAO_ENCONTRADO)
    const fora = podeAbrirFora(nomeDe(relativo))
    if (tamanho > LIMITE_TEXTO) return { tipo: 'grande', texto: '', tamanho, podeAbrirFora: fora }
    const bytes = this.deps.lerBytes(caminho)
    if (pareceBinario(bytes.subarray(0, BYTES_AMOSTRA)))
      return { tipo: 'binario', texto: '', tamanho, podeAbrirFora: fora }
    return { tipo: 'texto', texto: decodificar(bytes), tamanho, podeAbrirFora: fora }
  }

  /** Clique na lateral: documento vai para o programa do Windows; o resto, para o leitor. */
  async abrir(repoId: string, relativo: string): Promise<Abertura> {
    if (comoAbrir(nomeDe(relativo)) === 'fora') {
      await this.abrirFora(repoId, relativo)
      return { onde: 'fora' }
    }
    return { onde: 'leitor', conteudo: this.ler(repoId, relativo) }
  }

  /** So documento, midia ou texto que o programa padrao apenas mostra: clicar nunca roda nada. */
  async abrirFora(repoId: string, relativo: string): Promise<void> {
    const caminho = this.absoluto(repoId, relativo)
    if (!podeAbrirFora(nomeDe(relativo))) throw new Error('Este tipo de arquivo não abre fora da Mãozinha')
    if (this.deps.tamanho(caminho) === null) throw new Error(NAO_ENCONTRADO)
    const erro = await this.deps.abrirNoWindows(caminho)
    if (erro) throw new Error(erro)
  }

  mostrarNaPasta(repoId: string, relativo: string): void {
    this.deps.mostrarNaPasta(this.absoluto(repoId, relativo))
  }

  /** O arquivo existe e continua dentro da pasta salva? Para o link do terminal (R1.6); nunca lanca. */
  dentroEExiste(repoId: string, relativo: string): boolean {
    try {
      return this.deps.tamanho(this.absoluto(repoId, relativo)) !== null
    } catch {
      return false // fora da pasta
    }
  }
}
