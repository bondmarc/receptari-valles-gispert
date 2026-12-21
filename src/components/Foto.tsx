import { useEffect, useState } from 'react'

export type ObteFoto = (id: string) => Promise<Blob | undefined>

interface Props {
  id: string
  /** Ha de ser estable. Un mateix `id` correspon sempre a la mateixa imatge. */
  obteFoto: ObteFoto
  /** Text per a qui no veu la imatge. Buit si és decorativa. */
  alt: string
  className: string
}

/** Ensenya una foto desada. Mentre es llegeix, no ocupa espai. */
export function Foto({ id, obteFoto, alt, className }: Props) {
  const [foto, setFoto] = useState<{ id: string; url: string | null }>()

  useEffect(() => {
    let vigent = true
    let url: string | null = null
    obteFoto(id)
      .catch((error: unknown) => {
        console.error(error)
        return undefined
      })
      .then((blob) => {
        if (!vigent) return
        url = blob ? URL.createObjectURL(blob) : null
        setFoto({ id, url })
      })
    return () => {
      vigent = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [id, obteFoto])

  if (foto?.id !== id) return null
  if (!foto.url) return <span className="detall">No s'ha pogut llegir la foto.</span>
  return <img className={className} src={foto.url} alt={alt} />
}
