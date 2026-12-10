// O que a aba "Chat de IA" do Novo quadro guarda enquanto a janela esta aberta (CG-D2b): a IA marcada e o apelido do
// login. Vive em NovoQuadro (e nao na aba) para trocar de aba e voltar nao perder a escolha.
import { useState } from 'react'
import type { QuadroSite, SiteId } from '../../../../shared/model'
import { apelidoEscolhido, apelidoPadrao, apelidoValido, APELIDO_PADRAO, normalizarApelido } from './apelido'

export function useEscolhaSite(sites: readonly QuadroSite[]) {
  const [qual, setQual] = useState<SiteId | null>(null)
  const [chip, setChip] = useState(APELIDO_PADRAO)
  const [campo, setCampo] = useState('')
  // 1 = escolher a IA; 2 = o login
  const [passo, setPasso] = useState(1)
  const apelido = apelidoEscolhido(chip, campo)
  return {
    qual,
    chip,
    campo,
    passo,
    apelido,
    /** Tem IA e um apelido que o main aceita. */
    pronto: qual !== null && apelidoValido(apelido),
    /** A IA escolhida traz o ultimo apelido usado nela (ou "pessoal") e passa a vez para o login. */
    escolher: (id: SiteId): void => {
      setQual(id)
      setChip(apelidoPadrao(sites, id))
      setCampo('')
      setPasso(2)
    },
    marcarChip: (c: string): void => {
      setChip(c)
      setCampo('')
    },
    digitar: (texto: string): void => setCampo(normalizarApelido(texto)),
  }
}

export type EscolhaSite = ReturnType<typeof useEscolhaSite>
