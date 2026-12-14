import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { Usuario } from '../../api/types'
import { AuthContext, type AuthContextValue } from '../../context'
import { AppHeader } from './AppHeader'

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

function renderizarCabecera(logout = vi.fn()) {
  const valor: AuthContextValue = {
    usuario: ADMIN,
    accessToken: 'token',
    isAuthenticated: true,
    avisoSesion: null,
    login: vi.fn(),
    logout,
  }

  render(
    <AuthContext.Provider value={valor}>
      <MemoryRouter>
        <AppHeader />
      </MemoryRouter>
    </AuthContext.Provider>,
  )

  return logout
}

describe('AppHeader', () => {
  it('muestra el nombre y el rol de la persona autenticada (FR-024)', () => {
    renderizarCabecera()

    expect(screen.getByText('Administrador')).toBeInTheDocument()
    expect(screen.getByText('ADMINISTRADOR')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Desconectar' })).toBeInTheDocument()
  })

  it('cierra la sesión al pulsar Desconectar', () => {
    const logout = renderizarCabecera()

    fireEvent.click(screen.getByRole('button', { name: 'Desconectar' }))

    expect(logout).toHaveBeenCalledTimes(1)
  })
})
