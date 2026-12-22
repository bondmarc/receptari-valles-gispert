import type { Repositori } from '../dades/repositori'
import { textMoment } from '../domini/dates'
import { useSituacio } from '../useCarrega'

/** Diu com d'actualitzada és la còpia del dispositiu i permet sincronitzar a mà. */
export function EstatSincronia({ repositori }: { repositori: Repositori }) {
  const { sincronitzant, avis, sincronitzatEl, fotosPendents } = useSituacio(repositori)
  return (
    <div className="sincronia">
      <div role="status">
        {avis && !sincronitzant && <p className="error-camp">{avis}</p>}
        <p className="detall">
          {sincronitzant
            ? 'Sincronitzant…'
            : sincronitzatEl && `Receptes actualitzades ${textMoment(sincronitzatEl)}`}
          {fotosPendents > 0 && ` · Falten ${fotosPendents} fotos per baixar`}
        </p>
      </div>
      <button
        type="button"
        className="boto"
        disabled={sincronitzant}
        onClick={() => void repositori.sincronitza()}
      >
        Sincronitza
      </button>
    </div>
  )
}
