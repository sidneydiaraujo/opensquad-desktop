import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { impedirAbrirArquivoSolto } from './componentes/soltar'
import { carregarPreferencias } from './preferencias/loja'
import { registrarErrosDaTela } from './registrarErros'
import { aplicarTemaSalvo } from './temas/aplicar'
import './styles.css'

registrarErrosDaTela()
impedirAbrirArquivoSolto()

const raiz = document.getElementById('root')
if (!raiz) throw new Error('Elemento #root nao encontrado em index.html')

// Fatia 46: as escolhas da tela vem do main UMA vez, antes do primeiro desenho; dai em diante a leitura e sincrona.
// O tema vale antes do primeiro render: nada de piscar na cor errada.
void carregarPreferencias().then(() => {
  aplicarTemaSalvo()
  createRoot(raiz).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
