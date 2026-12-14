import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Usuario } from '../../api/types'
import { AuthContext, type AuthContextValue } from '../../context'

vi.mock('../../api/usuarioService', () => ({
  listarUsuarios: vi.fn(),
  desactivarUsuario: vi.fn(),
}))

import { desactivarUsuario, listarUsuarios } from '../../api/usuarioService'
import { UsuariosPage } from './UsuariosPage'

const listarMock = vi.mocked(listarUsuarios)
const desactivarMock = vi.mocked(desactivarUsuario)

const ADMIN: Usuario = {
  id: 1,
  login: 'admin',
  nombre: 'Administrador',
  email: 'admin@facturaaas.com',
  rol: 'ADMINISTRADOR',
  activo: true,
  fechaCreacion: '2026-01-01T10:00:00',
  fechaUltimoAcceso: null,
}

const USUARIO: Usuario = { ...ADMIN, id: 2, login: 'user', nombre: 'Usuario Demo' }

function renderizar() {
  const valor: AuthContextValue = {
    usuario: ADMIN,
    accessToken: 'token',
    isAuthenticated: true,
    avisoSesion: null,
    login: vi.fn(),
    logout: vi.fn(),
  }

  render(
    <AuthContext.Provider value={valor}>
      <MemoryRouter>
        <UsuariosPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  listarMock.mockReset()
  desactivarMock.mockReset()
})

describe('UsuariosPage', () => {
  it('muestra los usuarios ordenados por login', async () => {
    listarMock.mockResolvedValue([USUARIO, ADMIN])

    renderizar()

    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(3))
    const filas = screen.getAllByRole('row').slice(1)
    expect(filas[0]).toHaveTextContent('admin')
    expect(filas[1]).toHaveTextContent('user')
  })

  it('muestra el mensaje de lista vacía', async () => {
    listarMock.mockResolvedValue([])

    renderizar()

    expect(await screen.findByText('Todavía no hay usuarios registrados.')).toBeInTheDocument()
  })

  it('deshabilita Borrar en la propia cuenta y lo explica', async () => {
    listarMock.mockResolvedValue([ADMIN, USUARIO])

    renderizar()

    await waitFor(() => expect(screen.getByLabelText('Borrar admin')).toBeInTheDocument())
    expect(screen.getByLabelText('Borrar admin')).toBeDisabled()
    expect(screen.getByLabelText('Borrar user')).toBeEnabled()
    expect(
      screen.getByText(/deshabilitada en tu propia cuenta/),
    ).toBeInTheDocument()
  })

  it('pide confirmación antes de desactivar y llama al servicio', async () => {
    listarMock.mockResolvedValue([USUARIO])
    desactivarMock.mockResolvedValue(undefined)

    renderizar()

    await waitFor(() => expect(screen.getByLabelText('Borrar user')).toBeInTheDocument())
    fireEvent.click(screen.getByLabelText('Borrar user'))

    expect(screen.getByText(/¿Seguro que quieres desactivar «user»\?/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }))

    await waitFor(() => expect(desactivarMock).toHaveBeenCalledWith(2))
  })
})
