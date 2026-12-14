import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Usuario } from '../api/types'

vi.mock('../api/perfilService', () => ({
  obtenerPerfil: vi.fn(),
  actualizarPerfil: vi.fn(),
}))

import { actualizarPerfil, obtenerPerfil } from '../api/perfilService'
import { usePerfil } from './usePerfil'

const obtenerMock = vi.mocked(obtenerPerfil)
const actualizarMock = vi.mocked(actualizarPerfil)

const PERFIL: Usuario = {
  id: 2,
  login: 'user',
  nombre: 'Usuario Demo',
  email: 'user@facturaaas.com',
  rol: 'USUARIO',
  activo: true,
  fechaCreacion: '2026-01-01T10:00:00',
  fechaUltimoAcceso: null,
}

function Sonda() {
  const { perfil, cargando, errorCarga, errorGuardado, guardar } = usePerfil()

  return (
    <div>
      <span data-testid="perfil">{perfil?.nombre ?? ''}</span>
      <span data-testid="cargando">{cargando ? 'si' : 'no'}</span>
      <span data-testid="error-carga">{errorCarga?.kind ?? ''}</span>
      <span data-testid="error-guardado">{errorGuardado?.kind ?? ''}</span>
      <span data-testid="campos">{JSON.stringify(errorGuardado?.campos ?? {})}</span>
      <button
        onClick={() => {
          guardar({ nombre: 'Nombre Nuevo', email: 'nuevo@example.com' }).catch(() => undefined)
        }}
      >
        Guardar
      </button>
      <button
        onClick={() => {
          guardar({
            nombre: 'Nombre Nuevo',
            email: 'nuevo@example.com',
            password: 'secreto1',
            repetirPassword: 'secreto1',
          }).catch(() => undefined)
        }}
      >
        Guardar con clave
      </button>
    </div>
  )
}

beforeEach(() => {
  obtenerMock.mockReset()
  actualizarMock.mockReset()
})

describe('usePerfil', () => {
  it('carga el perfil al montar', async () => {
    obtenerMock.mockResolvedValue(PERFIL)

    render(<Sonda />)

    await waitFor(() => expect(screen.getByTestId('cargando')).toHaveTextContent('no'))
    expect(screen.getByTestId('perfil')).toHaveTextContent('Usuario Demo')
  })

  it('expone el error de carga', async () => {
    obtenerMock.mockRejectedValue({ isAxiosError: true })

    render(<Sonda />)

    await waitFor(() => expect(screen.getByTestId('error-carga')).toHaveTextContent('network'))
  })

  it('guarda y sustituye el perfil con la respuesta', async () => {
    obtenerMock.mockResolvedValue(PERFIL)
    actualizarMock.mockResolvedValue({ ...PERFIL, nombre: 'Nombre Nuevo' })
    render(<Sonda />)
    await waitFor(() => expect(screen.getByTestId('perfil')).toHaveTextContent('Usuario Demo'))

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(screen.getByTestId('perfil')).toHaveTextContent('Nombre Nuevo'))
    expect(actualizarMock).toHaveBeenCalledWith({
      nombre: 'Nombre Nuevo',
      email: 'nuevo@example.com',
    })
  })

  it('envía las claves de contraseña cuando se escriben', async () => {
    obtenerMock.mockResolvedValue(PERFIL)
    actualizarMock.mockResolvedValue(PERFIL)
    render(<Sonda />)
    await waitFor(() => expect(screen.getByTestId('perfil')).toHaveTextContent('Usuario Demo'))

    fireEvent.click(screen.getByRole('button', { name: 'Guardar con clave' }))

    await waitFor(() =>
      expect(actualizarMock).toHaveBeenCalledWith({
        nombre: 'Nombre Nuevo',
        email: 'nuevo@example.com',
        password: 'secreto1',
        repetirPassword: 'secreto1',
      }),
    )
  })

  it('expone los errores por campo del servidor', async () => {
    obtenerMock.mockResolvedValue(PERFIL)
    actualizarMock.mockRejectedValue({
      isAxiosError: true,
      response: { status: 400, data: { email: 'El email ya existe' } },
    })
    render(<Sonda />)
    await waitFor(() => expect(screen.getByTestId('perfil')).toHaveTextContent('Usuario Demo'))

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() =>
      expect(screen.getByTestId('error-guardado')).toHaveTextContent('validation'),
    )
    expect(screen.getByTestId('campos')).toHaveTextContent('El email ya existe')
  })
})
