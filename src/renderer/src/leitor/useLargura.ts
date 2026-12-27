// Largura do leitor, ajustavel arrastando a borda direita e lembrada entre aberturas.
import { useCallback, useState } from 'react'
import { gravarPreferencia, lerPreferencia } from '../preferencias/loja'

const GUARDA = 'lousa.leitor.largura'
const PADRAO = 560
const MINIMO = 320

function lerLargura(): number {
  try {
    const n = Number(lerPreferencia(GUARDA))
    return Number.isFinite(n) && n >= MINIMO ? n : PADRAO
  } catch {
    return PADRAO
  }
}

export function useLargura() {
  const [largura, setLargura] = useState(lerLargura)

  const aoApertarAlca = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()
      const inicioX = e.clientX
      const inicio = largura
      let atual = inicio
      const mover = (ev: MouseEvent): void => {
        atual = Math.max(MINIMO, Math.min(window.innerWidth * 0.6, inicio + ev.clientX - inicioX))
        setLargura(atual)
      }
      // a pagina HTML do leitor engoliria o movimento do mouse (D116)
      document.documentElement.dataset.leitorArrastando = 'sim'
      const soltar = (): void => {
        delete document.documentElement.dataset.leitorArrastando
        window.removeEventListener('mousemove', mover)
        window.removeEventListener('mouseup', soltar)
        try {
          gravarPreferencia(GUARDA, String(Math.round(atual)))
        } catch {
          // sem como guardar a largura volta ao padrao na proxima vez
        }
      }
      window.addEventListener('mousemove', mover)
      window.addEventListener('mouseup', soltar)
    },
    [largura],
  )

  return { largura, aoApertarAlca }
}
