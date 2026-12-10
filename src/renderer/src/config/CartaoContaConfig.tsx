// Cartao de uma conta na secao Contas (F9b, foto ajustes-contas.png): a bolinha com a letra, o nome, o tipo
// (Claude, Codex ou OpenCode), o resumo (pasta, uso, git) e o "Editar", que abre o que o cartao antigo fazia: renomear,
// atualizar, entrar, pasta livre, git e repositorio compartilhado. Mesmas chamadas de topo/useContas.ts.
import { useState, type CSSProperties, type KeyboardEvent } from 'react'
import { ehClaude, NOME_DO_PROVEDOR, temLogin, type PerfilComConta } from '../../../shared/model'
import { GitDaContaSecao } from '../componentes/GitDaConta'
import { JanelaLogin } from '../componentes/JanelaLogin'
import { InstalarPrograma } from '../componentes/PassosLogin'
import { PastaLivreSecao } from '../componentes/PastaLivre'
import { SeloPlano } from '../componentes/SeloPlano'
import { RepoCompartilhadoSecao } from '../componentes/RepoCompartilhado'
import { mensagemDe } from '../componentes/erro'
import { abaDaConta } from '../lousa/abaDaConta'
import { useUsoConta } from '../topo/UsoConta'
import { avisoDeEmail, type Contas } from '../topo/useContas'
import { linhaDaConta, resumoDoGit, semUsoNaConta } from './contaResumo'
import { PlanoDaContaSecao } from './PlanoDaConta'

interface Props {
  perfil: PerfilComConta
  contas: Contas
  todos: PerfilComConta[]
}

/** Nome da conta e as acoes que ja existiam no cartao: renomear (Enter salva, Esc cancela), atualizar, entrar. */
function EdicaoBasica({ perfil, contas, aoEntrar }: { perfil: PerfilComConta; contas: Contas; aoEntrar(): void }): React.JSX.Element {
  const [rascunho, setRascunho] = useState(perfil.nome)
  const [falha, setFalha] = useState<string | null>(null)
  const [atualizando, setAtualizando] = useState(false)

  async function salvar(): Promise<void> {
    const nome = rascunho.trim()
    if (nome === '' || nome === perfil.nome) return
    try {
      setFalha(null)
      await contas.renomear(perfil, nome)
    } catch (e) {
      setFalha(mensagemDe(e))
    }
  }
  async function atualizar(): Promise<void> {
    setAtualizando(true)
    try {
      setFalha(null)
      await contas.atualizar(perfil)
    } catch (e) {
      setFalha(mensagemDe(e))
    } finally {
      setAtualizando(false)
    }
  }
  const teclou = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter') void salvar()
    if (e.key === 'Escape') {
      e.stopPropagation() // Esc desfaz so o nome, nao fecha a janela
      setRascunho(perfil.nome)
    }
  }
  return (
    <>
      <div className="config-campo-texto">
        <label>
          <span>Nome da conta</span>
          <input value={rascunho} maxLength={40} onChange={(e) => setRascunho(e.target.value)} onKeyDown={teclou} />
        </label>
        <button type="button" className="config-botao" disabled={rascunho.trim() === '' || rascunho.trim() === perfil.nome} onClick={() => void salvar()}>
          Salvar nome
        </button>
      </div>
      <div className="config-acoes">
        <button type="button" className="config-botao" disabled={atualizando} onClick={() => void atualizar()}>
          {atualizando ? 'Atualizando…' : 'Atualizar'}
        </button>
        {temLogin(perfil.provedor) && (
          <button type="button" className="config-botao" onClick={aoEntrar}>
            {perfil.conta.logado ? 'Trocar login' : 'Entrar'}
          </button>
        )}
      </div>
      {falha && (
        <p className="erro" role="alert">
          {falha}
        </p>
      )}
    </>
  )
}

