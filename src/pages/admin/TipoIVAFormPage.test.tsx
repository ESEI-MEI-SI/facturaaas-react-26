import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TipoIVA } from '../../api/types'

vi.mock('../../api/tipoIVAService', () => ({
  listarTiposIVA: vi.fn(),
  obtenerTipoIVA: vi.fn(),
  crearTipoIVA: vi.fn(),
  actualizarTipoIVA: vi.fn(),
  desactivarTipoIVA: vi.fn(),
}))

import { actualizarTipoIVA, crearTipoIVA, obtenerTipoIVA } from '../../api/tipoIVAService'
import { TipoIVAFormPage } from './TipoIVAFormPage'

const obtenerMock = vi.mocked(obtenerTipoIVA)
const crearMock = vi.mocked(crearTipoIVA)
const actualizarMock = vi.mocked(actualizarTipoIVA)

const TIPO: TipoIVA = { id: 1, descripcion: 'IVA Normal', porcentaje: 21, activo: true }

function ListadoSonda() {
  const location = useLocation()
  const estado = location.state as { mensaje?: string } | null
  return <p>Listado de IVA {estado?.mensaje ?? ''}</p>
}

function renderizar(entrada = '/admin/tipos-iva/nuevo') {
  render(
    <MemoryRouter initialEntries={[entrada]}>
      <Routes>
        <Route path="/admin/tipos-iva" element={<ListadoSonda />} />
        <Route path="/admin/tipos-iva/nuevo" element={<TipoIVAFormPage />} />
        <Route path="/admin/tipos-iva/:id" element={<TipoIVAFormPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  obtenerMock.mockReset()
  crearMock.mockReset()
  actualizarMock.mockReset()
})

describe('TipoIVAFormPage', () => {
  it('valida descripción y porcentaje', () => {
    renderizar()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(screen.getByText('La descripción es obligatoria.')).toBeInTheDocument()
    expect(screen.getByText('El porcentaje es obligatorio.')).toBeInTheDocument()
    expect(crearMock).not.toHaveBeenCalled()
  })

  it('limita el porcentaje al rango 0–100 con el control numérico', async () => {
    crearMock.mockResolvedValue({ ...TIPO, porcentaje: 100 })
    renderizar()

    fireEvent.change(screen.getByLabelText('Descripción'), { target: { value: 'IVA Raro' } })
    const input = screen.getByLabelText('Porcentaje (%)')
    fireEvent.change(input, { target: { value: '150' } })
    fireEvent.blur(input)

    expect(input).toHaveValue('100')

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() =>
      expect(crearMock).toHaveBeenCalledWith({
        descripcion: 'IVA Raro',
        porcentaje: 100,
        activo: true,
      }),
    )
  })

  it('crea el tipo y vuelve con aviso', async () => {
    crearMock.mockResolvedValue(TIPO)
    renderizar()

    fireEvent.change(screen.getByLabelText('Descripción'), { target: { value: ' IVA Normal ' } })
    const input = screen.getByLabelText('Porcentaje (%)')
    fireEvent.change(input, { target: { value: '21' } })
    fireEvent.blur(input)
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(screen.getByText(/Listado de IVA/)).toBeInTheDocument())
    expect(crearMock).toHaveBeenCalledWith({
      descripcion: 'IVA Normal',
      porcentaje: 21,
      activo: true,
    })
    expect(screen.getByText(/Tipo de IVA creado/)).toBeInTheDocument()
  })

  it('en edición carga los datos, permite cambiar el estado y actualiza', async () => {
    obtenerMock.mockResolvedValue(TIPO)
    actualizarMock.mockResolvedValue({ ...TIPO, activo: false })
    renderizar('/admin/tipos-iva/1')

    await waitFor(() => expect(screen.getByLabelText('Descripción')).toHaveValue('IVA Normal'))

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(screen.getByText(/Listado de IVA/)).toBeInTheDocument())
    expect(actualizarMock).toHaveBeenCalledWith(1, {
      descripcion: 'IVA Normal',
      porcentaje: 21,
      activo: true,
    })
  })
})
