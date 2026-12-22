import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import type { Origen } from '../dades/receptesLocals'
import type { DadesRecepta } from '../dades/tipus'
import { CATEGORIES_INICIALS, UNITATS_INICIALS } from '../dades/valorsInicials'
import { adreces, navega } from '../navegacio'
import { CLAU, creaNuvol, type Dispositiu } from '../test/nuvol'

const PA: DadesRecepta = {
  titol: 'Pa',
  categoriaId: 'altres',
  persones: 2,
  dificultat: 1,
  ingredients: [],
  passos: [],
}

let nuvol: ReturnType<typeof creaNuvol>
let admin: Dispositiu
let locals: Origen
const llegeixLocals = async () => locals

beforeEach(async () => {
  act(() => navega(adreces.llista, { descartaCanvis: true }))
  nuvol = creaNuvol()
  admin = await nuvol.administrador()
  locals = {
    receptes: [],
    categories: CATEGORIES_INICIALS,
    unitats: UNITATS_INICIALS,
    obteFoto: async () => undefined,
  }
})

const mostra = (repositori: Dispositiu) =>
  render(<App repositori={repositori} llegeixLocals={llegeixLocals} />)
const escriu = (etiqueta: string, text: string) =>
  fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: text } })
const clica = (nom: string) => fireEvent.click(screen.getByRole('button', { name: nom }))
const vesA = (adreca: string) => act(() => navega(adreca))

describe('Entrada', () => {
  it('sense codi no es veu cap recepta; amb el codi, sí', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    await admin.creaRecepta(PA)
    locals.receptes = [{ ...PA, id: 'l', creadaEl: '', modificadaEl: '' }]
    mostra(nuvol.dispositiu())
    await screen.findByRole('heading', { name: 'Entra al receptari' })
    expect(screen.queryByText('Pa')).not.toBeInTheDocument()
    expect(await screen.findByText(/no s'ha perdut/)).toBeInTheDocument()

    escriu("El teu codi d'accés", 'inventat')
    clica('Entra')
    expect(await screen.findByRole('alert')).toHaveTextContent('no és vàlid')
    escriu("El teu codi d'accés", CLAU)
    clica('Entra')
    expect(await screen.findByText('Pa')).toBeInTheDocument()
  })

  it('en sortir, demana confirmació i torna a demanar el codi', async () => {
    mostra(admin)
    vesA(adreces.opcions)
    fireEvent.click(await screen.findByRole('button', { name: "Surt d'aquest dispositiu" }))
    clica('Sí, surt')
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Entra al receptari' })).toBeInTheDocument(),
    )
  })
})

