// Selo "GRÁTIS" ao lado do nome da conta (D90). Só o grátis ganha etiqueta: pago e não informado
// não mostram nada. A regra de qual plano vale está em shared/plano.ts.
import type { PerfilComConta } from '../../../shared/model'
import { DICA_GRATIS, planoDoPerfil } from '../../../shared/plano'
import '../estilos/selo-plano.css'

export function SeloPlano({ perfil }: { perfil: PerfilComConta }) {
  if (planoDoPerfil(perfil) !== 'gratis') return null
  return (
    <span className="selo-plano" title={DICA_GRATIS} data-testid="selo-plano">
      GRÁTIS
    </span>
  )
}
