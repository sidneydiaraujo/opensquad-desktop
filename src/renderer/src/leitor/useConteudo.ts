// Conteudo do arquivo aberto no leitor (T7.4): relido quando o vigia avisa que ele mudou. `versao` sobe tambem quando muda
// um vizinho da mesma pasta (D116): a pagina HTML recarrega quando o agente mexe no CSS ou na imagem dela.
import { useEffect, useState } from 'react'
import type { ConteudoArquivo } from '../../../shared/model'
import { mensagemDe } from '../componentes/erro'
import { pastaDe } from '../explorador/arvore'
import { vigiarPastas } from '../explorador/vigiar'
import type { ArquivoAberto } from './useArquivoAberto'

const FLASH_MS = 3_000
/** Um agente grava varias vezes seguidas: a pagina recarrega uma vez, quando ele para. */
const JUNTAR_MS = 400

export function useConteudo(arquivo: ArquivoAberto) {
  const [conteudo, setConteudo] = useState<ConteudoArquivo>(arquivo.conteudo)
  const [erro, setErro] = useState<string | null>(null)
  const [atualizado, setAtualizado] = useState(false)
  const [versao, setVersao] = useState(0)
  const { repoId, relativo } = arquivo

  // a pasta do arquivo e vigiada mesmo fechada na arvore (D17)
  useEffect(() => {
    vigiarPastas('leitor', [{ repoId, relativo: pastaDe(relativo) }])
    return () => vigiarPastas('leitor', [])
  }, [repoId, relativo])

  useEffect(() => {
    let relogio = 0
    const parar = window.lousa.arquivos.aoMudar((repo, caminhos) => {
      if (repo !== repoId) return
      if (caminhos.some((c) => pastaDe(c) === pastaDe(relativo))) {
        window.clearTimeout(relogio)
        relogio = window.setTimeout(() => setVersao((v) => v + 1), JUNTAR_MS)
      }
      if (!caminhos.includes(relativo)) return
      window.lousa.arquivos
        .ler(repoId, relativo)
        .then((c) => {
          setConteudo(c)
          setErro(null)
          setAtualizado(true)
        })
        .catch((e: unknown) => setErro(mensagemDe(e)))
    })
    return () => {
      window.clearTimeout(relogio)
      parar()
    }
  }, [repoId, relativo])

  useEffect(() => {
    if (!atualizado) return
    const id = window.setTimeout(() => setAtualizado(false), FLASH_MS)
    return () => window.clearTimeout(id)
  }, [atualizado])

  return { conteudo, erro, atualizado, versao, recarregar: () => setVersao((v) => v + 1) }
}
