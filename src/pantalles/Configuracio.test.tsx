import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../App'
import type { Repositori } from '../dades/repositori'
import { creaReceptesLocals } from '../dades/receptesLocals'
import { adreces, navega } from '../navegacio'
import { creaNuvol } from '../test/nuvol'

let repositori: Repositori
let receptaId: string

beforeEach(async () => {
  act(() => navega(adreces.llista, { descartaCanvis: true }))
  repositori = await creaNuvol().administrador()
  const recepta = await repositori.creaRecepta({
    titol: 'Escudella',
    categoriaId: 'sopa',
    persones: 6,
    dificultat: 3,
    ingredients: [{ id: 'i', nom: 'Oli', quantitat: 2, unitatId: 'cullerada' }],
    passos: [],
  })
  receptaId = recepta.id
  render(<App repositori={repositori} llegeixLocals={creaReceptesLocals(crypto.randomUUID())} />)
  fireEvent.click(await screen.findByRole('link', { name: 'Opcions' }))
  fireEvent.click(await screen.findByRole('link', { name: /Configuració/ }))
  await screen.findByRole('heading', { name: 'Configuració' })
})

const escriu = (etiqueta: string, text: string) =>
  fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: text } })
const clica = (nom: string) => fireEvent.click(screen.getByRole('button', { name: nom }))
const files = (llista: string) =>
  within(screen.getByRole('list', { name: llista }))
    .getAllByRole('listitem')
    .map((fila) => fila.textContent)

describe('Pantalla de configuració', () => {
  it('afegeix una unitat amb plural i avisa si es repeteix', async () => {
    escriu('Unitat nova', 'got')
    escriu('Plural (opcional)', 'gots')
    clica('Afegeix la unitat')
    expect(await screen.findByText('got / gots')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText('Unitat nova')).toHaveValue(''))

    escriu('Unitat nova', 'GOT')
    clica('Afegeix la unitat')
    expect(await screen.findByRole('alert')).toHaveTextContent('Ja hi ha la unitat «got».')
    expect(screen.getByLabelText('Unitat nova')).toHaveValue('GOT')
  })

  it('un canvi de nom es veu a les receptes', async () => {
    clica('Canvia el nom de «Sopa»')
    escriu('Nom de la categoria', 'Sopes i cremes')
    clica('Desa')
    await screen.findByText('Sopes i cremes')
    clica('Canvia el nom de «cullerada»')
    escriu('Nom de la unitat', 'cullera')
    fireEvent.change(screen.getAllByLabelText('Plural (opcional)')[0], {
      target: { value: 'culleres' },
    })
    clica('Desa')
    await screen.findByText('cullera / culleres')

    act(() => navega(adreces.fitxa(receptaId)))
    expect(await screen.findByText('Sopes i cremes')).toBeInTheDocument()
    expect(screen.getByText('2 culleres')).toBeInTheDocument()
  })

  it('no deixa esborrar un element en ús i diu quantes receptes el fan servir', async () => {
    clica('Esborra «Sopa»')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('la fa servir 1 recepta')
    expect(await repositori.llistaCategories()).toHaveLength(8)
  })

  it('esborra un element lliure només si es confirma', async () => {
    clica('Esborra «Peix»')
    clica('No, conserva-la')
    expect(await repositori.llistaCategories()).toHaveLength(8)
    clica('Esborra «Peix»')
    clica('Sí, esborra-la')
    await waitFor(() => expect(screen.queryByText('Peix')).not.toBeInTheDocument())
    expect(await repositori.llistaCategories()).toHaveLength(7)
  })

  it("no esborra un element que ha passat a fer-se servir des d'una altra finestra", async () => {
    clica('Esborra «Peix»')
    const recepta = await repositori.obteRecepta(receptaId)
    await repositori.creaRecepta({ ...recepta!, categoriaId: 'peix' })
    clica('Sí, esborra-la')
    expect(await screen.findByRole('alert')).toHaveTextContent('la fa servir 1 recepta')
    expect(screen.getByText('Peix')).toBeInTheDocument()
  })

  it('mou les categories amb les fletxes i el formulari de recepta segueix el nou ordre', async () => {
    expect(screen.getByRole('button', { name: 'Puja «Carn»' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Baixa «Altres»' })).toBeDisabled()
    clica('Puja «Peix»')
    await waitFor(() => expect(files('Categories')[0]).toMatch(/^Peix/))

    act(() => navega(adreces.nova))
    const tria = await screen.findByLabelText('Categoria')
    const opcions = within(tria).getAllByRole('option')
    expect(opcions.slice(1, 3).map((o) => o.textContent)).toEqual(['Peix', 'Carn'])
  })
})