function Resumo({ perfil }: { perfil: PerfilComConta }): React.JSX.Element {
  const uso = useUsoConta(perfil.id)
  // so o Claude tem a linha de status com o uso; Codex e OpenCode dizem que nao aparece
  const linhasDeUso = !ehClaude(perfil.provedor) ? [semUsoNaConta(perfil.provedor)] : uso ? [...uso.linhas, uso.visto] : ['Sem dado ainda']
  return (
    <dl className="config-conta-resumo">
      <div>
        <dt>Pasta</dt>
        <dd title={perfil.configDir}>{perfil.configDir}</dd>
      </div>
      <div>
        <dt>Uso</dt>
        <dd>
          {linhasDeUso.map((l) => (
            <span key={l}>{l}</span>
          ))}
        </dd>
      </div>
      <div>
        <dt>Git da conta</dt>
        <dd>{resumoDoGit(perfil.git)}</dd>
      </div>
      {perfil.pastaLivre && (
        <div>
          <dt>Pasta livre</dt>
          <dd title={perfil.pastaLivre}>{perfil.pastaLivre}</dd>
        </div>
      )}
    </dl>
  )
}

export function CartaoContaConfig({ perfil, contas, todos }: Props): React.JSX.Element {
  const [editando, setEditando] = useState(false)
  const [entrando, setEntrando] = useState(false)
  const aba = abaDaConta(perfil)
  const { conta } = perfil
  const aviso = avisoDeEmail(perfil, todos)
  return (
    <article className="config-conta" data-conta={perfil.id} style={{ '--cor': perfil.cor } as CSSProperties}>
      <header>
        <span className={`config-conta-mono${aba.cheia ? '' : ' config-conta-mono-vazia'}`} aria-hidden="true">
          {aba.letra}
        </span>
        <div className="config-conta-nome">
          <strong>
            {perfil.nome}
            <SeloPlano perfil={perfil} />
            <span className="config-selo config-selo-provedor">{NOME_DO_PROVEDOR[perfil.provedor]}</span>
            {perfil.ehPadrao && (
              <span className="config-selo" title="Mesma conta do VSCode e dos terminais fora da Mãozinha">
                Mesma do VSCode
              </span>
            )}
          </strong>
          <small>{linhaDaConta(conta, perfil.provedor)}</small>
        </div>
        {!conta.logado && temLogin(perfil.provedor) && (
          <button type="button" className="config-botao config-botao-pri" onClick={() => setEntrando(true)}>
            Entrar
          </button>
        )}
        <button type="button" className="config-botao config-conta-editar" aria-expanded={editando} onClick={() => setEditando((e) => !e)}>
          {editando ? 'Fechar' : 'Editar'}
        </button>
      </header>
      {conta.erro && (
        <p className="erro" role="alert">
          {conta.erro}
        </p>
      )}
      {!temLogin(perfil.provedor) && !conta.logado && <InstalarPrograma provedor={perfil.provedor} />}
      {aviso && (
        <p className="aviso-conta" role="status">
          {aviso}
        </p>
      )}
      <Resumo perfil={perfil} />
      {editando && (
        <div className="config-conta-edicao">
          <EdicaoBasica perfil={perfil} contas={contas} aoEntrar={() => setEntrando(true)} />
          <PlanoDaContaSecao perfil={perfil} aoSalvar={(plano) => contas.definirPlano(perfil, plano)} />
          <PastaLivreSecao perfil={perfil} aoSalvar={(ficha) => contas.definirPastaLivre(perfil, ficha)} />
          <GitDaContaSecao perfil={perfil} aoSalvar={(git) => contas.definirGit(perfil, git)} />
          <RepoCompartilhadoSecao
            perfil={perfil}
            aoLigar={(url, ficha) => contas.ligarCompartilhado(perfil, url, ficha)}
            aoDesligar={() => contas.desligarCompartilhado(perfil)}
          />
        </div>
      )}
      {entrando && (
        <JanelaLogin
          perfil={perfil}
          aoConcluir={(c) => contas.entrou(perfil, c)}
          conferirEmail={(email) => avisoDeEmail({ ...perfil, conta: { ...conta, email } }, todos)}
          aoFechar={() => setEntrando(false)}
        />
      )}
    </article>
  )
}
