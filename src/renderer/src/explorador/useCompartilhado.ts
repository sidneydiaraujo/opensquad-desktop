// Estado do repositorio compartilhado de cada conta (D68), vindo do main. Depois de mexer nos arquivos
// da copia (o vigia da lateral avisa) ou de voltar para a janela, a tela pede uma leitura sem rede.
import { useEffect, useRef, useState } from 'react'
import type { EstadoCompartilhado } from '../../../shared/model'

const ESPERA_LER_MS = 800

export function useCompartilhado(): Map<string, EstadoCompartilhado> {
  const [estados, setEstados] = useState<Map<string, EstadoCompartilhado>>(new Map())
  const atual = useRef(estados)
  atual.current = estados

  useEffect(() => {
    let ativo = true
    const guardar = (e: EstadoCompartilhado): void => setEstados((m) => new Map(m).set(e.perfilId, e))
    window.lousa.compartilhado
      .listar()
      .then((lista) => ativo && setEstados(new Map(lista.map((e) => [e.perfilId, e]))))
      .catch(() => undefined)
    const parar = window.lousa.compartilhado.aoMudar(guardar)
    return () => {
      ativo = false
      parar()
    }
  }, [])

  useEffect(() => {
    const relogios = new Map<string, number>()
    const ler = (perfilId: string): void => {
      window.clearTimeout(relogios.get(perfilId))
      relogios.set(perfilId, window.setTimeout(() => void window.lousa.compartilhado.ler(perfilId).catch(() => undefined), ESPERA_LER_MS))
    }
    const pararArquivos = window.lousa.arquivos.aoMudar((repoId) => {
      for (const e of atual.current.values()) if (e.repoId === repoId) ler(e.perfilId)
    })
    const aoFocar = (): void => {
      for (const e of atual.current.values()) ler(e.perfilId)
    }
    window.addEventListener('focus', aoFocar)
    return () => {
      pararArquivos()
      window.removeEventListener('focus', aoFocar)
      for (const id of relogios.values()) window.clearTimeout(id)
    }
  }, [])

  return estados
}
