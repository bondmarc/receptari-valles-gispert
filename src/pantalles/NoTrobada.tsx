import { adreces } from '../navegacio'

export function NoTrobada() {
  return (
    <div className="avis">
      <p>Aquesta recepta no és en aquest dispositiu.</p>
      <a href={adreces.llista}>Veure totes les receptes</a>
    </div>
  )
}
