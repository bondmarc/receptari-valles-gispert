import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { vigilaActualitzacions } from './actualitzacio'
import App from './App.tsx'
import { creaReceptesLocals } from './dades/receptesLocals'
import { creaRepositoriNuvol } from './dades/repositoriNuvol'
import { vigilaSincronitzacio } from './sincronitzacio'

// Únic lloc on es tria on es guarden les dades.
const repositori = creaRepositoriNuvol()
const llegeixLocals = creaReceptesLocals()
vigilaSincronitzacio(repositori)

// Demana al navegador que no esborri les receptes si el dispositiu va just d'espai.
void navigator.storage?.persist?.().catch(() => undefined)

if (import.meta.env.PROD && 'serviceWorker' in navigator)
  vigilaActualitzacions(navigator.serviceWorker)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App repositori={repositori} llegeixLocals={llegeixLocals} />
  </StrictMode>,
)
