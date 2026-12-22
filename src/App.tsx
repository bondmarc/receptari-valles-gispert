import { useEffect, useState } from 'react'
import { Confirmacio } from './components/Confirmacio'
import { EstatCarrega } from './components/EstatCarrega'
import type { LlegeixLocals } from './dades/receptesLocals'
import type { Repositori } from './dades/repositori'
import { FILTRE_BUIT, type Filtre } from './domini/cerca'
import { cancelaNavegacio, llegeixRuta, navega, useNavegacio, type Ruta } from './navegacio'
import { Configuracio } from './pantalles/Configuracio'
import { Copia } from './pantalles/Copia'
import { Dispositiu } from './pantalles/Dispositiu'
import { Edicio } from './pantalles/Edicio'
import { Entrada } from './pantalles/Entrada'
import { Fitxa } from './pantalles/Fitxa'
import { Llista } from './pantalles/Llista'
import { Opcions } from './pantalles/Opcions'
import { Usuaris } from './pantalles/Usuaris'
import { useSituacio } from './useCarrega'

interface Props {
  repositori: Repositori
  llegeixLocals: LlegeixLocals
}

function App({ repositori, llegeixLocals }: Props) {
  const { hash, pendent } = useNavegacio()
  const { jo } = useSituacio(repositori)
  // És aquí perquè la cerca es conservi en obrir una recepta i tornar a la llista.
  const [filtre, setFiltre] = useState(FILTRE_BUIT)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [hash])

  return (
    <>
      <header className="barra">
        <h1>Receptari Vallès Gispert</h1>
      </header>
      <main key={hash}>
        {jo === undefined ? (
          <EstatCarrega estat="carregant" />
        ) : jo === null ? (
          <Entrada repositori={repositori} llegeixLocals={llegeixLocals} />
        ) : (
          <Pantalla
            ruta={llegeixRuta(hash)}
            esAdministrador={jo.rol === 'administrador'}
            repositori={repositori}
            llegeixLocals={llegeixLocals}
            filtre={filtre}
            onFiltre={setFiltre}
          />
        )}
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

interface PropsPantalla extends Props {
  ruta: Ruta
  esAdministrador: boolean
  filtre: Filtre
  onFiltre: (filtre: Filtre) => void
}

function Pantalla(props: PropsPantalla) {
  const { ruta, esAdministrador, repositori, llegeixLocals, filtre, onFiltre } = props
  const nomesAdministrador = (pantalla: React.ReactNode) =>
    esAdministrador ? pantalla : <p className="avis">Això només ho pot fer l'administrador.</p>

  switch (ruta.pantalla) {
    case 'llista':
      return <Llista repositori={repositori} filtre={filtre} onFiltre={onFiltre} />
    case 'fitxa':
      return <Fitxa repositori={repositori} id={ruta.id} />
    case 'nova':
      return <Edicio repositori={repositori} />
    case 'edita':
      return <Edicio repositori={repositori} id={ruta.id} />
    case 'opcions':
      return <Opcions repositori={repositori} llegeixLocals={llegeixLocals} />
    case 'dispositiu':
      return <Dispositiu repositori={repositori} llegeixLocals={llegeixLocals} />
    case 'configuracio':
      return nomesAdministrador(<Configuracio repositori={repositori} />)
    case 'usuaris':
      return nomesAdministrador(<Usuaris repositori={repositori} />)
    case 'copia':
      return nomesAdministrador(<Copia repositori={repositori} />)
  }
}

export default App
