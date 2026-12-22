const HORA = new Intl.DateTimeFormat('ca', { hour: '2-digit', minute: '2-digit' })
const DIA = new Intl.DateTimeFormat('ca', { day: 'numeric', month: 'long', year: 'numeric' })

export const textDia = (iso: string) => DIA.format(new Date(iso))

/** «avui a les 10:24» o «el 3 de desembre de 2026, 10:24». */
export function textMoment(iso: string, ara = new Date()): string {
  const data = new Date(iso)
  const hora = HORA.format(data)
  return data.toDateString() === ara.toDateString()
    ? `avui a les ${hora}`
    : `el ${DIA.format(data)}, ${hora}`
}
