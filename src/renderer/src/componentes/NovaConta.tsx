// "+ Nova conta" (T1.8; visual da foto conta.png, F14b): janela em tres passos (qual IA, nome, pasta da conta).
// O main cria a pasta vazia da conta; o login e feito depois, no primeiro quadro (o OpenCode nao tem login, D92). Abre de dentro de Configuracoes,
// Contas: o veu cobre a tela e o Esc / "Cancelar" volta para a lista.
import { useState, type FormEvent, type KeyboardEvent } from 'react'
import type { PlanoConta, Provedor } from '../../../shared/model'
import { EscolhaPlano } from '../config/PlanoDaConta'
import { Icone } from './Icone'
import { mensagemDe } from './erro'
import { pastaDaConta, seloDaConta } from './pastaDaConta'

interface Props {
  aoCriar(provedor: Provedor, nome: string, plano?: PlanoConta): Promise<void>
  aoCancelar(): void
}

const OPCOES: Array<{ provedor: Provedor; rotulo: string; dica: string }> = [
  { provedor: 'claude', rotulo: 'Claude Code', dica: 'Assinatura Pro ou Max' },
  { provedor: 'codex', rotulo: 'Codex', dica: 'Assinatura ChatGPT' },
  { provedor: 'opencode', rotulo: 'OpenCode', dica: 'Grátis, sem login' },
]

/** A bolinha do passo: cheia na vez, com contorno nos de depois, com ✓ nos resolvidos. */
function Bolinha({ numero, atual }: { numero: number; atual: number }): React.JSX.Element {
  const estado = numero < atual ? 'feito' : numero === atual ? 'atual' : 'depois'
  return (
    <span className="nova-conta-bolinha" data-estado={estado} aria-hidden="true">
      {estado === 'feito' ? <Icone nome="check" tamanho={12} traco={2.5} /> : numero}
    </span>
  )
}

interface PassosProps {
  provedor: Provedor
  nome: string
  plano: PlanoConta | null
  atual: number
  aoEscolher(provedor: Provedor): void
  aoDigitar(nome: string): void
  aoPlano(plano: PlanoConta | null): void
}

/** Os tres passos: 1 qual IA, 2 nome, 3 pasta da conta (so mostra onde a pasta vai nascer). */
function Passos({ provedor, nome, plano, atual, aoEscolher, aoDigitar, aoPlano }: PassosProps): React.JSX.Element {
  const selo = seloDaConta(nome)
  return (
    <div className="nova-conta-passos">
      <div className="nova-conta-passo">
        <Bolinha numero={1} atual={atual} />
        <div className="nova-conta-corpo">
          <span className="nova-conta-rotulo" id="nova-conta-ia">
            Qual IA
          </span>
          <div className="nova-conta-escolhas" role="radiogroup" aria-labelledby="nova-conta-ia">
            {OPCOES.map((o) => (
              <button
                key={o.provedor}
                type="button"
                role="radio"
                aria-checked={provedor === o.provedor}
                className="nova-conta-cartao"
                onClick={() => aoEscolher(o.provedor)}
              >
                <strong>{o.rotulo}</strong>
                <small>{o.dica}</small>
              </button>
            ))}
          </div>
          {provedor === 'codex' && (
            <p className="nova-conta-ajuda">O e-mail e o plano de contas Codex ainda não aparecem na Mãozinha.</p>
          )}
          {provedor === 'opencode' && (
            <p className="nova-conta-ajuda">
              O OpenCode roda sem conta, com um modelo grátis. Cada conta tem a sua pasta de configuração e de histórico.
            </p>
          )}
        </div>
      </div>

      <div className="nova-conta-passo">
        <Bolinha numero={2} atual={atual} />
        <div className="nova-conta-corpo">
          <label className="nova-conta-rotulo" htmlFor="nova-conta-nome">
            Nome
          </label>
          <input
            id="nova-conta-nome"
            className="nova-conta-entrada"
            value={nome}
            maxLength={40}
            autoFocus
            autoComplete="off"
            placeholder="Ex.: Trabalho"
            onChange={(e) => aoDigitar(e.target.value)}
          />
          <p className="nova-conta-ajuda">
            {selo ? `A letra ${selo} vira o selo dos quadros desta conta.` : 'A primeira letra vira o selo dos quadros desta conta.'}
          </p>
          <span className="nova-conta-rotulo">Plano</span>
          <EscolhaPlano valor={plano} rotuloNulo="Não sei" aoEscolher={aoPlano} />
          <p className="nova-conta-ajuda">
            {provedor === 'claude'
              ? 'No Claude o Mãozinha descobre sozinho depois do login.'
              : 'Conta grátis ganha o selo GRÁTIS nos quadros, para você lembrar do limite curto.'}
          </p>
        </div>
      </div>

      <div className="nova-conta-passo">
        <Bolinha numero={3} atual={atual} />
        <div className="nova-conta-corpo">
          <span className="nova-conta-rotulo">Pasta da conta</span>
          <code className="nova-conta-pasta">{pastaDaConta(provedor, nome)}</code>
          <p className="nova-conta-ajuda">
            {provedor === 'opencode'
              ? 'A Mãozinha só cria a pasta vazia; o resto o OpenCode cria ao abrir. Não tem login.'
              : 'A Mãozinha só cria a pasta vazia. O login você faz no primeiro quadro.'}
          </p>
        </div>
      </div>
    </div>
  )
}

