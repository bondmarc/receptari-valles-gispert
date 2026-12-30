import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import type { Repositori } from './dades/repositori'
import { creaReceptesLocals } from './dades/receptesLocals'
import { redueix } from './domini/imatges'
import { adreces, navega } from './navegacio'
import { creaNuvol, jpeg, textJpeg } from './test/nuvol'

// El navegador simulat no sap obrir imatges: la reducció es comprova a mà en un navegador real.
vi.mock('./domini/imatges', async (original) => ({
  ...(await original<typeof import('./domini/imatges')>()),
  redueix: vi.fn(),
}))

let repositori: Repositori

beforeEach(async () => {
  act(() => navega(adreces.llista, { descartaCanvis: true }))
  repositori = await creaNuvol().administrador()
  vi.mocked(redueix).mockImplementation(async (fitxer, mides) =>
    mides.map(({ costat }) => jpeg(`${(fitxer as File).name}-${costat}`)),
  )
})

const escriu = (etiqueta: string, text: string) =>
  fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: text } })
const clica = (nom: string) => fireEvent.click(screen.getByRole('button', { name: nom }))

const triaFitxer = (etiqueta: string, nom: string) =>
  fireEvent.change(screen.getByLabelText(etiqueta), { target: { files: [new File(['x'], nom)] } })
const textFoto = async (id = '') => textJpeg(await repositori.obteFoto(id))

