import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axiosClient } from '../api/axiosClient'
import type { AuthResponse, Usuario } from '../api/types'
import { AVISO_SESION_CADUCADA, AuthProvider } from './AuthProvider'
import { useAuth } from './AuthContext'
import { CLAVE_SESION } from './sessionStorage'

vi.mock('../api/authService', () => ({ login: vi.fn() }))

import { login as loginEnApi } from '../api/authService'

const loginMock = vi.mocked(loginEnApi)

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

function Sonda() {
  const { usuario, isAuthenticated, avisoSesion, login, logout } = useAuth()

  return (
    <div>
      <span data-testid="estado">{isAuthenticated ? `activo:${usuario?.rol}` : 'sin-sesion'}</span>
      <span data-testid="aviso">{avisoSesion ?? ''}</span>
      <button
        onClick={() => {
          login({ login: 'admin', password: 'admin123' }).catch(() => undefined)
        }}
      >
        Entrar
      </button>
      <button onClick={logout}>Salir</button>
    </div>
  )
}

function guardarSesionDePrueba(usuario: Usuario = ADMIN) {
  window.sessionStorage.setItem(
    CLAVE_SESION,
    JSON.stringify({ accessToken: 'token-guardado', usuario }),
  )
}

const adaptadorOriginal = axiosClient.defaults.adapter

beforeEach(() => {
  window.sessionStorage.clear()
  loginMock.mockReset()
})

afterEach(() => {
  axiosClient.defaults.adapter = adaptadorOriginal
})

describe('AuthProvider', () => {
  it('restaura la sesión guardada al arrancar', () => {
    guardarSesionDePrueba()

    render(
      <AuthProvider>
        <Sonda />
      </AuthProvider>,
    )

    expect(screen.getByTestId('estado')).toHaveTextContent('activo:ADMINISTRADOR')
  })

  it('descarta un contenido corrupto y limpia la clave', () => {
    window.sessionStorage.setItem(CLAVE_SESION, '{no-es-json')

    render(
      <AuthProvider>
        <Sonda />
      </AuthProvider>,
    )

    expect(screen.getByTestId('estado')).toHaveTextContent('sin-sesion')
    expect(window.sessionStorage.getItem(CLAVE_SESION)).toBeNull()
  })

  it('descarta una sesión con rol desconocido', () => {
    window.sessionStorage.setItem(
      CLAVE_SESION,
      JSON.stringify({ accessToken: 'token', usuario: { ...ADMIN, rol: 'SUPERADMIN' } }),
    )

    render(
      <AuthProvider>
        <Sonda />
      </AuthProvider>,
    )

    expect(screen.getByTestId('estado')).toHaveTextContent('sin-sesion')
    expect(window.sessionStorage.getItem(CLAVE_SESION)).toBeNull()
  })

  it('guarda la sesión al iniciar sesión', async () => {
    const respuesta: AuthResponse = { token: 'token-nuevo', tipo: 'Bearer', usuario: ADMIN }
    loginMock.mockResolvedValue(respuesta)

    render(
      <AuthProvider>
        <Sonda />
      </AuthProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    await waitFor(() => {
      expect(screen.getByTestId('estado')).toHaveTextContent('activo:ADMINISTRADOR')
    })
    expect(window.sessionStorage.getItem(CLAVE_SESION)).toContain('token-nuevo')
  })

  it('borra la sesión al desconectar', () => {
    guardarSesionDePrueba()

    render(
      <AuthProvider>
        <Sonda />
      </AuthProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Salir' }))

    expect(screen.getByTestId('estado')).toHaveTextContent('sin-sesion')
    expect(window.sessionStorage.getItem(CLAVE_SESION)).toBeNull()
  })
})

describe('AuthProvider ante un rechazo de sesión', () => {
  it('cierra la sesión, limpia el almacenamiento y muestra el aviso', async () => {
    guardarSesionDePrueba()
    axiosClient.defaults.adapter = () =>
      Promise.reject({ isAxiosError: true, response: { status: 403, data: '' } })

    render(
      <AuthProvider>
        <Sonda />
      </AuthProvider>,
    )
    expect(screen.getByTestId('estado')).toHaveTextContent('activo:ADMINISTRADOR')

    await act(async () => {
      await axiosClient.get('/api/prueba').catch(() => undefined)
    })

    await waitFor(() => {
      expect(screen.getByTestId('estado')).toHaveTextContent('sin-sesion')
      expect(screen.getByTestId('aviso')).toHaveTextContent(AVISO_SESION_CADUCADA)
    })
    expect(window.sessionStorage.getItem(CLAVE_SESION)).toBeNull()
  })
})
