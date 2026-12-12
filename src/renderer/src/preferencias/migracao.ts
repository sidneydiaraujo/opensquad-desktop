// A unica parte da tela que ainda le o antigo armazenamento do navegador (localStorage): na primeira abertura
// depois da Fatia 46, leva o que ele tinha para o preferencias.json do main (loja.ts chama isto uma vez so).
import { daMigracao, type Preferencias } from '../../../shared/preferencias'

/** As chaves da lista que o armazenamento antigo ainda guarda; sem armazenamento (ou se ele falhar) = nada. */
export function lerDoArmazenamentoAntigo(): Preferencias {
  return daMigracao((chave) => {
    try {
      return typeof localStorage === 'undefined' ? null : localStorage.getItem(chave)
    } catch {
      return null
    }
  })
}
