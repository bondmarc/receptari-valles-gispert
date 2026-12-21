import { useEffect, useRef } from 'react'

interface Props {
  titol: string
  text: string
  accio: string
  cancela: string
  onAccepta: () => void
  onCancela: () => void
}

export function Confirmacio({ titol, text, accio, cancela, onAccepta, onCancela }: Props) {
  const dialeg = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialeg.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialeg}
      className="confirmacio"
      aria-labelledby="confirmacio-titol"
      onCancel={(e) => {
        e.preventDefault()
        onCancela()
      }}
    >
      <h2 id="confirmacio-titol">{titol}</h2>
      <p>{text}</p>
      <div className="accions">
        <button type="button" className="boto" onClick={onCancela}>
          {cancela}
        </button>
        <button type="button" className="boto perill" onClick={onAccepta}>
          {accio}
        </button>
      </div>
    </dialog>
  )
}
