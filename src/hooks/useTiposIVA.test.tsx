import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TipoIVA } from '../api/types'

vi.mock('../api/tipoIVAService', () => ({
  listarTiposIVA: vi.fn(),
  desactivarTipoIVA: vi.fn(),
}))

import { desactivarTipoIVA, listarTiposIVA } from '../api/tipoIVAService'
import { useTiposIVA } from './useTiposIVA'

const listarMock = vi.mocked(listarTiposIVA)
const desactivarMock = vi.mocked(desactivarTipoIVA)

function tipo(id: number, porcentaje: number, activo = true): TipoIVA {
  return { id, descripcion: `IVA ${porcentaje}`, porcentaje, activo }
}

function Sonda() {
  const { tipos, cargando, error, desactivar } = useTiposIVA()

  return (
    <div>
      <span data-testid="cargando">{cargando ? 'si' : 'no'}</span>
      <span data-testid="error">{error ?? ''}</span>
      <ul>
        {tipos.map((t) => (
          <li key={t.id}>{t.porcentaje}</li>
        ))}
      </ul>
      <button onClick={() => void desactivar(1)}>Desactivar</button>
    </div>
  )
}

beforeEach(() => {
  listarMock.mockReset()
  desactivarMock.mockReset()
})

describe('useTiposIVA', () => {
  it('carga y ordena por porcentaje ascendente', async () => {
    listarMock.mockResolvedValue([tipo(1, 21), tipo(2, 4), tipo(3, 10)])

    render(<Sonda />)

    await waitFor(() => expect(screen.getByTestId('cargando')).toHaveTextContent('no'))
    const porcentajes = screen.getAllByRole('listitem').map((n) => n.textContent)
    expect(porcentajes).toEqual(['4', '10', '21'])
  })

  it('expone el error de carga', async () => {
    listarMock.mockRejectedValue({ isAxiosError: true })

    render(<Sonda />)

    await waitFor(() => expect(screen.getByTestId('error')).toHaveTextContent('No se pudo conectar'))
  })

  it('desactiva y recarga', async () => {
    listarMock.mockResolvedValue([tipo(1, 21)])
    desactivarMock.mockResolvedValue(undefined)
    render(<Sonda />)
    await waitFor(() => expect(screen.getByText('21')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }))

    await waitFor(() => expect(desactivarMock).toHaveBeenCalledWith(1))
    expect(listarMock).toHaveBeenCalledTimes(2)
  })
})
