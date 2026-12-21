import { useRef, useState, type ChangeEvent } from 'react'
import { Foto, type ObteFoto } from './Foto'

interface Props {
  /** De què és la foto: «del plat» o «del pas 2». */
  de: string
  fotoId: string | undefined
  obteFoto: ObteFoto
  /** Redueix la foto i la posa al formulari. Falla si la imatge no es pot obrir. */
  onTria: (fitxer: File) => Promise<void>
  onTreu: () => void
}

/** Foto opcional del formulari: fer-la amb la càmera, triar-la, canviar-la o treure-la. */
export function CampFoto({ de, fotoId, obteFoto, onTria, onTreu }: Props) {
  const camera = useRef<HTMLInputElement>(null)
  const galeria = useRef<HTMLInputElement>(null)
  const [preparant, setPreparant] = useState(false)
  const [error, setError] = useState(false)

  async function tria(e: ChangeEvent<HTMLInputElement>) {
    const camp = e.target
    const fitxer = camp.files?.[0]
    if (!fitxer) return
    setError(false)
    setPreparant(true)
    try {
      await onTria(fitxer)
    } catch (motiu) {
      console.error(motiu)
      setError(true)
    } finally {
      setPreparant(false)
      // Permet tornar a triar el mateix fitxer.
      camp.value = ''
    }
  }

  return (
    <div className="camp-foto">
      {fotoId && <Foto id={fotoId} obteFoto={obteFoto} alt={`Foto ${de}`} className="previa" />}
      <div className="botons-foto">
        {/* L'ordinador no obre la càmera: allà només es veu el segon botó (vegeu index.css). */}
        <button
          type="button"
          className="boto nomes-tactil"
          aria-label={fotoId ? `Fes una altra foto ${de}` : `Fes una foto ${de}`}
          disabled={preparant}
          onClick={() => camera.current?.click()}
        >
          {fotoId ? 'Fes una altra foto' : 'Fes una foto'}
        </button>
        <button
          type="button"
          className="boto"
          aria-label={fotoId ? `Tria una altra foto ${de}` : `Tria una foto ${de}`}
          disabled={preparant}
          onClick={() => galeria.current?.click()}
        >
          {fotoId ? 'Tria una altra foto' : 'Tria una foto'}
        </button>
        {fotoId && (
          <button
            type="button"
            className="boto perill-suau"
            aria-label={`Treu la foto ${de}`}
            disabled={preparant}
            onClick={onTreu}
          >
            Treu la foto
          </button>
        )}
      </div>
      <input
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        aria-label={`Càmera, foto ${de}`}
        onChange={(e) => void tria(e)}
      />
      <input
        ref={galeria}
        type="file"
        accept="image/*"
        hidden
        aria-label={`Fitxer, foto ${de}`}
        onChange={(e) => void tria(e)}
      />
      {preparant && <p role="status">Preparant la foto…</p>}
      {error && (
        <p className="error-camp" role="alert">
          No s'ha pogut obrir aquesta imatge. Prova-ho amb una foto en format JPG o PNG.
        </p>
      )}
    </div>
  )
}
