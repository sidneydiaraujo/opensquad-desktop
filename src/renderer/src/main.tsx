import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { impedirAbrirArquivoSolto } from './componentes/soltar'
import { registrarErrosDaTela } from './registrarErros'
import { aplicarTemaSalvo } from './temas/aplicar'
import './styles.css'

// O tema vale antes do primeiro render: nada de piscar na cor errada.
aplicarTemaSalvo()
registrarErrosDaTela()
impedirAbrirArquivoSolto()

const raiz = document.getElementById('root')
if (!raiz) throw new Error('Elemento #root nao encontrado em index.html')

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
