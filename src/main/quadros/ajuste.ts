// O que cada agente aceita trocar pelo cabecalho (T19.1, T48.7). O Claude troca modelo (alias), esforco e celular;
// o Codex troca o modelo que a conta lista e o esforco dele (com 'ultra'). Os dois ligam o kanban (A24). Puro.
import {
  ESFORCOS,
  ESFORCOS_CODEX,
  FORMATO_MODELO_CODEX,
  MODELOS,
  type AjusteAgente,
  type Provedor,
  type Quadro,
} from '../../shared/model'

const SO_CLAUDE = ['modelo', 'esforco', 'celular'] as const
const SO_CODEX = ['modeloCodex', 'esforcoCodex'] as const

/** Lanca se a mudanca nao serve a esse agente ou traz um valor fora da lista. */
function conferir(provedor: Provedor, mudanca: AjusteAgente): void {
  const deOutro = provedor === 'claude' ? SO_CODEX : SO_CLAUDE
  if (deOutro.some((campo) => mudanca[campo] !== undefined)) {
    throw new Error(provedor === 'claude' ? 'Essa troca é do Codex' : 'Essa troca é do Claude')
  }
  const modeloRuim =
    (mudanca.modelo !== undefined && !MODELOS.includes(mudanca.modelo)) ||
    (mudanca.modeloCodex !== undefined && !FORMATO_MODELO_CODEX.test(mudanca.modeloCodex))
  if (modeloRuim) throw new Error('Modelo desconhecido')
  const esforcoRuim =
    (mudanca.esforco !== undefined && !ESFORCOS.includes(mudanca.esforco)) ||
    (mudanca.esforcoCodex !== undefined && !ESFORCOS_CODEX.includes(mudanca.esforcoCodex))
  if (esforcoRuim) throw new Error('Esforço desconhecido')
}

const CAMPOS = ['modelo', 'esforco', 'modeloCodex', 'esforcoCodex', 'kanban', 'celular'] as const

/** Confere a mudanca para a conta do quadro e grava no quadro; lanca se ela nao serve a esse agente. */
export function aplicarAjuste(quadro: Quadro, provedor: Provedor, mudanca: AjusteAgente): void {
  conferir(provedor, mudanca)
  for (const campo of CAMPOS) {
    if (mudanca[campo] !== undefined) Object.assign(quadro, { [campo]: mudanca[campo] })
  }
}