async function obreNova() {
  render(<App repositori={repositori} llegeixLocals={creaReceptesLocals(crypto.randomUUID())} />)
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
    render(<App repositori={repositori} llegeixLocals={creaReceptesLocals(crypto.randomUUID())} />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Receptari Vallès Gispert' }),
    ).toBeInTheDocument()
    expect(await screen.findByText(/Encara no hi ha cap recepta/)).toBeInTheDocument()
  })

  it('crea una recepta amb un ingredient sense quantitat i els passos reordenats', async () => {
    await obreNova()
    fireEvent.click(screen.getByRole('radio', { name: 'Normal' }))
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

  it('crea una recepta de Thermomix amb els ajustos als passos', async () => {
    await obreNova()
    fireEvent.click(screen.getByRole('radio', { name: 'Normal' }))
    expect(screen.queryByLabelText('Velocitat del pas 1')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: 'Thermomix' }))
    escriu('Títol', 'Sofregit')
    escriu('Categoria', 'altres')
    fireEvent.click(screen.getByRole('radio', { name: '1' }))
    escriu('Pas 1', 'Sofregir la ceba')
    escriu('Velocitat del pas 1', 'cullera')
    escriu('Temperatura del pas 1', '120')
    escriu('Minuts del pas 1', '7')
    escriu('Segons del pas 1', '75')
    fireEvent.click(screen.getByLabelText('Gir invers del pas 1'))
    clica('Desa la recepta')
    expect(screen.getByLabelText('Minuts del pas 1')).toHaveAccessibleDescription(/segons de 0 a/)
    escriu('Segons del pas 1', '30')

    // En canviar de tipus s'avisa, i si es torna enrere no s'ha perdut res.
    fireEvent.click(screen.getByRole('radio', { name: 'Airfryer' }))
    expect(screen.getByText(/es perdran els ajustos/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: 'Thermomix' }))
    clica('Desa la recepta')

    await screen.findByRole('heading', { name: 'Sofregit' })
    for (const text of ['Thermomix', '7 min 30 s', '120 °C', 'Vel. cullera'])
      expect(screen.getByText(text)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Gir invers' })).toBeInTheDocument()
    const [recepta] = await repositori.llistaReceptes()
    expect(recepta.tipologia).toBe('thermomix')
    expect(recepta.passos[0].thermomix).toEqual({
      velocitat: 'cullera',
      segons: 450,
      temperatura: 120,
      girInvers: true,
    })

    fireEvent.click(screen.getByRole('link', { name: /Totes les receptes/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Airfryer' }))
    expect(screen.queryByRole('link', { name: /Sofregit/ })).not.toBeInTheDocument()
    clica('Thermomix')
    expect(screen.getByRole('link', { name: /Sofregit/ })).toBeInTheDocument()
  })

  it("crea una recepta d'Airfryer amb els ajustos als passos", async () => {
    await obreNova()
    fireEvent.click(screen.getByRole('radio', { name: 'Airfryer' }))
    expect(screen.queryByLabelText('Velocitat del pas 1')).not.toBeInTheDocument()
    escriu('Títol', 'Patates')
    escriu('Categoria', 'verdura')
    fireEvent.click(screen.getByRole('radio', { name: '1' }))
    escriu('Pas 1', 'Coure les patates')
    escriu('Temperatura del pas 1', '200')
    escriu('Minuts del pas 1', '20')
    escriu('A mitja cocció del pas 1', 'sacsejar')
    escriu('Programa del pas 1', 'aire')
    fireEvent.click(screen.getByLabelText('Preescalfar del pas 1'))
    fireEvent.click(screen.getByRole('radio', { name: 'Normal' }))
    expect(screen.getByText(/es perdran els ajustos .* Airfryer/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: 'Airfryer' }))
    clica('Desa la recepta')

    await screen.findByRole('heading', { name: 'Patates' })
    for (const text of [
      'Preescalfar',
      'Aire calent',
      '200 °C',
      '20 min',
      'Sacsejar a mitja cocció',
    ])
      expect(screen.getByText(text)).toBeInTheDocument()

    // Es pot tornar a editar: l'app diu al servidor que coneix aquests camps.
    clica('Edita')
    await screen.findByLabelText('Minuts del pas 1')
    escriu('Minuts del pas 1', '25')
    clica('Desa la recepta')
    expect(await screen.findByText('25 min')).toBeInTheDocument()
  })

  it('no desa una recepta incompleta i marca els camps que falten', async () => {
    await obreNova()
    clica('Desa la recepta')
    expect(screen.getByRole('alert')).toHaveTextContent("No s'ha desat")
    expect(screen.getByLabelText('Títol')).toHaveAccessibleDescription(/Escriu el títol/)
    expect(screen.getByRole('radio', { name: 'Normal' })).toHaveFocus()
    expect(screen.getByText('Tria el tipus de recepta.')).toBeInTheDocument()
    escriu('Títol', 'Sopa')
    expect(screen.queryByText(/Escriu el títol/)).not.toBeInTheDocument()
    expect(screen.getByText('Tria una categoria.')).toBeInTheDocument()
    expect(await repositori.llistaReceptes()).toEqual([])
  })

  it('conserva el formulari i avisa si no es pot desar', async () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => undefined)
    const { id } = await desaExemple()
    repositori.actualitzaRecepta = () => Promise.reject(new Error('inesperat'))
    render(<App repositori={repositori} llegeixLocals={creaReceptesLocals(crypto.randomUUID())} />)
    act(() => navega(adreces.edita(id)))
    await screen.findByLabelText('Títol')
    escriu('Títol', 'Escudella de Nadal')
    clica('Desa la recepta')
    expect(await screen.findByRole('alert')).toHaveTextContent('No ha funcionat')
    expect(screen.getByLabelText('Títol')).toHaveValue('Escudella de Nadal')
  })

  it('edita una recepta: canvia, treu i reordena passos', async () => {
    const { id } = await desaExemple()
    render(<App repositori={repositori} llegeixLocals={creaReceptesLocals(crypto.randomUUID())} />)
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
    render(<App repositori={repositori} llegeixLocals={creaReceptesLocals(crypto.randomUUID())} />)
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

  it("desa la foto del plat, i als passos no se n'hi pot posar cap", async () => {
    const { id } = await desaExemple()
    const { container } = render(
      <App repositori={repositori} llegeixLocals={creaReceptesLocals(crypto.randomUUID())} />,
    )
    act(() => navega(adreces.edita(id)))
    await screen.findByLabelText('Títol')
    triaFitxer('Càmera, foto del plat', 'plat')
    expect(screen.getByRole('button', { name: 'Desa la recepta' })).toBeDisabled()
    expect(await screen.findByAltText('Foto del plat')).toBeInTheDocument()
    expect(screen.queryByLabelText(/foto del pas/)).not.toBeInTheDocument()
    clica('Desa la recepta')

    expect(await screen.findByAltText('Foto del plat: Escudella')).toBeInTheDocument()
    const desada = await repositori.obteRecepta(id)
    expect(await textFoto(desada?.foto?.id)).toBe('plat-1200')
    expect(await textFoto(desada?.foto?.miniaturaId)).toBe('plat-400')

    act(() => navega(adreces.llista))
    await waitFor(() => expect(container.querySelector('img.miniatura')).toBeInTheDocument())
  })

  it('treu la foto del plat, i no es perd si es descarten els canvis', async () => {
    const { id } = await repositori.creaRecepta(
      {
        titol: 'Pa',
        categoriaId: 'altres',
        persones: 2,
        dificultat: 1,
        ingredients: [],
        passos: [],
        foto: { id: 'f', miniaturaId: 'm' },
      },
      new Map([
        ['f', jpeg('f')],
        ['m', jpeg('m')],
      ]),
    )
    render(<App repositori={repositori} llegeixLocals={creaReceptesLocals(crypto.randomUUID())} />)
    act(() => navega(adreces.edita(id)))
    fireEvent.click(await screen.findByRole('button', { name: 'Treu la foto del plat' }))
    clica('Cancel·la')
    clica("Sí, descarta'ls")
    expect(await screen.findByAltText('Foto del plat: Pa')).toBeInTheDocument()

    clica('Edita')
    fireEvent.click(await screen.findByRole('button', { name: 'Treu la foto del plat' }))
    clica('Desa la recepta')
    await screen.findByRole('button', { name: 'Edita' })
    expect(await repositori.obteRecepta(id)).not.toHaveProperty('foto')
    await expect(repositori.obteFoto('f')).rejects.toThrow('ja no existeix')
  })

  it('avisa si la imatge no es pot obrir i deixa continuar', async () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => undefined)
    vi.mocked(redueix).mockRejectedValueOnce(new Error('format desconegut'))
    await obreNova()
    triaFitxer('Fitxer, foto del plat', 'document')
    expect(await screen.findByRole('alert')).toHaveTextContent('JPG o PNG')
    expect(screen.getByRole('button', { name: 'Desa la recepta' })).toBeEnabled()
    expect(screen.queryByAltText('Foto del plat')).not.toBeInTheDocument()
  })

  it('cerca per ingredient i per categoria, i ho conserva en tornar de la fitxa', async () => {
    await desaExemple()
    await repositori.creaRecepta({
      titol: 'Hummus',
      categoriaId: 'altres',
      persones: 4,
      dificultat: 1,
      ingredients: [{ id: 'i', nom: 'Cigrons', quantitat: 400, unitatId: 'g' }],
      passos: [],
    })
    render(<App repositori={repositori} llegeixLocals={creaReceptesLocals(crypto.randomUUID())} />)
    const titols = () => screen.queryAllByRole('link', { name: /Dificultat/ }).length
    await screen.findByRole('link', { name: /Hummus/ })

    escriu('Cerca per títol o ingredient', 'CIGRÓ')
    expect(titols()).toBe(2)
    clica('Sopa')
    expect(titols()).toBe(1)
    expect(screen.getByText('1 de 2 receptes')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: /Escudella/ }))
    fireEvent.click(await screen.findByRole('link', { name: /Totes les receptes/ }))
    expect(await screen.findByLabelText('Cerca per títol o ingredient')).toHaveValue('CIGRÓ')
    expect(screen.getByRole('button', { name: 'Sopa' })).toHaveAttribute('aria-pressed', 'true')

    clica('Altres')
    expect(titols()).toBe(2)
    escriu('Cerca per títol o ingredient', 'xocolata')
    expect(screen.getByText('Cap recepta no compleix aquesta cerca.')).toBeInTheDocument()
    clica('Treu els filtres')
    expect(titols()).toBe(2)
  })

  it("no filtra per una categoria marcada que s'ha esborrat", async () => {
    await desaExemple()
    render(<App repositori={repositori} llegeixLocals={creaReceptesLocals(crypto.randomUUID())} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Peix' }))
    expect(screen.getByText(/Cap recepta no compleix/)).toBeInTheDocument()
    act(() => navega(adreces.configuracio))
    await repositori.esborraCategoria('peix')
    act(() => navega(adreces.llista))
    expect(await screen.findByRole('link', { name: /Escudella/ })).toBeInTheDocument()
  })

  it('marca i desmarca els passos fets, i ho conserva en tornar a la recepta', async () => {
    const { id } = await desaExemple()
    const original = await repositori.obteRecepta(id)
    render(<App repositori={repositori} llegeixLocals={creaReceptesLocals(crypto.randomUUID())} />)
    act(() => navega(adreces.fitxa(id)))
    const pas = (nom: string) => screen.findByRole('checkbox', { name: nom })
    expect(await pas('Bullir')).not.toBeChecked()
    expect(screen.queryByRole('button', { name: /Desmarca/ })).not.toBeInTheDocument()
    fireEvent.click(await pas('Bullir'))
    fireEvent.click(await pas('Servir'))
    fireEvent.click(await pas('Servir'))

    act(() => navega(adreces.llista))
    await screen.findByRole('link', { name: /Escudella/ })
    act(() => navega(adreces.fitxa(id)))
    expect(await pas('Bullir')).toBeChecked()
    expect(await pas('Servir')).not.toBeChecked()

    clica('Desmarca tots els passos')
    expect(await pas('Bullir')).not.toBeChecked()
    expect(await repositori.obteRecepta(id)).toEqual(original)
  })

  it('recalcula per persones sense canviar la recepta desada', async () => {
    const { id } = await desaExemple()
    const original = await repositori.obteRecepta(id)
    render(<App repositori={repositori} llegeixLocals={creaReceptesLocals(crypto.randomUUID())} />)
    act(() => navega(adreces.fitxa(id)))
    await screen.findByText('200 g')
    clica('Una persona menys')
    expect(screen.getByText('5 persones')).toBeInTheDocument()
    expect(screen.getByText('170 g')).toBeInTheDocument()
    for (let i = 0; i < 4; i++) clica('Una persona menys')
    expect(screen.getByText('1 persona')).toBeInTheDocument()
    expect(screen.getByText('35 g')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Una persona menys' })).toBeDisabled()
    for (let i = 0; i < 19; i++) clica('Una persona més')
    expect(screen.getByText('670 g')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Una persona més' })).toBeDisabled()

    expect(await repositori.obteRecepta(id)).toEqual(original)
    clica('Torna a 6')
    expect(screen.getByText('200 g')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Torna a 6' })).not.toBeInTheDocument()
  })
})
