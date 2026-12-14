import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { Usuario } from '../api/types'
import { AuthContext, type AuthContextValue } from '../context'
import { ProtectedRoute } from './ProtectedRoute'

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

const USUARIO: Usuario = { ...ADMIN, id: 2, login: 'user', nombre: 'Usuario Demo', rol: 'USUARIO' }

function renderizarRuta(auth: Partial<AuthContextValue>, entrada: string) {
  const valor: AuthContextValue = {
    usuario: null,
    accessToken: null,
    isAuthenticated: false,
    avisoSesion: null,
    login: vi.fn(),
    logout: vi.fn(),
    ...auth,
  }

  render(
    <AuthContext.Provider value={valor}>
      <MemoryRouter initialEntries={[entrada]}>
        <Routes>
          <Route path="/login" element={<p>Pantalla de acceso</p>} />
          <Route path="/usuario" element={<p>Home de usuario</p>} />
          <Route element={<ProtectedRoute rolRequerido="ADMINISTRADOR" />}>
            <Route path="/admin" element={<p>Zona de administración</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('ProtectedRoute', () => {
  it('redirige al acceso cuando no hay sesión', () => {
    renderizarRuta({}, '/admin')
    expect(screen.getByText('Pantalla de acceso')).toBeInTheDocument()
  })

  it('permite el paso al rol requerido', () => {
    renderizarRuta(
      { usuario: ADMIN, accessToken: 'token', isAuthenticated: true },
      '/admin',
    )
    expect(screen.getByText('Zona de administración')).toBeInTheDocument()
  })

  it('devuelve al home propio cuando el rol no coincide', () => {
    renderizarRuta(
      { usuario: USUARIO, accessToken: 'token', isAuthenticated: true },
      '/admin',
    )
    expect(screen.getByText('Home de usuario')).toBeInTheDocument()
    expect(screen.queryByText('Zona de administración')).not.toBeInTheDocument()
  })
})
