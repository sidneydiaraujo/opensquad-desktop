// As escolhas da tela (anel, letra, gaveta, leitor...) moram no preferencias.json do main (Fatia 46); aqui fica a
// copia na memoria da tela. `carregarPreferencias` roda UMA vez antes do primeiro desenho (main.tsx), e dai em diante
// `lerPreferencia` responde na hora, sem esperar o main, como o antigo localStorage. `gravarPreferencia` muda a memoria
// e manda ao main; o estado de salvamento (rodape dos Ajustes) acompanha a resposta dele.
import type { ApiPreferencias } from '../../../shared/ipcPreferencias'
import { ehChavePreferencia, limparPreferencias, type Preferencias } from '../../../shared/preferencias'
import type { Guardar } from '../preferencia'
import { lerDoArmazenamentoAntigo } from './migracao'
import type { EstadoDoSalvamento } from './salvamento'

const PRAZO_CARGA_MS = 4000

let valores: Preferencias = {}
let api: ApiPreferencias | null = null
let pendentes = 0
let estado: EstadoDoSalvamento = { fase: 'salvo', salvoEm: null }
const ouvintes = new Set<() => void>()

function mudarEstado(novo: EstadoDoSalvamento): void {
  estado = novo
  for (const fn of ouvintes) fn()
}

const fimDaGravacao = (): void => {
  pendentes = Math.max(0, pendentes - 1)
  if (pendentes === 0) mudarEstado({ fase: 'salvo', salvoEm: new Date() })
}

const falhouAGravacao = (): void => {
  pendentes = Math.max(0, pendentes - 1)
  mudarEstado({ ...estado, fase: 'erro' })
}

/**
 * Carrega tudo do main para a memoria (e migra o localStorage antigo se for a primeira abertura). Nunca lanca:
 * se o main nao responder em 4 s, a tela abre com o padrao de tudo (e segue tentando gravar).
 */
export async function carregarPreferencias(destino?: ApiPreferencias): Promise<void> {
  api = destino ?? (typeof window === 'undefined' ? undefined : window.lousa?.preferencias) ?? null
  if (!api) return
  try {
    const lido = await Promise.race([
      api.ler(),
      new Promise<never>((_, recusa) => setTimeout(() => recusa(new Error('o main não respondeu')), PRAZO_CARGA_MS)),
    ])
    valores = limparPreferencias(lido.valores)
    if (!lido.existe) {
      const antigas = lerDoArmazenamentoAntigo()
      valores = { ...antigas, ...valores }
      await api.migrar(antigas)
    }
  } catch {
    // sem as escolhas guardadas a tela abre no padrao; o que o usuario mudar daqui em diante ainda e gravado
  }
}

/** O valor guardado, ou null se nunca foi escolhido (ou a chave nao esta na lista fechada). Sincrono. */
export function lerPreferencia(chave: string): string | null {
  return ehChavePreferencia(chave) ? (valores[chave] ?? null) : null
}

/** Vale na hora para quem ler depois; o main grava no disco logo em seguida. Chave fora da lista e ignorada. */
export function gravarPreferencia(chave: string, valor: string): void {
  if (!ehChavePreferencia(chave)) return
  valores = { ...valores, [chave]: valor }
  if (!api) return
  pendentes++
  mudarEstado({ ...estado, fase: 'salvando' })
  api.gravar(chave, valor).then(fimDaGravacao, falhouAGravacao)
}

/** No formato do localStorage, para as funcoes antigas que recebem um `Guardar` (preferencia.ts). */
export const lojaDePreferencias: Guardar = { getItem: lerPreferencia, setItem: gravarPreferencia }

export const estadoDoSalvamento = (): EstadoDoSalvamento => estado

export function aoMudarSalvamento(fn: () => void): () => void {
  ouvintes.add(fn)
  return () => ouvintes.delete(fn)
}

/** Botao Salvar: o main grava o que esta pendente agora e descarrega o armazenamento do navegador. */
export async function salvarAgora(): Promise<void> {
  if (!api) return
  mudarEstado({ ...estado, fase: 'salvando' })
  try {
    await api.salvar()
    mudarEstado({ fase: pendentes === 0 ? 'salvo' : 'salvando', salvoEm: new Date() })
  } catch {
    mudarEstado({ ...estado, fase: 'erro' })
  }
}

/** So para teste: zera tudo e poe estes valores na memoria. */
export function usarPreferenciasDeTeste(inicial: Preferencias = {}, destino: ApiPreferencias | null = null): void {
  valores = limparPreferencias(inicial)
  api = destino
  pendentes = 0
  estado = { fase: 'salvo', salvoEm: null }
  ouvintes.clear()
}
