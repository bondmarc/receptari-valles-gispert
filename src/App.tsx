import { useEffect } from 'react'
import { Confirmacio } from './components/Confirmacio'
import type { Repositori } from './dades/repositori'
import { cancelaNavegacio, llegeixRuta, navega, useNavegacio } from './navegacio'
import { Configuracio } from './pantalles/Configuracio'
import { Edicio } from './pantalles/Edicio'
import { Fitxa } from './pantalles/Fitxa'
import { Llista } from './pantalles/Llista'

function App({ repositori }: { repositori: Repositori }) {
  const { hash, pendent } = useNavegacio()
  const ruta = llegeixRuta(hash)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [hash])

  return (
    <>
      <header className="barra">
        <h1>Receptari Vallès Gispert</h1>
      </header>
      <main key={hash}>
        {ruta.pantalla === 'llista' && <Llista repositori={repositori} />}
        {ruta.pantalla === 'fitxa' && <Fitxa repositori={repositori} id={ruta.id} />}
        {ruta.pantalla === 'configuracio' && <Configuracio repositori={repositori} />}
        {ruta.pantalla === 'nova' && <Edicio repositori={repositori} />}
        {ruta.pantalla === 'edita' && <Edicio repositori={repositori} id={ruta.id} />}
      </main>
      {pendent !== null && (
        <Confirmacio
          titol="Vols sortir sense desar?"
          text="Hi ha canvis que encara no s'han desat. Si surts, es perdran."
          accio="Sí, descarta'ls"
          cancela="No, continua editant"
          onAccepta={() => navega(pendent, { substitueix: true, descartaCanvis: true })}
          onCancela={cancelaNavegacio}
        />
      )}
    </>
  )
}

export default App
