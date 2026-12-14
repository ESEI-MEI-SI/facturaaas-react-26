import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FormaPago, Usuario } from '../../api/types'

vi.mock('../../api/usuarioService', () => ({
  listarUsuarios: vi.fn(),
  desactivarUsuario: vi.fn(),
}))
vi.mock('../../api/formaPagoService', () => ({
  listarFormasPago: vi.fn(),
  desactivarFormaPago: vi.fn(),
}))

import { listarUsuarios } from '../../api/usuarioService'
import { desactivarFormaPago, listarFormasPago } from '../../api/formaPagoService'
import { FormasPagoPage } from './FormasPagoPage'

const usuariosMock = vi.mocked(listarUsuarios)
const listarMock = vi.mocked(listarFormasPago)
const desactivarMock = vi.mocked(desactivarFormaPago)

const USUARIO: Usuario = {
  id: 2,
  login: 'user',
  nombre: 'Usuario Demo',
  email: 'user@facturaaas.com',
  rol: 'USUARIO',
  activo: true,
  fechaCreacion: '2026-01-01T10:00:00',
  fechaUltimoAcceso: null,
}

const FORMA: FormaPago = {
  id: 1,
  usuarioId: 2,
  descripcion: 'Contado',
  numeroPagos: 1,
  periodicidadDias: 0,
  activa: true,
}

function renderizar(entrada = '/admin/formas-pago') {
  render(
    <MemoryRouter initialEntries={[entrada]}>
      <FormasPagoPage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  usuariosMock.mockReset()
  listarMock.mockReset()
  desactivarMock.mockReset()
  usuariosMock.mockResolvedValue([USUARIO])
})

describe('FormasPagoPage', () => {
  it('pide elegir usuario y no consulta formas de pago', async () => {
    renderizar()

    expect(
      screen.getByText('Elige un usuario para ver y gestionar sus formas de pago.'),
    ).toBeInTheDocument()
    await waitFor(() => expect(usuariosMock).toHaveBeenCalled())
    expect(listarMock).not.toHaveBeenCalled()
  })

  it('carga las formas del usuario indicado en la URL', async () => {
    listarMock.mockResolvedValue([FORMA])

    renderizar('/admin/formas-pago?usuarioId=2')

    await waitFor(() => expect(screen.getByText('Contado')).toBeInTheDocument())
    expect(listarMock).toHaveBeenCalledWith(2)
  })

  it('muestra el estado y el mensaje de lista vacía', async () => {
    listarMock.mockResolvedValue([])

    renderizar('/admin/formas-pago?usuarioId=2')

    expect(
      await screen.findByText('Este usuario todavía no tiene formas de pago.'),
    ).toBeInTheDocument()
  })

  it('pide confirmación y desactiva una forma', async () => {
    listarMock.mockResolvedValue([FORMA])
    desactivarMock.mockResolvedValue(undefined)

    renderizar('/admin/formas-pago?usuarioId=2')

    await waitFor(() => expect(screen.getByLabelText('Borrar Contado')).toBeInTheDocument())
    fireEvent.click(screen.getByLabelText('Borrar Contado'))

    expect(screen.getByText(/¿Seguro que quieres desactivar «Contado»\?/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }))

    await waitFor(() => expect(desactivarMock).toHaveBeenCalledWith(1))
  })
})
