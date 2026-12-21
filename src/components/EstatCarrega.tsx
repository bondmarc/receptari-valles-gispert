export function EstatCarrega({ estat }: { estat: 'carregant' | 'error' }) {
  if (estat === 'carregant') return <p className="avis">Carregant…</p>
  return (
    <p className="avis error" role="alert">
      No s'han pogut llegir les dades d'aquest dispositiu. Tanca l'app i torna-la a obrir. Si fas
      servir una finestra privada o d'incògnit, prova-ho amb una de normal.
    </p>
  )
}
