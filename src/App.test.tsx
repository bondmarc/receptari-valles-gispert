import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('Pàgina inicial', () => {
  it('mostra el títol del receptari', () => {
    render(<App />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Receptari Vallès Gispert' }),
    ).toBeInTheDocument()
  })

  it('mostra el text de la fase 0', () => {
    render(<App />)
    expect(screen.getByText('Fase 0 – base preparada')).toBeInTheDocument()
  })
})
