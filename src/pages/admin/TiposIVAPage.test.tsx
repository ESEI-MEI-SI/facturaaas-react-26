import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TipoIVA } from '../../api/types'

vi.mock('../../api/tipoIVAService', () => ({
  listarTiposIVA: vi.fn(),
  desactivarTipoIVA: vi.fn(),
}))

import { desactivarTipoIVA, listarTiposIVA } from '../../api/tipoIVAService'
import { TiposIVAPage } from './TiposIVAPage'

const listarMock = vi.mocked(listarTiposIVA)
const desactivarMock = vi.mocked(desactivarTipoIVA)

function tipo(id: number, descripcion: string, porcentaje: number, activo = true): TipoIVA {
  return { id, descripcion, porcentaje, activo }
}

function renderizar() {
  render(
    <MemoryRouter>
      <TiposIVAPage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  listarMock.mockReset()
  desactivarMock.mockReset()
})

describe('TiposIVAPage', () => {
  it('muestra los tipos ordenados por porcentaje', async () => {
    listarMock.mockResolvedValue([
      tipo(1, 'IVA Normal', 21),
      tipo(2, 'Sin IVA', 0),
      tipo(3, 'IVA Reducido', 10),
    ])

    renderizar()

    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(4))
    const filas = screen.getAllByRole('row').slice(1)
    expect(filas[0]).toHaveTextContent('Sin IVA')
    expect(filas[1]).toHaveTextContent('IVA Reducido')
    expect(filas[2]).toHaveTextContent('IVA Normal')
  })

  it('muestra el estado y el mensaje de lista vacía', async () => {
    listarMock.mockResolvedValue([tipo(2, 'Sin IVA', 0, false)])

    renderizar()

    await waitFor(() => expect(screen.getByText('Inactivo')).toBeInTheDocument())
    expect(screen.getByText('0 %')).toBeInTheDocument()
  })

  it('muestra el mensaje de lista vacía', async () => {
    listarMock.mockResolvedValue([])

    renderizar()

    expect(await screen.findByText('Todavía no hay tipos de IVA.')).toBeInTheDocument()
  })

  it('pide confirmación y desactiva', async () => {
    listarMock.mockResolvedValue([tipo(1, 'IVA Normal', 21)])
    desactivarMock.mockResolvedValue(undefined)

    renderizar()

    await waitFor(() => expect(screen.getByLabelText('Borrar IVA Normal')).toBeInTheDocument())
    fireEvent.click(screen.getByLabelText('Borrar IVA Normal'))

    expect(screen.getByText(/¿Seguro que quieres desactivar «IVA Normal»\?/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }))

    await waitFor(() => expect(desactivarMock).toHaveBeenCalledWith(1))
  })
})
