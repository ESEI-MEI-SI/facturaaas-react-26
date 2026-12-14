import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Usuario } from '../../api/types'
import { AuthContext, type AuthContextValue } from '../../context'

vi.mock('../../api/usuarioService', () => ({
  listarUsuarios: vi.fn(),
  obtenerUsuario: vi.fn(),
  crearUsuario: vi.fn(),
  actualizarUsuario: vi.fn(),
  desactivarUsuario: vi.fn(),
}))

import {
  actualizarUsuario,
  crearUsuario,
  obtenerUsuario,
} from '../../api/usuarioService'
import { UsuarioFormPage } from './UsuarioFormPage'

const obtenerMock = vi.mocked(obtenerUsuario)
const crearMock = vi.mocked(crearUsuario)
const actualizarMock = vi.mocked(actualizarUsuario)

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

function ListadoSonda() {
  const location = useLocation()
  const estado = location.state as { mensaje?: string } | null
  return <p>Listado de usuarios {estado?.mensaje ?? ''}</p>
}

function renderizar(entrada = '/admin/usuarios/nuevo') {
  const valor: AuthContextValue = {
    usuario: USUARIO,
    accessToken: 'token',
    isAuthenticated: true,
    avisoSesion: null,
    login: vi.fn(),
    logout: vi.fn(),
  }

  render(
    <AuthContext.Provider value={valor}>
      <MemoryRouter initialEntries={[entrada]}>
        <Routes>
          <Route path="/admin/usuarios" element={<ListadoSonda />} />
          <Route path="/admin/usuarios/nuevo" element={<UsuarioFormPage />} />
          <Route path="/admin/usuarios/:id" element={<UsuarioFormPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  obtenerMock.mockReset()
  crearMock.mockReset()
  actualizarMock.mockReset()
})

describe('UsuarioFormPage', () => {
  it('valida obligatorios y contraseña mínima sin llamar al servicio', () => {
    renderizar()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(screen.getByText('El login es obligatorio.')).toBeInTheDocument()
    expect(screen.getByText('La contraseña es obligatoria.')).toBeInTheDocument()
    expect(crearMock).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Login')).toHaveFocus()
  })

  it('rechaza una contraseña de menos de 6 caracteres y un email inválido', () => {
    renderizar()

    fireEvent.change(screen.getByLabelText('Login'), { target: { value: 'nuevo' } })
    fireEvent.change(screen.getByLabelText('Contraseña inicial'), { target: { value: '12345' } })
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Nuevo' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'mal' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(
      screen.getByText('La contraseña debe tener al menos 6 caracteres.'),
    ).toBeInTheDocument()
    expect(screen.getByText('El email no tiene un formato válido.')).toBeInTheDocument()
    expect(crearMock).not.toHaveBeenCalled()
  })

  it('crea el usuario y vuelve al listado con aviso', async () => {
    crearMock.mockResolvedValue(USUARIO)
    renderizar()

    fireEvent.change(screen.getByLabelText('Login'), { target: { value: '  nuevo  ' } })
    fireEvent.change(screen.getByLabelText('Contraseña inicial'), { target: { value: 'secreto1' } })
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: ' Nuevo ' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'nuevo@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(screen.getByText(/Listado de usuarios/)).toBeInTheDocument())
    expect(crearMock).toHaveBeenCalledWith({
      login: 'nuevo',
      password: 'secreto1',
      nombre: 'Nuevo',
      email: 'nuevo@example.com',
    })
    expect(screen.getByText(/Usuario creado/)).toBeInTheDocument()
  })

  it('en edición muestra los campos no editables y envía el DTO completo', async () => {
    obtenerMock.mockResolvedValue(USUARIO)
    actualizarMock.mockResolvedValue({ ...USUARIO, activo: false })
    renderizar('/admin/usuarios/2')

    await waitFor(() => expect(screen.getByLabelText('Login')).toHaveValue('user'))
    expect(screen.getByLabelText('Login')).toBeDisabled()
    expect(screen.getByLabelText('Nombre')).toBeDisabled()
    expect(screen.getByLabelText('Email')).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(screen.getByText(/Listado de usuarios/)).toBeInTheDocument())
    expect(actualizarMock).toHaveBeenCalledWith(2, {
      login: 'user',
      nombre: 'Usuario Demo',
      email: 'user@facturaaas.com',
      rol: 'USUARIO',
      activo: true,
    })
    expect(crearMock).not.toHaveBeenCalled()
  })

  it('muestra los errores por campo del servidor', async () => {
    crearMock.mockRejectedValue({
      isAxiosError: true,
      response: { status: 400, data: { login: 'El login ya existe' } },
    })
    renderizar()

    fireEvent.change(screen.getByLabelText('Login'), { target: { value: 'user' } })
    fireEvent.change(screen.getByLabelText('Contraseña inicial'), { target: { value: 'secreto1' } })
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Nuevo' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'nuevo@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('El login ya existe')).toBeInTheDocument()
  })
})
