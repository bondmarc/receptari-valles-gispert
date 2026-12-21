import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import type { Repositori } from './dades/repositori'
import { creaRepositoriIndexedDB } from './dades/repositoriIndexedDB'
import { adreces, navega } from './navegacio'

let repositori: Repositori

beforeEach(() => {
  act(() => navega(adreces.llista, { descartaCanvis: true }))
  repositori = creaRepositoriIndexedDB(crypto.randomUUID())
})

const escriu = (etiqueta: string, text: string) =>
  fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: text } })
const clica = (nom: string) => fireEvent.click(screen.getByRole('button', { name: nom }))

async function obreNova() {
  render(<App repositori={repositori} />)
  act(() => navega(adreces.nova))
  await screen.findByRole('heading', { name: 'Nova recepta' })
}

const desaExemple = () =>
  repositori.creaRecepta({
    titol: 'Escudella',
    categoriaId: 'sopa',
    persones: 6,
    dificultat: 3,
    ingredients: [{ id: 'i', nom: 'Cigrons', quantitat: 200, unitatId: 'g' }],
    passos: [
      { id: 'p1', text: 'Bullir' },
      { id: 'p2', text: 'Servir' },
    ],
  })

describe('App', () => {
  it('mostra el títol i avisa quan no hi ha receptes', async () => {
    render(<App repositori={repositori} />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Receptari Vallès Gispert' }),
    ).toBeInTheDocument()
    expect(await screen.findByText(/Encara no hi ha cap recepta/)).toBeInTheDocument()
  })

  it('crea una recepta amb un ingredient sense quantitat i els passos reordenats', async () => {
    await obreNova()
    escriu('Títol', 'Pa amb tomàquet')
    escriu('Categoria', 'altres')
    escriu('Persones', '2')
    fireEvent.click(screen.getByRole('radio', { name: '1' }))
    escriu('Ingredient 1', 'Pa')
    escriu("Quantitat de l'ingredient 1", '0,5')
    escriu("Unitat de l'ingredient 1", 'kg')
    clica('+ Afegeix un ingredient')
    escriu('Ingredient 2', 'Sal')
    fireEvent.click(screen.getByLabelText('Sense quantitat, ingredient 2'))
    expect(screen.getByLabelText("Quantitat de l'ingredient 2")).toBeDisabled()
    escriu('Pas 1', 'Sucar')
    clica('+ Afegeix un pas')
    escriu('Pas 2', 'Torrar')
    clica('Puja el pas 2')
    clica('Desa la recepta')

    expect(await screen.findByRole('heading', { name: 'Pa amb tomàquet' })).toBeInTheDocument()
    expect(screen.getByText('0,5 kg')).toBeInTheDocument()
    const [recepta] = await repositori.llistaReceptes()
    expect(recepta).toMatchObject({ categoriaId: 'altres', persones: 2, dificultat: 1 })
    expect(recepta.ingredients[1]).toMatchObject({ nom: 'Sal', quantitat: null, unitatId: null })
    expect(recepta.passos.map((p) => p.text)).toEqual(['Torrar', 'Sucar'])
  })

  it('no desa una recepta incompleta i marca els camps que falten', async () => {
    await obreNova()
    clica('Desa la recepta')
    expect(screen.getByRole('alert')).toHaveTextContent("No s'ha desat")
    expect(screen.getByLabelText('Títol')).toHaveAccessibleDescription(/Escriu el títol/)
    expect(screen.getByLabelText('Títol')).toHaveFocus()
    escriu('Títol', 'Sopa')
    expect(screen.queryByText(/Escriu el títol/)).not.toBeInTheDocument()
    expect(screen.getByText('Tria una categoria.')).toBeInTheDocument()
    expect(await repositori.llistaReceptes()).toEqual([])
  })

  it('conserva el formulari i avisa si el dispositiu no pot desar', async () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => undefined)
    const { id } = await desaExemple()
    repositori.actualitzaRecepta = () => Promise.reject(new Error('disc ple'))
    render(<App repositori={repositori} />)
    act(() => navega(adreces.edita(id)))
    await screen.findByLabelText('Títol')
    escriu('Títol', 'Escudella de Nadal')
    clica('Desa la recepta')
    expect(await screen.findByRole('alert')).toHaveTextContent("No s'ha pogut desar")
    expect(screen.getByLabelText('Títol')).toHaveValue('Escudella de Nadal')
  })

  it('edita una recepta: canvia, treu i reordena passos', async () => {
    const { id } = await desaExemple()
    render(<App repositori={repositori} />)
    fireEvent.click(await screen.findByRole('link', { name: /Escudella/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Edita' }))
    await screen.findByRole('heading', { name: 'Edita la recepta' })
    escriu('Pas 1', 'Bullir tres hores')
    clica('Baixa el pas 1')
    clica('Treu el pas 1')
    clica('Desa la recepta')
    await screen.findByRole('button', { name: 'Edita' })
    const desada = await repositori.obteRecepta(id)
    expect(desada?.passos).toEqual([{ id: 'p1', text: 'Bullir tres hores' }])
  })

  it('només esborra la recepta si es confirma', async () => {
    const { id } = await desaExemple()
    render(<App repositori={repositori} />)
    act(() => navega(adreces.fitxa(id)))
    fireEvent.click(await screen.findByRole('button', { name: 'Esborra' }))
    clica('No, conserva-la')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await repositori.obteRecepta(id)).toBeDefined()

    clica('Esborra')
    expect(within(screen.getByRole('dialog')).getByText(/«Escudella»/)).toBeInTheDocument()
    clica('Sí, esborra-la')
    expect(await screen.findByText(/Encara no hi ha cap recepta/)).toBeInTheDocument()
    expect(await repositori.obteRecepta(id)).toBeUndefined()
  })

  it('demana confirmació abans de sortir amb canvis sense desar, també amb «enrere»', async () => {
    await obreNova()
    escriu('Títol', 'A mitges')
    clica('Cancel·la')
    clica('No, continua editant')
    expect(screen.getByLabelText('Títol')).toHaveValue('A mitges')

    window.location.hash = adreces.llista
    await waitFor(() => expect(screen.getByRole('dialog')).toBeInTheDocument())
    expect(window.location.hash).toBe(adreces.nova)
    clica("Sí, descarta'ls")
    expect(await screen.findByText(/Encara no hi ha cap recepta/)).toBeInTheDocument()
  })
})
