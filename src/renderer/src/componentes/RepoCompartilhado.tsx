// "Repositório compartilhado" no cartao da conta (D68): o endereco https e a pasta da copia. O main
// confere o endereco e baixa a copia com o login desta conta; a pasta vem pela ficha do seletor.
import { useState } from 'react'
import type { PerfilComConta } from '../../../shared/model'
import { mensagemDe } from './erro'

interface Props {
  perfil: PerfilComConta
  /** `ficha` = pasta vazia escolhida no seletor; null = a pasta padrao. */
  aoLigar(url: string, ficha: string | null): Promise<void>
  aoDesligar(): Promise<void>
}

function Ligado({ perfil, aoDesligar }: Pick<Props, 'perfil' | 'aoDesligar'>): React.JSX.Element {
  const [erro, setErro] = useState<string | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const { url, pasta } = perfil.compartilhado ?? { url: '', pasta: '' }
  const desligar = async (): Promise<void> => {
    setErro(null)
    try {
      await aoDesligar()
    } catch (e) {
      setErro(mensagemDe(e))
    }
  }
  return (
    <>
      <p className="git-dica">
        <span className="apagado">Endereço</span> {url}
        <br />
        <span className="apagado">Cópia em</span> {pasta}
      </p>
      <p className="apagado git-dica">Fica na lateral, em “Compartilhado”. Os agentes desta conta só leem a pasta; quem envia é você.</p>
      {confirmando ? (
        <div className="cartao-acoes">
          <span>Tirar da conta e da lateral? Os arquivos ficam na pasta.</span>
          <button className="botao-pequeno" onClick={() => void desligar()}>
            Desligar
          </button>
          <button className="botao-pequeno" onClick={() => setConfirmando(false)}>
            Cancelar
          </button>
        </div>
      ) : (
        <div className="cartao-acoes">
          <button className="botao-pequeno" onClick={() => setConfirmando(true)}>
            Desligar…
          </button>
        </div>
      )}
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </>
  )
}

function Ligar({ perfil, aoLigar }: Pick<Props, 'perfil' | 'aoLigar'>): React.JSX.Element {
  const [url, setUrl] = useState('')
  const [pasta, setPasta] = useState<{ ficha: string; caminho: string } | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [baixando, setBaixando] = useState(false)

  const escolher = async (): Promise<void> => {
    const escolha = await window.lousa.repos.escolherPasta().catch((e: unknown) => (setErro(mensagemDe(e)), null))
    if (escolha) setPasta({ ficha: escolha.ficha, caminho: escolha.caminho })
  }
  const ligar = async (): Promise<void> => {
    setErro(null)
    setBaixando(true)
    try {
      await aoLigar(url, pasta?.ficha ?? null)
    } catch (e) {
      setErro(mensagemDe(e))
      // a ficha e de uso unico: depois de uma tentativa, escolhe de novo
      setPasta(null)
    } finally {
      setBaixando(false)
    }
  }
  return (
    <>
      <p className="apagado git-dica">
        Um repositório com skills e informações para todos (Azure DevOps, GitHub…). O Mãozinha mantém uma cópia neste PC, atualizada
        ao abrir e a cada 15 min com a VPN ligada.
      </p>
      <label className="git-campo">
        <span>Endereço https</span>
        <input
          value={url}
          maxLength={500}
          placeholder="https://dev.azure.com/org/projeto/_git/repositorio"
          aria-label="Endereço do repositório compartilhado"
          onChange={(e) => setUrl(e.target.value)}
        />
      </label>
      <p className="apagado git-dica">
        Cópia em: {pasta ? pasta.caminho : `Maozinha\\compartilhado\\${perfil.id.replace(/[^a-z0-9-]/gi, '-')} (na pasta do usuário)`}{' '}
        <button className="botao-link" disabled={baixando} onClick={() => void escolher()}>
          {pasta ? 'trocar' : 'escolher outra pasta vazia'}
        </button>
      </p>
      {!perfil.git?.githubProprio && (
        <p className="git-dica aviso-suave">Dica: marque “Login do git só desta conta” em Git para o envio usar o login desta conta, não o do PC.</p>
      )}
      <div className="cartao-acoes">
        <button className="botao-pequeno" disabled={baixando || url.trim() === ''} onClick={() => void ligar()}>
          {baixando ? 'Baixando…' : 'Ligar e baixar'}
        </button>
      </div>
      {baixando && <p className="apagado git-dica">Na primeira vez, o Windows pode abrir o login da conta.</p>}
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </>
  )
}

export function RepoCompartilhadoSecao(props: Props): React.JSX.Element {
  const { perfil } = props
  return (
    <details className="git-conta repo-compartilhado" data-compartilhado={perfil.id}>
      <summary>
        Repositório compartilhado <span className="apagado">{perfil.compartilhado ? 'ligado' : 'nenhum'}</span>
      </summary>
      {perfil.compartilhado ? <Ligado perfil={perfil} aoDesligar={props.aoDesligar} /> : <Ligar perfil={perfil} aoLigar={props.aoLigar} />}
    </details>
  )
}
