import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TipoIVA } from '../api/types'

vi.mock('../api/tipoIVAService', () => ({
  obtenerTipoIVA: vi.fn(),
  crearTipoIVA: vi.fn(),
  actualizarTipoIVA: vi.fn(),
}))

import { actualizarTipoIVA, crearTipoIVA, obtenerTipoIVA } from '../api/tipoIVAService'
import { useTipoIVA } from './useTipoIVA'

const obtenerMock = vi.mocked(obtenerTipoIVA)
const crearMock = vi.mocked(crearTipoIVA)
const actualizarMock = vi.mocked(actualizarTipoIVA)

const TIPO: TipoIVA = { id: 1, descripcion: 'IVA Normal', porcentaje: 21, activo: true }

function Sonda({ id }: { id?: number }) {
  const { tipo, errorGuardado, crear, actualizar } = useTipoIVA(id)

  return (
    <div>
      <span data-testid="tipo">{tipo?.descripcion ?? ''}</span>
      <span data-testid="error-guardado">{errorGuardado?.kind ?? ''}</span>
      <span data-testid="campos">{JSON.stringify(errorGuardado?.campos ?? {})}</span>
      <button
        onClick={() => {
          crear({ descripcion: 'IVA Especial', porcentaje: 15, activo: true }).catch(
            () => undefined,
          )
        }}
      >
        Crear
      </button>
      <button
        onClick={() => {
          actualizar({ descripcion: 'IVA Normal', porcentaje: 21, activo: false }).catch(
            () => undefined,
          )
        }}
      >
        Actualizar
      </button>
    </div>
  )
}

beforeEach(() => {
  obtenerMock.mockReset()
  crearMock.mockReset()
  actualizarMock.mockReset()
})

describe('useTipoIVA', () => {
  it('crea un tipo de IVA', async () => {
    crearMock.mockResolvedValue(TIPO)
    render(<Sonda />)

    fireEvent.click(screen.getByRole('button', { name: 'Crear' }))

    await waitFor(() =>
      expect(crearMock).toHaveBeenCalledWith({
        descripcion: 'IVA Especial',
        porcentaje: 15,
        activo: true,
      }),
    )
  })

  it('carga y actualiza en edición', async () => {
    obtenerMock.mockResolvedValue(TIPO)
    actualizarMock.mockResolvedValue({ ...TIPO, activo: false })
    render(<Sonda id={1} />)
    await waitFor(() => expect(screen.getByTestId('tipo')).toHaveTextContent('IVA Normal'))

    fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }))

    await waitFor(() =>
      expect(actualizarMock).toHaveBeenCalledWith(1, {
        descripcion: 'IVA Normal',
        porcentaje: 21,
        activo: false,
      }),
    )
  })

  it('expone los errores por campo', async () => {
    crearMock.mockRejectedValue({
      isAxiosError: true,
      response: { status: 400, data: { porcentaje: 'El porcentaje debe ser menor o igual a 100' } },
    })
    render(<Sonda />)

    fireEvent.click(screen.getByRole('button', { name: 'Crear' }))

    await waitFor(() =>
      expect(screen.getByTestId('error-guardado')).toHaveTextContent('validation'),
    )
    expect(screen.getByTestId('campos')).toHaveTextContent('menor o igual a 100')
  })
})
