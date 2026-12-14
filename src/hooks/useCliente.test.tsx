import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Cliente, Usuario } from '../api/types'
import { AuthContext, type AuthContextValue } from '../context'

vi.mock('../api/clienteService', () => ({
  crearCliente: vi.fn(),
  obtenerCliente: vi.fn(),
  actualizarCliente: vi.fn(),
}))

import { actualizarCliente, crearCliente, obtenerCliente } from '../api/clienteService'
import { useCliente } from './useCliente'

const crearMock = vi.mocked(crearCliente)
const obtenerMock = vi.mocked(obtenerCliente)
const actualizarMock = vi.mocked(actualizarCliente)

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

const DATOS = {
  nombre: 'ACME',
  nif: 'B1',
  domicilio: null,
  localidad: null,
  codigoPostal: null,
  provincia: null,
  email: null,
  telefono: null,
  cuentaBancaria: null,
}

const CLIENTE: Cliente = { id: 9, usuarioId: 2, ...DATOS }

function Sonda({ id }: { id?: number }) {
  const { cliente, cargando, guardando, errorCarga, errorGuardado, guardar } = useCliente(id)

  return (
    <div>
      <span data-testid="cliente">{cliente?.nombre ?? ''}</span>
      <span data-testid="cargando">{cargando ? 'si' : 'no'}</span>
      <span data-testid="guardando">{guardando ? 'si' : 'no'}</span>
      <span data-testid="error-carga">{errorCarga?.kind ?? ''}</span>
      <span data-testid="error-guardado">{errorGuardado?.kind ?? ''}</span>
      <span data-testid="campos">{JSON.stringify(errorGuardado?.campos ?? {})}</span>
      <button
        onClick={() => {
          guardar(DATOS).catch(() => undefined)
        }}
      >
        Guardar
      </button>
    </div>
  )
}

function renderizar(id?: number) {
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
      <Sonda id={id} />
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  crearMock.mockReset()
  obtenerMock.mockReset()
  actualizarMock.mockReset()
})

describe('useCliente (alta)', () => {
  it('crea con el propietario de la sesión y devuelve el cliente', async () => {
    crearMock.mockResolvedValue(CLIENTE)
    renderizar()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(screen.getByTestId('guardando')).toHaveTextContent('no'))
    expect(crearMock).toHaveBeenCalledWith(2, DATOS)
    expect(obtenerMock).not.toHaveBeenCalled()
  })

  it('expone los errores por campo que devuelve el servidor', async () => {
    crearMock.mockRejectedValue({
      isAxiosError: true,
      response: { status: 400, data: { nombre: 'El nombre es obligatorio' } },
    })
    renderizar()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(screen.getByTestId('error-guardado')).toHaveTextContent('validation'))
    expect(screen.getByTestId('campos')).toHaveTextContent('El nombre es obligatorio')
  })

  it('traduce un rechazo de permisos al guardar', async () => {
    crearMock.mockRejectedValue({
      isAxiosError: true,
      response: { status: 403, data: { status: 403, message: 'Acceso denegado' } },
    })
    renderizar()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() =>
      expect(screen.getByTestId('error-guardado')).toHaveTextContent('permissions'),
    )
  })
})

describe('useCliente (edición)', () => {
  it('carga el cliente por id', async () => {
    obtenerMock.mockResolvedValue(CLIENTE)

    renderizar(9)

    await waitFor(() => expect(screen.getByTestId('cliente')).toHaveTextContent('ACME'))
    expect(obtenerMock).toHaveBeenCalledWith(9)
    expect(screen.getByTestId('cargando')).toHaveTextContent('no')
  })

  it('expone un error de permisos al cargar', async () => {
    obtenerMock.mockRejectedValue({
      isAxiosError: true,
      response: { status: 403, data: { status: 403, message: 'Acceso denegado' } },
    })

    renderizar(9)

    await waitFor(() => expect(screen.getByTestId('error-carga')).toHaveTextContent('permissions'))
  })

  it('actualiza sin enviar el propietario', async () => {
    obtenerMock.mockResolvedValue(CLIENTE)
    actualizarMock.mockResolvedValue({ ...CLIENTE, nombre: 'ACME 2' })

    renderizar(9)
    await waitFor(() => expect(screen.getByTestId('cliente')).toHaveTextContent('ACME'))

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(screen.getByTestId('cliente')).toHaveTextContent('ACME 2'))
    expect(actualizarMock).toHaveBeenCalledWith(9, DATOS)
    expect(crearMock).not.toHaveBeenCalled()
  })
})
