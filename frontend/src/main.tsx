import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './styles/variables.css'
import './index.css'
import './services/interceptors'
import App from './App'
import { registerServiceWorker } from './utils/registerServiceWorker'
import { initInstallPrompt } from './utils/installPrompt'
registerServiceWorker()
initInstallPrompt()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)