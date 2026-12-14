import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'primereact/resources/themes/lara-light-blue/theme.css'
import 'primereact/resources/primereact.min.css'
import './index.css'
import './styles/app.css'
import App from './App'

const contenedor = document.getElementById('root')
if (!contenedor) {
  throw new Error('No se encontró el elemento #root')
}

createRoot(contenedor).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
