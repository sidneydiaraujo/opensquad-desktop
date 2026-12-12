// Rodape fixo da janela de Ajustes (Fatia 46, T46.3): o botao Salvar e o estado do salvamento ("Tudo salvo · 09:41",
// "Salvando…"). As mudancas valem na hora (previa ao vivo) e o main as grava sozinho; o Salvar forca a gravacao no
// disco e confirma. Fechar a janela sem clicar nunca descarta nada.
import { salvarAgora } from '../preferencias/loja'
import { textoDoSalvamento } from '../preferencias/salvamento'
import { useSalvamento } from '../preferencias/useSalvamento'
import './config-rodape.css'

export function RodapeSalvar(): React.JSX.Element {
  const estado = useSalvamento()
  return (
    <footer className="config-rodape">
      <span className="config-rodape-estado" role="status" aria-live="polite" data-fase={estado.fase}>
        {textoDoSalvamento(estado)}
      </span>
      <button
        type="button"
        className="config-botao config-botao-pri config-salvar"
        disabled={estado.fase === 'salvando'}
        onClick={() => void salvarAgora()}
      >
        Salvar
      </button>
    </footer>
  )
}
