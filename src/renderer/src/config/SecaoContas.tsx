// Secao Contas da janela de Configuracoes (F9b, foto ajustes-contas.png): um cartao por conta, "+ Nova conta"
// (T1.8) e a pasta dos registros (T8.6). As contas vem de topo/useContas.ts; nenhum canal novo.
import { useState } from 'react'
import { Icone } from '../componentes/Icone'
import { mensagemDe } from '../componentes/erro'
import { NovaConta } from '../componentes/NovaConta'
import type { Contas } from '../topo/useContas'
import { CartaoContaConfig } from './CartaoContaConfig'
import { Linha } from './Controles'

/** Pasta dos registros (T8.6): se algo falhar, o arquivo do dia diz o motivo. */
function Registros(): React.JSX.Element {
  const [erro, setErro] = useState<string | null>(null)
  return (
    <Linha titulo="Registros" dica="Se algo falhar, o arquivo do dia diz o motivo.">
      <div className="config-acoes">
        <button
          type="button"
          className="config-botao"
          onClick={() => window.lousa.app.abrirRegistros().catch((e: unknown) => setErro(mensagemDe(e)))}
        >
          Abrir pasta de registros
        </button>
      </div>
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </Linha>
  )
}

export function SecaoContas({ contas }: { contas: Contas }): React.JSX.Element {
  const [criando, setCriando] = useState(false)
  const perfis = contas.perfis ?? []
  return (
    <>
      {contas.erro && (
        <p className="erro" role="alert">
          {contas.erro}
        </p>
      )}
      {!contas.erro && contas.perfis === null && <p className="config-dica">Lendo contas…</p>}
      {contas.perfis?.length === 0 && <p className="config-dica">Nenhuma conta neste PC ainda.</p>}
      <div className="config-contas">
        {perfis.map((p) => (
          <CartaoContaConfig key={p.id} perfil={p} contas={contas} todos={perfis} />
        ))}
      </div>
      {criando ? (
        <NovaConta
          aoCriar={async (provedor, nome, plano) => {
            await contas.criar(provedor, nome, plano)
            setCriando(false)
          }}
          aoCancelar={() => setCriando(false)}
        />
      ) : (
        <button type="button" className="config-botao config-nova-conta" onClick={() => setCriando(true)}>
          <Icone nome="mais" tamanho={14} />
          Nova conta
        </button>
      )}
      <Registros />
    </>
  )
}