describe("Què veu cada tipus d'usuari", () => {
  it("un autor només veu «Edita» a les seves receptes i mai «Esborra» ni l'administració", async () => {
    const { repositori: pau } = await nuvol.usuari(admin, 'Pau', 'autor')
    const aliena = await admin.creaRecepta(PA)
    const seva = await pau.creaRecepta({ ...PA, titol: 'Coca' })
    mostra(pau)
    vesA(adreces.fitxa(aliena.id))
    expect(await screen.findByText(/Creada per Administrador/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Edita' })).not.toBeInTheDocument()
    vesA(adreces.edita(aliena.id))
    expect(await screen.findByText(/Només pots corregir/)).toBeInTheDocument()

    vesA(adreces.fitxa(seva.id))
    expect(await screen.findByRole('button', { name: 'Edita' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Esborra' })).not.toBeInTheDocument()

    vesA(adreces.opcions)
    await screen.findByText('Pau')
    expect(screen.queryByRole('link', { name: /Usuaris/ })).not.toBeInTheDocument()
    vesA(adreces.usuaris)
    expect(await screen.findByText(/només ho pot fer l'administrador/)).toBeInTheDocument()
  })
})

describe('Usuaris', () => {
  it("crea un usuari, n'ensenya el codi i el codi funciona", async () => {
    const { container } = mostra(admin)
    vesA(adreces.usuaris)
    await screen.findByLabelText("Nom de l'usuari nou")
    escriu("Nom de l'usuari nou", 'Marta')
    fireEvent.click(screen.getByRole('radio', { name: /Autor/ }))
    clica("Crea l'usuari i el codi")
    await screen.findByText(/Codi d'accés de/)
    const nou = nuvol.dispositiu()
    await nou.entra(container.querySelector('code')!.textContent)
    expect(nou.situacio().jo).toMatchObject({ nom: 'Marta', rol: 'autor' })

    escriu("Nom de l'usuari nou", 'MARTA')
    clica("Crea l'usuari i el codi")
    expect(await screen.findByRole('alert')).toHaveTextContent('Ja hi ha un usuari')
  })

  it("treu l'accés només si es confirma", async () => {
    const { repositori: marta } = await nuvol.usuari(admin, 'Marta', 'editor')
    mostra(admin)
    vesA(adreces.usuaris)
    fireEvent.click(await screen.findByRole('button', { name: "Treu l'accés a Marta" }))
    clica("Sí, treu-li l'accés")
    expect(await screen.findByText(/Sense accés/)).toBeInTheDocument()
    await marta.sincronitza()
    expect(marta.situacio().jo).toBeNull()
  })
})

describe('Pujar les receptes del dispositiu', () => {
  it('puja només les marcades i deixa les altres a la llista', async () => {
    const local = (id: string, titol: string) => ({
      ...PA,
      id,
      titol,
      creadaEl: '2026-12-01T10:00:00.000Z',
      modificadaEl: '2026-12-01T10:00:00.000Z',
    })
    locals.receptes = [local('a', 'Bona'), local('b', 'Prova')]
    mostra(admin)
    vesA(adreces.opcions)
    fireEvent.click(await screen.findByRole('link', { name: /2 que no són/ }))
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Bona' }))
    clica('Puja 1 recepta')
    expect(await screen.findByText('Fet: 1 recepta desada.')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole('checkbox', { name: 'Bona' })).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('checkbox', { name: 'Prova' })).toBeInTheDocument()
    expect((await admin.llistaReceptes()).map((r) => r.titol)).toEqual(['Bona'])
  })
})

describe('Còpia de seguretat', () => {
  it("recorda que cal fer-la, la baixa i permet recuperar el que s'ha esborrat", async () => {
    const { id } = await admin.creaRecepta(PA)
    let baixat: Blob | undefined
    vi.spyOn(URL, 'createObjectURL').mockImplementation((fitxer) => {
      baixat = fitxer as Blob
      return 'blob:copia'
    })
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    mostra(admin)
    expect(await screen.findByText(/Encara no has fet cap còpia/)).toBeInTheDocument()
    vesA(adreces.copia)
    fireEvent.click(await screen.findByRole('button', { name: 'Baixa la còpia' }))
    expect(await screen.findByText(/amb 1 recepta\./)).toBeInTheDocument()
    expect(clic).toHaveBeenCalledOnce()
    clic.mockRestore()

    await act(() => admin.esborraRecepta(id))
    fireEvent.change(screen.getByLabelText('Fitxer de la còpia'), {
      target: { files: [new File([baixat!], 'receptari.zip')] },
    })
    const casella = await screen.findByRole('checkbox', { name: /Pa/ })
    expect(casella).toBeChecked()
    clica('Recupera 1 recepta')
    expect(await screen.findByText('Fet: 1 recepta desada.')).toBeInTheDocument()
    expect(await admin.obteRecepta(id)).toMatchObject(PA)

    vesA(adreces.llista)
    await screen.findByText('Pa')
    expect(screen.queryByText(/Encara no has fet cap còpia/)).not.toBeInTheDocument()
  })
})

describe('Avís de conflicte', () => {
  it("si algú ha canviat la recepta mentre s'editava, ho diu i conserva el text", async () => {
    const { repositori: marta } = await nuvol.usuari(admin, 'Marta', 'editor')
    const { id } = await admin.creaRecepta(PA)
    mostra(admin)
    vesA(adreces.edita(id))
    await screen.findByLabelText('Títol')
    escriu('Títol', 'La meva versió')
    await marta.sincronitza()
    await marta.actualitzaRecepta(id, { ...PA, titol: 'De la Marta' })
    clica('Desa la recepta')
    expect(await within(screen.getByRole('main')).findByRole('alert')).toHaveTextContent(
      'algú altre ha canviat',
    )
    expect(screen.getByLabelText('Títol')).toHaveValue('La meva versió')
  })
})
