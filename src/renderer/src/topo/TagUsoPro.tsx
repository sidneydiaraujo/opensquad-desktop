// A tag do uso das contas PRO (F44), ao lado da ilha dos contadores: por conta, o icone do provedor e duas
// barras finas empilhadas (sessao em cima, semana embaixo), sem legenda. O mouse em cima mostra a dica com a
// conta e as linhas do uso; o clique abre o balao da conta (cartao + uso) e arrastar para a lousa abre um
// quadro nela, como a bolinha de antes. Toda conta logada tem a sua, Claude ou Codex (T48.6); sem dado, barras vazias.
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { NOME_DO_PROVEDOR, type PerfilComConta } from '../../../shared/model'
import { CartaoConta } from '../componentes/CartaoConta'
import { useFecharFora } from '../componentes/useFecharFora'
import { abaDaConta } from '../lousa/abaDaConta'
import { TIPO_ARRASTE_CONTA } from '../lousa/nos'
import type { VistaUso } from './uso'
import { UsoNoBalao, useContasPro } from './UsoConta'
import { avisoDeEmail, type Contas } from './useContas'

const LARGURA_BALAO = 300

/** O asterisco do Claude: doze raios arredondados, os pares mais curtos (o desenho e simples, nao o oficial). */
function IconeClaude(): React.JSX.Element {
  return (
    <svg className="tag-uso-logo" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1="12" y1={i % 2 === 0 ? 2.6 : 4.6} x2="12" y2="8" transform={`rotate(${i * 30} 12 12)`} />
        ))}
      </g>
    </svg>
  )
}

/** O Codex: o prompt ">_" num quadrado arredondado (desenho proprio, nao o logotipo). */
function IconeCodex(): React.JSX.Element {
  return (
    <svg className="tag-uso-logo tag-uso-logo-codex" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2.5" y="3.5" width="19" height="17" rx="5" />
        <path d="M7.5 9.5l3 2.5-3 2.5M12.5 15h4" />
      </g>
    </svg>
  )
}

/** Sem dado ainda (T48.6): a conta logada aparece com as barras vazias ate um agente dela falar. */
const SEM_USO = 'sem uso ainda: abra um agente desta conta'

/** Uma barra fina: a trilha e o preenchimento na cor do nivel (a mesma do painel). */
function Barra({ vista, nome }: { vista: VistaUso | null; nome: string }): React.JSX.Element {
  const barra = vista?.barras.find((b) => b.nome === nome)
  return (
    <span className="tag-uso-barra" data-limite={nome === 'Sessão' ? 'sessao' : 'semana'}>
      {barra && <span className={`uso-cheio uso-${barra.nivel}`} style={{ width: `${barra.usado}%` }} />}
    </span>
  )
}

interface PropsTag {
  perfil: PerfilComConta
  vista: VistaUso | null
  contas: Contas
  aberto: boolean
  aoAlternar(): void
  aoFechar(): void
}

function TagConta({ perfil, vista, contas, aberto, aoAlternar, aoFechar }: PropsTag): React.JSX.Element {
  const botao = useRef<HTMLButtonElement>(null)
  const balao = useRef<HTMLDivElement>(null)
  const [posicao, setPosicao] = useState({ left: 0, top: 0 })
  useFecharFora(aberto, balao, aoFechar)

  useLayoutEffect(() => {
    if (!aberto || !botao.current) return
    const r = botao.current.getBoundingClientRect()
    setPosicao({ left: Math.max(8, Math.min(r.left, window.innerWidth - LARGURA_BALAO - 8)), top: r.bottom + 10 })
  }, [aberto])

  const aba = abaDaConta(perfil)
  const nome = `${aba.nome} · ${NOME_DO_PROVEDOR[perfil.provedor]}`
  const linhas = vista ? [...vista.linhas, vista.visto] : [SEM_USO]
  return (
    <span className="tag-uso-caixa">
      <button
        ref={botao}
        className={`tag-uso${vista?.velho ? ' uso-velho' : ''}${vista ? '' : ' tag-uso-vazia'}`}
        data-conta={perfil.id}
        data-uso={perfil.id}
        aria-label={`Conta ${nome}: ${linhas.join(', ')}`}
        aria-expanded={aberto}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(TIPO_ARRASTE_CONTA, perfil.id)
          e.dataTransfer.effectAllowed = 'copy'
        }}
        // o clique no proprio botao alterna; sem isto o "clicou fora" fecharia e ele reabriria
        onMouseDown={(e) => e.stopPropagation()}
        onClick={aoAlternar}
      >
        {perfil.provedor === 'codex' ? <IconeCodex /> : <IconeClaude />}
        <span className="tag-uso-barras" aria-hidden="true">
          <Barra vista={vista} nome="Sessão" />
          <Barra vista={vista} nome="Semana" />
        </span>
      </button>
      <span className="tag-uso-dica" role="tooltip">
        <b>{nome}</b>
        {vista?.linhas.map((l, i) => (
          <span key={l} className={`tag-uso-linha uso-numero-${vista.barras[i]?.nivel ?? 'normal'}`}>
            {l}
          </span>
        ))}
        <span className="tag-uso-visto">{vista ? vista.visto : SEM_USO}</span>
      </span>
      {aberto &&
        createPortal(
          <div ref={balao} className="balao-conta" data-sobre-lousa style={{ ...posicao, width: LARGURA_BALAO }}>
            {vista ? <UsoNoBalao vista={vista} /> : <div className="uso-balao apagado">{SEM_USO}</div>}
            <CartaoConta
              perfil={perfil}
              aoRenomear={(n) => contas.renomear(perfil, n)}
              aoAtualizar={() => contas.atualizar(perfil)}
              aoEntrou={(conta) => contas.entrou(perfil, conta)}
              aviso={avisoDeEmail(perfil, contas.perfis ?? [])}
              conferirEmail={(email) =>
                avisoDeEmail({ ...perfil, conta: { ...perfil.conta, email } }, contas.perfis ?? [])
              }
            />
          </div>,
          document.body,
        )}
    </span>
  )
}

export function TagUsoPro({ contas }: { contas: Contas }): React.JSX.Element | null {
  const pro = useContasPro(contas.perfis ?? [])
  const [aberta, setAberta] = useState<string | null>(null)
  const fechar = useCallback(() => setAberta(null), [])
  if (pro.length === 0) return null
  return (
    <div className="ilha topo-tag-uso" aria-label="Uso das contas PRO">
      {pro.map(({ perfil, vista }) => (
        <TagConta
          key={perfil.id}
          perfil={perfil}
          vista={vista}
          contas={contas}
          aberto={aberta === perfil.id}
          aoAlternar={() => setAberta((id) => (id === perfil.id ? null : perfil.id))}
          aoFechar={fechar}
        />
      ))}
    </div>
  )
}
