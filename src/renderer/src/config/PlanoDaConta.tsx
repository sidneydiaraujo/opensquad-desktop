// Plano da conta (D90): o usuario diz se a conta e Gratis ou Paga, e o selo GRATIS aparece nos quadros.
// Na conta Claude o app tambem descobre sozinho pelo login; o que o usuario informa vence.
import { useState } from 'react'
import type { PerfilComConta, PlanoConta } from '../../../shared/model'
import { planoDaConta } from '../../../shared/plano'
import { mensagemDe } from '../componentes/erro'
import { Segmentos, type OpcaoSegmento } from './Controles'

type Escolha = PlanoConta | 'nulo'

const ROTULO: Record<PlanoConta, string> = { gratis: 'Grátis', pago: 'Pago' }

/** Grátis / Pago, mais a opção "sem resposta" (`rotuloNulo`) que vale `null`. */
export function EscolhaPlano(p: {
  valor: PlanoConta | null
  rotuloNulo: string
  aoEscolher(plano: PlanoConta | null): void
}): React.JSX.Element {
  const opcoes: ReadonlyArray<OpcaoSegmento<Escolha>> = [
    { valor: 'nulo', rotulo: p.rotuloNulo },
    { valor: 'gratis', rotulo: ROTULO.gratis },
    { valor: 'pago', rotulo: ROTULO.pago },
  ]
  return (
    <Segmentos<Escolha>
      rotulo="Plano da conta"
      valor={p.valor ?? 'nulo'}
      opcoes={opcoes}
      aoEscolher={(v) => p.aoEscolher(v === 'nulo' ? null : v)}
    />
  )
}

/** No cartão da conta (Ajustes): o mesmo controle; na conta Claude sem resposta, mostra o plano detectado. */
export function PlanoDaContaSecao({
  perfil,
  aoSalvar,
}: {
  perfil: PerfilComConta
  aoSalvar(plano: PlanoConta | null): Promise<void>
}): React.JSX.Element {
  const [erro, setErro] = useState<string | null>(null)
  const detectado = perfil.provedor === 'claude' && !perfil.tipoPlano ? planoDaConta(perfil.conta.plano) : null

  async function escolher(plano: PlanoConta | null): Promise<void> {
    setErro(null)
    try {
      await aoSalvar(plano)
    } catch (e) {
      setErro(mensagemDe(e))
    }
  }

  return (
    <div className="config-plano-conta" data-plano-conta={perfil.id}>
      <span className="config-plano-rotulo">Plano</span>
      <EscolhaPlano valor={perfil.tipoPlano ?? null} rotuloNulo="Não informado" aoEscolher={(p) => void escolher(p)} />
      {detectado && <small className="apagado">Detectado: {ROTULO[detectado]}</small>}
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </div>
  )
}
