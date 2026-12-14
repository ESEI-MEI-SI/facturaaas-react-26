import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { Usuario } from '../../api/types'
import { AuthContext, type AuthContextValue } from '../../context'
import { RoleNav } from './RoleNav'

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

function renderizarNav(usuario: Usuario, entrada = '/admin') {
  const valor: AuthContextValue = {
    usuario,
    accessToken: 'token',
    isAuthenticated: true,
    avisoSesion: null,
    login: vi.fn(),
    logout: vi.fn(),
  }

  render(
    <AuthContext.Provider value={valor}>
      <MemoryRouter initialEntries={[entrada]}>
        <RoleNav />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('RoleNav', () => {
  it('muestra las opciones de administración y ninguna de usuario', () => {
    renderizarNav(ADMIN)
    const nav = screen.getByRole('navigation', { name: 'Secciones de la aplicación' })

    expect(within(nav).getByRole('link', { name: 'Usuarios' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Tipos de IVA' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Formas de Pago' })).toBeInTheDocument()
    expect(within(nav).queryByRole('link', { name: 'Perfil' })).not.toBeInTheDocument()
  })

  it('muestra las opciones de usuario y ninguna de administración', () => {
    renderizarNav(USUARIO, '/usuario')
    const nav = screen.getByRole('navigation', { name: 'Secciones de la aplicación' })

    for (const etiqueta of ['Perfil', 'Datos de Facturación', 'Clientes', 'Facturas', 'Pagos']) {
      expect(within(nav).getByRole('link', { name: etiqueta })).toBeInTheDocument()
    }
    expect(within(nav).queryByRole('link', { name: 'Usuarios' })).not.toBeInTheDocument()
  })

  it('marca la sección activa con aria-current', () => {
    renderizarNav(ADMIN, '/admin/usuarios')
    expect(screen.getByRole('link', { name: 'Usuarios' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Tipos de IVA' })).not.toHaveAttribute('aria-current')
  })
})