export function NovaConta({ aoCriar, aoCancelar }: Props): React.JSX.Element {
  const [provedor, setProvedor] = useState<Provedor>('claude')
  const [escolheu, setEscolheu] = useState(false)
  const [nome, setNome] = useState('')
  const [plano, setPlano] = useState<PlanoConta | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [criando, setCriando] = useState(false)
  const vazio = nome.trim() === ''
  // o passo da vez: 1 ate escolher a IA, 2 ate ter nome, 3 (a pasta, que sai sozinha) com o nome pronto
  const atual = !vazio ? 3 : escolheu ? 2 : 1

  async function criar(e: FormEvent): Promise<void> {
    e.preventDefault()
    if (vazio || criando) return
    setCriando(true)
    setErro(null)
    try {
      await aoCriar(provedor, nome.trim(), plano ?? undefined)
    } catch (falha) {
      setErro(mensagemDe(falha))
      setCriando(false)
    }
  }

  function teclou(e: KeyboardEvent<HTMLElement>): void {
    if (e.key !== 'Escape') return
    e.stopPropagation() // Esc cancela so a janela da conta nova, nao fecha o painel
    aoCancelar()
  }

  return (
    <div className="janela-fundo nova-conta-fundo" onMouseDown={(e) => e.target === e.currentTarget && aoCancelar()}>
      <form
        className="janela nova-conta-janela"
        role="dialog"
        aria-modal="true"
        aria-labelledby="nova-conta-titulo"
        onSubmit={(e) => void criar(e)}
        onKeyDown={teclou}
      >
        <div className="janela-topo">
          <h2 id="nova-conta-titulo" className="janela-titulo">
            Nova conta
          </h2>
          <button type="button" className="janela-fechar" aria-label="Fechar" onClick={aoCancelar}>
            <Icone nome="x" tamanho={16} />
          </button>
        </div>

        <Passos
          provedor={provedor}
          nome={nome}
          plano={plano}
          atual={atual}
          aoEscolher={(p) => {
            setProvedor(p)
            setEscolheu(true)
          }}
          aoDigitar={setNome}
          aoPlano={setPlano}
        />

        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}

        <div className="janela-rodape">
          <span className="janela-rodape-dica">Enter cria · Esc cancela</span>
          <div className="janela-rodape-acoes">
            <button type="button" className="janela-botao" onClick={aoCancelar}>
              Cancelar
            </button>
            <button className="botao-principal" type="submit" disabled={criando || vazio}>
              {criando ? 'Criando…' : 'Criar conta'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
