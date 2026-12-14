import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FormaPago } from '../../api/types'

vi.mock('../../api/formaPagoService', () => ({
  listarFormasPago: vi.fn(),
  obtenerFormaPago: vi.fn(),
  crearFormaPago: vi.fn(),
  actualizarFormaPago: vi.fn(),
  desactivarFormaPago: vi.fn(),
}))

import {
  actualizarFormaPago,
  crearFormaPago,
  obtenerFormaPago,
} from '../../api/formaPagoService'
import { FormaPagoFormPage } from './FormaPagoFormPage'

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

function ListadoSonda() {
  const location = useLocation()
  const estado = location.state as { mensaje?: string } | null
  return <p>Listado de formas {estado?.mensaje ?? ''}</p>
}

function renderizar(entrada = '/admin/formas-pago/nuevo?usuarioId=2') {
  render(
    <MemoryRouter initialEntries={[entrada]}>
      <Routes>
        <Route path="/admin/formas-pago" element={<ListadoSonda />} />
        <Route path="/admin/formas-pago/nuevo" element={<FormaPagoFormPage />} />
        <Route path="/admin/formas-pago/:id" element={<FormaPagoFormPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  obtenerMock.mockReset()
  crearMock.mockReset()
  actualizarMock.mockReset()
})

describe('FormaPagoFormPage', () => {
  it('exige usuario propietario en la URL para crear', () => {
    renderizar('/admin/formas-pago/nuevo')

    expect(
      screen.getByText(/Para crear una forma de pago, elige antes un usuario/),
    ).toBeInTheDocument()
    expect(crearMock).not.toHaveBeenCalled()
  })

  it('valida descripción, pagos y periodicidad', () => {
    renderizar()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(screen.getByText('La descripción es obligatoria.')).toBeInTheDocument()
    expect(screen.getByText('El número de pagos es obligatorio.')).toBeInTheDocument()
    expect(screen.getByText('La periodicidad es obligatoria.')).toBeInTheDocument()
    expect(crearMock).not.toHaveBeenCalled()
  })

  it('crea con el propietario de la URL y vuelve con aviso', async () => {
    crearMock.mockResolvedValue(FORMA)
    renderizar()

    expect(screen.getByText('Usuario propietario: 2')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Descripción'), { target: { value: ' Quincenal ' } })
    const pagos = screen.getByLabelText('Número de pagos')
    fireEvent.change(pagos, { target: { value: '2' } })
    fireEvent.blur(pagos)
    const periodicidad = screen.getByLabelText('Periodicidad (días)')
    fireEvent.change(periodicidad, { target: { value: '15' } })
    fireEvent.blur(periodicidad)
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(screen.getByText(/Listado de formas/)).toBeInTheDocument())
    expect(crearMock).toHaveBeenCalledWith({
      usuarioId: 2,
      descripcion: 'Quincenal',
      numeroPagos: 2,
      periodicidadDias: 15,
      activa: true,
    })
    expect(screen.getByText(/Forma de pago creada/)).toBeInTheDocument()
  })

  it('en edición muestra el propietario y actualiza sin enviarlo', async () => {
    obtenerMock.mockResolvedValue(FORMA)
    actualizarMock.mockResolvedValue(FORMA)
    renderizar('/admin/formas-pago/1')

    await waitFor(() => expect(screen.getByLabelText('Descripción')).toHaveValue('Contado'))
    expect(screen.getByText('Usuario propietario: 2')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(screen.getByText(/Listado de formas/)).toBeInTheDocument())
    expect(actualizarMock).toHaveBeenCalledWith(1, {
      descripcion: 'Contado',
      numeroPagos: 1,
      periodicidadDias: 0,
      activa: true,
    })
    expect(crearMock).not.toHaveBeenCalled()
  })
})
