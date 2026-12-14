import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FormaPago } from '../api/types'

vi.mock('../api/formaPagoService', () => ({
  obtenerFormaPago: vi.fn(),
  crearFormaPago: vi.fn(),
  actualizarFormaPago: vi.fn(),
}))

import {
  actualizarFormaPago,
  crearFormaPago,
  obtenerFormaPago,
} from '../api/formaPagoService'
import { useFormaPago } from './useFormaPago'

const obtenerMock = vi.mocked(obtenerFormaPago)
const crearMock = vi.mocked(crearFormaPago)
const actualizarMock = vi.mocked(actualizarFormaPago)

const FORMA: FormaPago = {
  id: 1,
  usuarioId: 2,
  descripcion: 'Contado',
  numeroPagos: 1,
  periodicidadDias: 0,
  activa: true,
}

function Sonda({ id }: { id?: number }) {
  const { forma, errorGuardado, crear, actualizar } = useFormaPago(id)

  return (
    <div>
      <span data-testid="forma">{forma?.descripcion ?? ''}</span>
      <span data-testid="propietario">{forma?.usuarioId ?? ''}</span>
      <span data-testid="error-guardado">{errorGuardado?.kind ?? ''}</span>
      <button
        onClick={() => {
          crear({
            usuarioId: 2,
            descripcion: 'Quincenal',
            numeroPagos: 2,
            periodicidadDias: 15,
            activa: true,
          }).catch(() => undefined)
        }}
      >
        Crear
      </button>
      <button
        onClick={() => {
          actualizar({
            descripcion: 'Quincenal editada',
            numeroPagos: 3,
            periodicidadDias: 10,
            activa: true,
          }).catch(() => undefined)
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

describe('useFormaPago', () => {
  it('crea con el propietario indicado', async () => {
    crearMock.mockResolvedValue(FORMA)
    render(<Sonda />)

    fireEvent.click(screen.getByRole('button', { name: 'Crear' }))

    await waitFor(() =>
      expect(crearMock).toHaveBeenCalledWith({
        usuarioId: 2,
        descripcion: 'Quincenal',
        numeroPagos: 2,
        periodicidadDias: 15,
        activa: true,
      }),
    )
  })

  it('carga y actualiza sin propietario', async () => {
    obtenerMock.mockResolvedValue(FORMA)
    actualizarMock.mockResolvedValue(FORMA)
    render(<Sonda id={1} />)
    await waitFor(() => expect(screen.getByTestId('forma')).toHaveTextContent('Contado'))

    fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }))

    await waitFor(() =>
      expect(actualizarMock).toHaveBeenCalledWith(1, {
        descripcion: 'Quincenal editada',
        numeroPagos: 3,
        periodicidadDias: 10,
        activa: true,
      }),
    )
    expect(actualizarMock.mock.calls[0]?.[1]).not.toHaveProperty('usuarioId')
  })

  it('expone los errores por campo', async () => {
    crearMock.mockRejectedValue({
      isAxiosError: true,
      response: { status: 400, data: { numeroPagos: 'El número de pagos debe ser al menos 1' } },
    })
    render(<Sonda />)

    fireEvent.click(screen.getByRole('button', { name: 'Crear' }))

    await waitFor(() =>
      expect(screen.getByTestId('error-guardado')).toHaveTextContent('validation'),
    )
  })
})
