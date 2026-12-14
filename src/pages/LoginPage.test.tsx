import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { Usuario } from '../api/types'
import { AuthContext, type AuthContextValue } from '../context'
import { LoginPage } from './LoginPage'

const USUARIO_ADMIN: Usuario = {
  id: 1,
  login: 'admin',
  nombre: 'Administrador',
  email: 'admin@facturaaas.com',
  rol: 'ADMINISTRADOR',
  activo: true,
  fechaCreacion: '2026-01-01T10:00:00',
  fechaUltimoAcceso: null,
}

function renderizarLogin(valor: Partial<AuthContextValue>, entrada = '/login') {
  const auth: AuthContextValue = {
    usuario: null,
    accessToken: null,
    isAuthenticated: false,
    avisoSesion: null,
    login: vi.fn(),
    logout: vi.fn(),
    ...valor,
  }

  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[entrada]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin" element={<p>Home de administración</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )

  return auth
}

describe('LoginPage', () => {
  it('navega al home del rol tras un acceso correcto', async () => {
    const login = vi.fn().mockResolvedValue(USUARIO_ADMIN)
    renderizarLogin({ login })

    fireEvent.change(screen.getByLabelText('Usuario'), { target: { value: 'admin' } })
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'admin123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Acceder' }))

    await waitFor(() => {
      expect(screen.getByText('Home de administración')).toBeInTheDocument()
    })
    expect(login).toHaveBeenCalledWith({ login: 'admin', password: 'admin123' })
  })

  it('redirige al home cuando ya hay una sesión activa', () => {
    renderizarLogin({ usuario: USUARIO_ADMIN, accessToken: 'token', isAuthenticated: true })

    expect(screen.getByText('Home de administración')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Acceder' })).not.toBeInTheDocument()
  })

  it('no envía la petición si faltan las credenciales y enfoca el primer campo', () => {
    const login = vi.fn()
    renderizarLogin({ login })

    fireEvent.click(screen.getByRole('button', { name: 'Acceder' }))

    expect(login).not.toHaveBeenCalled()
    expect(screen.getByText('El usuario es obligatorio.')).toBeInTheDocument()
    expect(screen.getByText('La contraseña es obligatoria.')).toBeInTheDocument()
    expect(screen.getByLabelText('Usuario')).toHaveFocus()
  })

  it('muestra el mensaje de credenciales rechazadas sin crear sesión', async () => {
    const login = vi.fn().mockRejectedValue(new Error('Usuario o contraseña no válidos.'))
    renderizarLogin({ login })

    fireEvent.change(screen.getByLabelText('Usuario'), { target: { value: 'admin' } })
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'mal' } })
    fireEvent.click(screen.getByRole('button', { name: 'Acceder' }))

    const aviso = await screen.findByRole('alert')
    expect(aviso).toHaveTextContent('Usuario o contraseña no válidos.')
    expect(screen.getByLabelText('Contraseña')).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Acceder' })).toBeEnabled()
  })

  it('muestra un mensaje distinto ante un fallo de conexión y permite reintentar', async () => {
    const login = vi
      .fn()
      .mockRejectedValueOnce(new Error('No se pudo conectar con el servidor.'))
      .mockResolvedValueOnce(USUARIO_ADMIN)
    renderizarLogin({ login })

    fireEvent.change(screen.getByLabelText('Usuario'), { target: { value: 'admin' } })
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'admin123' } })

    fireEvent.click(screen.getByRole('button', { name: 'Acceder' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo conectar con el servidor.')

    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'admin123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Acceder' }))

    await waitFor(() => {
      expect(screen.getByText('Home de administración')).toBeInTheDocument()
    })
    expect(login).toHaveBeenCalledTimes(2)
  })
})
