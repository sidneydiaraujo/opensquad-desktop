// As duas chamadas que levam a view do site ate a tela (CG-D2b): `mostrar` e `esconder`. Cada uma fica anotada em
// `window.__siteRegistro` (as ultimas 80): e o "registro de prova" de `provas/cenarios/quadro-site.js`, que nao
// tem como ler os limites da view nativa (ela nao entra na foto da janela). Nao muda nada do comportamento.
import type { Retangulo } from './regrasSite'

export interface ChamadaDeSite {
  t: number
  tipo: 'mostrar' | 'esconder'
  id: string
  retangulo?: Retangulo
  zoom?: number
}

declare global {
  interface Window {
    __siteRegistro?: ChamadaDeSite[]
  }
}

const LIMITE = 80

function anotar(chamada: ChamadaDeSite): void {
  const registro = (window.__siteRegistro ??= [])
  registro.push(chamada)
  if (registro.length > LIMITE) registro.splice(0, registro.length - LIMITE)
}

export function mostrarView(id: string, retangulo: Retangulo, zoom: number): Promise<void> {
  anotar({ t: Date.now(), tipo: 'mostrar', id, retangulo, zoom })
  return window.lousa.site.mostrar(id, retangulo, zoom)
}

export function esconderView(id: string): Promise<void> {
  anotar({ t: Date.now(), tipo: 'esconder', id })
  return window.lousa.site.esconder(id)
}
