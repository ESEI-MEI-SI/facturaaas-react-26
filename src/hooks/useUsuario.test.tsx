import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Usuario } from '../api/types'

vi.mock('../api/usuarioService', () => ({
  obtenerUsuario: vi.fn(),
  crearUsuario: vi.fn(),
  actualizarUsuario: vi.fn(),
}))

import { actualizarUsuario, crearUsuario, obtenerUsuario } from '../api/usuarioService'
import { useUsuario } from './useUsuario'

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

function Sonda({ id }: { id?: number }) {
  const { usuario, cargando, errorCarga, errorGuardado, crear, actualizar } = useUsuario(id)

  return (
    <div>
      <span data-testid="usuario">{usuario?.login ?? ''}</span>
      <span data-testid="cargando">{cargando ? 'si' : 'no'}</span>
      <span data-testid="error-carga">{errorCarga?.kind ?? ''}</span>
      <span data-testid="error-guardado">{errorGuardado?.kind ?? ''}</span>
      <span data-testid="campos">{JSON.stringify(errorGuardado?.campos ?? {})}</span>
      <button
        onClick={() => {
          crear({
            login: 'nuevo',
            password: 'secreto1',
            nombre: 'Nuevo',
            email: 'nuevo@example.com',
          }).catch(() => undefined)
        }}
      >
        Crear
      </button>
      <button
        onClick={() => {
          actualizar({
            login: 'user',
            nombre: 'Usuario Demo',
            email: 'user@facturaaas.com',
            rol: 'ADMINISTRADOR',
            activo: false,
          }).catch(() => undefined)
        }}
      >
        Actualizar
      </button>
    </div>
  )
}

beforeEach(() => {
  obtenerMock.mockReset()
  crearMock.mockReset()
  actualizarMock.mockReset()
})

describe('useUsuario', () => {
  it('carga el usuario en modo edición', async () => {
    obtenerMock.mockResolvedValue(USUARIO)

    render(<Sonda id={2} />)

    await waitFor(() => expect(screen.getByTestId('usuario')).toHaveTextContent('user'))
    expect(obtenerMock).toHaveBeenCalledWith(2)
  })

  it('crea un usuario en modo alta', async () => {
    crearMock.mockResolvedValue(USUARIO)
    render(<Sonda />)

    fireEvent.click(screen.getByRole('button', { name: 'Crear' }))

    await waitFor(() =>
      expect(crearMock).toHaveBeenCalledWith({
        login: 'nuevo',
        password: 'secreto1',
        nombre: 'Nuevo',
        email: 'nuevo@example.com',
      }),
    )
    expect(obtenerMock).not.toHaveBeenCalled()
  })

  it('actualiza con el DTO completo en edición', async () => {
    obtenerMock.mockResolvedValue(USUARIO)
    actualizarMock.mockResolvedValue({ ...USUARIO, rol: 'ADMINISTRADOR', activo: false })
    render(<Sonda id={2} />)
    await waitFor(() => expect(screen.getByTestId('usuario')).toHaveTextContent('user'))

    fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }))

    await waitFor(() =>
      expect(actualizarMock).toHaveBeenCalledWith(2, {
        login: 'user',
        nombre: 'Usuario Demo',
        email: 'user@facturaaas.com',
        rol: 'ADMINISTRADOR',
        activo: false,
      }),
    )
  })

  it('expone los errores por campo del servidor', async () => {
    obtenerMock.mockResolvedValue(USUARIO)
    actualizarMock.mockRejectedValue({
      isAxiosError: true,
      response: { status: 400, data: { email: 'El email ya existe' } },
    })
    render(<Sonda id={2} />)
    await waitFor(() => expect(screen.getByTestId('usuario')).toHaveTextContent('user'))

    fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }))

    await waitFor(() =>
      expect(screen.getByTestId('error-guardado')).toHaveTextContent('validation'),
    )
    expect(screen.getByTestId('campos')).toHaveTextContent('El email ya existe')
  })
})
