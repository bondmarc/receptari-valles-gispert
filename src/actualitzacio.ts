import { alCanviarPantalla, pantallaActual } from './navegacio'

/*
 * Fa que les versions noves arribin soles. El service worker baixa i activa la versió nova, però la
 * pantalla oberta continua amb l'antiga fins que es recarrega. Aquí es busca una versió nova en
 * obrir l'app i cada vegada que s'hi torna, i es recarrega quan no molesta: només a la llista de
 * receptes, perquè no es perdi res del que s'estigui escrivint.
 */

const UNA_HORA = 60 * 60 * 1000

export function vigilaActualitzacions(
  serveis: ServiceWorkerContainer,
  recarrega: () => void = () => window.location.reload(),
) {
  // El primer cop que s'instal·la l'app també hi ha un canvi de control, però no cal recarregar.
  let instalada = serveis.controller !== null
  let versioNova = false

  function aplica() {
    if (!versioNova || pantallaActual() !== 'llista') return
    versioNova = false
    recarrega()
  }

  serveis.addEventListener('controllerchange', () => {
    versioNova = instalada
    instalada = true
    aplica()
  })
  alCanviarPantalla(aplica)

  async function registra() {
    const registre = await serveis.register('/sw.js', { scope: '/', updateViaCache: 'none' })
    // Sense connexió, la consulta falla: es tornarà a provar més endavant.
    const busca = () => void registre.update().catch(() => undefined)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') busca()
    })
    window.addEventListener('online', busca)
    window.setInterval(busca, UNA_HORA)
  }
  registra().catch((error: unknown) => console.error(error))
}
