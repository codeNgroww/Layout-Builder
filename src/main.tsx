import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { BuilderContext } from './state/BuilderContext'
import { createServices } from './state/createServices'
import './styles/base.css'
import './styles/app.css'
import './styles/canvas.css'
import './styles/controls.css'

const services = createServices()

if (import.meta.env.DEV) {
  const { applyStressParameter } = await import('./dev/stressLayout')
  applyStressParameter(services)
}

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>
    <BuilderContext value={services}>
      <App />
    </BuilderContext>
  </StrictMode>,
)
